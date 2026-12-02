# Portfolio AWS Infrastructure with Lambda Backend & Database

## Current Infrastructure (What You Have)

```
Visitor → Route 53 → ALB (HTTPS 443) → ECS Fargate (nginx :8080)
         ↓
    GitHub Actions → ECR → ECS Deploy
         ↓
    CloudWatch Logs
```

**Components:**
- Route 53 (DNS)
- ACM (TLS Certificate)
- ALB (Load Balancer)
- ECS Fargate (2 tasks, nginx)
- ECR (Container Images)
- CloudWatch (Logs)
- NAT Gateway (Outbound traffic)
- VPC with 2 Availability Zones

**What's Missing:**
- ❌ No Backend API
- ❌ No Database
- ❌ No Data Persistence
- ❌ No Metrics Caching
- ❌ No Historical Data

---

## NEW Infrastructure (Proposed)

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND TIER                             │
│  Visitor → Route 53 → ALB (HTTPS 443) → ECS Fargate         │
│                                      ↓                       │
│                              Calls API Gateway ⭐            │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND TIER (NEW!)                       │
│                                                              │
│  API Gateway ⭐ → Lambda Functions ⭐                        │
│                        ↓                                     │
│      ┌──────────────┬─────────────┬─────────────┐           │
│      ↓              ↓             ↓             ↓           │
│   DynamoDB ⭐    RDS Aurora ⭐  S3 ⭐      CloudWatch      │
│  (Cache)      (Primary DB)   (Files)       (Logs)          │
└─────────────────────────────────────────────────────────────┘
```

---

## New Components (What We're Adding)

### 1. **API Gateway** ⭐
- REST API endpoint for backend requests
- Request validation & rate limiting
- CORS configuration
- Authentication support
- CloudWatch logging

### 2. **Lambda Functions** ⭐
Two serverless functions handling:

**a) Metrics Handler Lambda**
- Fetches Portfolio metrics from CloudWatch
- Returns formatted data to dashboard
- Caches results in DynamoDB (5-min TTL)
- Responds in <200ms

**b) Data Processor Lambda**
- Processes raw metrics
- Performs aggregations
- Stores to RDS for history
- Triggered on schedule or on-demand

### 3. **DynamoDB** ⭐
- NoSQL cache for metrics
- Fast <10ms lookups
- TTL-based auto-cleanup
- Cost: $5-10/month

### 4. **RDS Aurora** ⭐
- Relational database (MySQL compatible)
- Stores historical metrics
- Enables trend analysis
- Multi-AZ automatic failover
- Cost: $30-50/month

### 5. **S3** (Optional)
- Store backups
- Archive old data
- Static files

---

## Architecture Diagram

```
                    EXTERNAL
    ┌─────────────────────────────────────┐
    │  Visitor (Browser)                   │
    │  GitHub (CI/CD)                      │
    │  GoDaddy (Domain Registry)           │
    └──────────────┬────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ↓                     ↓
    
    ═══════════════════════════════════════════════════════════
              AWS SERVICES (ap-south-1)
    ═══════════════════════════════════════════════════════════
    
    Route 53  │  ACM  │  IAM  │  CloudWatch  │  API Gateway ⭐
    
    ═══════════════════════════════════════════════════════════
              VPC (10.0.0.0/16)
    ═══════════════════════════════════════════════════════════
    
    ┌─────────────────────────────────────────────────────────┐
    │          FRONTEND TIER (Existing)                       │
    │                                                         │
    │  Internet Gateway → ALB (HTTPS 443)                    │
    │                        ↓                               │
    │  ┌─────────────────────────────────┐                 │
    │  │  ECS Fargate (Zone A & B)       │                 │
    │  │  - nginx :8080                   │                 │
    │  │  - Portfolio React App           │                 │
    │  │  - Calls API Gateway ⭐          │                 │
    │  └─────────────────────────────────┘                 │
    └─────────────────────────────────────────────────────────┘
                           ↓
    ┌─────────────────────────────────────────────────────────┐
    │          BACKEND TIER (NEW!)                            │
    │                                                         │
    │  ┌──────────────────────────────────────────────────┐  │
    │  │         API Gateway                              │  │
    │  │  GET /metrics?service=portfolio&timeRange=300    │  │
    │  │  GET /health/portfolio                           │  │
    │  │  POST /metrics/cache/refresh                     │  │
    │  └──────────┬───────────────────────────────────────┘  │
    │             ↓                                           │
    │  ┌──────────────────────────────────────────────────┐  │
    │  │  Lambda: Metrics Handler                         │  │
    │  │  - Check DynamoDB cache                          │  │
    │  │  - Fetch from CloudWatch if needed               │  │
    │  │  - Cache results (5 min TTL)                     │  │
    │  │  - Return formatted JSON                         │  │
    │  └──────────┬───────────────────────────────────────┘  │
    │             ↓                                           │
    │  ┌──────────────────────────────────────────────────┐  │
    │  │  Lambda: Data Processor                          │  │
    │  │  - Processes raw metrics                         │  │
    │  │  - Aggregates data                               │  │
    │  │  - Stores to RDS                                 │  │
    │  │  - Runs hourly                                   │  │
    │  └──────────┬───────────────────────────────────────┘  │
    │             ↓                                           │
    │  ┌──────────────────────────────────────────────────┐  │
    │  │  Data Storage                                    │  │
    │  │  ┌─────────────┬──────────┬─────────────┐        │  │
    │  │  │ DynamoDB    │ RDS      │ CloudWatch  │        │  │
    │  │  │ (Cache)     │ (History)│ (Logs)      │        │  │
    │  │  └─────────────┴──────────┴─────────────┘        │  │
    │  └──────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────┘
```

---

## Data Flow: Request to Metrics

```
1. Frontend (Browser)
   ↓
2. Calls: GET /api/metrics?service=portfolio&timeRange=300
   ↓
3. API Gateway routes to Lambda
   ↓
4. Lambda: Metrics Handler
   ├─ Check cache key: "metrics:portfolio:300"
   ├─ If FOUND in DynamoDB → Return (< 10ms) 🚀
   └─ If NOT found:
      ├─ Fetch from CloudWatch (< 500ms)
      ├─ Format response
      ├─ Cache in DynamoDB (5 min TTL)
      └─ Return to dashboard
   ↓
5. Frontend displays metrics in real-time
```

**Performance:**
- Cached response: 50-100ms (super fast!)
- Fresh response: 500-1000ms (first request)
- Dashboard updates every 5 seconds

---

## Security Architecture

```
┌─────────────────────────────────────────────────────┐
│          Security Groups & Network                 │
├─────────────────────────────────────────────────────┤
│                                                     │
│ ALB Security Group:                                │
│   ✓ Inbound: TCP 80, 443 from 0.0.0.0/0           │
│   ✓ Outbound: All                                  │
│                                                     │
│ ECS Security Group:                                │
│   ✓ Inbound: TCP 8080 from ALB SG only            │
│   ✓ Outbound: All (to NAT)                         │
│                                                     │
│ Lambda Security Group: (if in VPC)                 │
│   ✓ Outbound: TCP 3306 to RDS                     │
│   ✓ Outbound: To DynamoDB endpoint                │
│                                                     │
│ RDS Security Group:                                │
│   ✓ Inbound: TCP 3306 from Lambda SG              │
│   ✓ No public access                               │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## Lambda Functions Details

### Function 1: Metrics Handler

**Trigger:** API Gateway HTTP request

**Environment Variables:**
```
DYNAMODB_TABLE=portfolio-metrics-cache
CLOUDWATCH_NAMESPACE=AWS/ApplicationELB
ALB_LOAD_BALANCER=ANP-IN-ALB01
TARGET_GROUP=ANP-IN-TG01
AWS_REGION=ap-south-1
```

**Execution Time:** 100-500ms
**Memory:** 256 MB
**Timeout:** 30 seconds
**Concurrency:** 100 (provisioned)

**Pseudo Code:**
```
Handler(event):
  service = event.queryStringParameters.service  // "portfolio"
  timeRange = event.queryStringParameters.timeRange // 300 (seconds)
  
  cacheKey = "metrics:{service}:{timeRange}"
  
  // Try cache first
  cachedData = DynamoDB.get(cacheKey)
  if cachedData exists and not expired:
    return { source: "cache", data: cachedData }
  
  // Fetch fresh metrics
  metrics = CloudWatch.getMetrics({
    namespace: "AWS/ApplicationELB",
    timeRange: timeRange,
    dimensions: [
      { name: "LoadBalancer", value: ALB_LOAD_BALANCER },
      { name: "TargetGroup", value: TARGET_GROUP }
    ],
    metrics: [
      "RequestCount",
      "TargetResponseTime",
      "HTTPCode_Target_5XX_Count",
      "HealthyHostCount"
    ]
  })
  
  // Format response
  formatted = formatMetrics(metrics)
  
  // Cache for 5 minutes
  DynamoDB.put(cacheKey, formatted, ttl: 300)
  
  return { source: "live", data: formatted }
```

### Function 2: Data Processor

**Trigger:** EventBridge Schedule (Every hour)

**Environment Variables:**
```
RDS_HOST=portfolio-db.xxxxx.rds.amazonaws.com
RDS_USER=admin
RDS_DATABASE=portfolio_metrics
AWS_REGION=ap-south-1
```

**Execution Time:** 200-800ms
**Memory:** 512 MB
**Timeout:** 60 seconds

**Pseudo Code:**
```
Handler(event):
  // Get latest metrics from DynamoDB or CloudWatch
  metrics = getLatestMetrics()
  
  // Connect to RDS
  db = RDS.connect(host, user, password, database)
  
  // Insert into metrics_history table
  for each metric:
    db.query(
      "INSERT INTO metrics_history (service, metric_name, value, timestamp) 
       VALUES (?, ?, ?, NOW())",
      ["portfolio", metric.name, metric.value]
    )
  
  // Calculate aggregates
  db.query(
    "INSERT INTO metrics_daily (service, date, avg_response_time, error_count)
     SELECT 'portfolio', DATE(timestamp), AVG(value), COUNT(*)
     FROM metrics_history
     WHERE DATE(timestamp) = DATE(NOW() - INTERVAL 1 DAY)
     GROUP BY DATE(timestamp)"
  )
  
  db.close()
  return { status: "success", processed: metrics.length }
```

---

## Database Schema (RDS Aurora MySQL)

### metrics_history
```sql
CREATE TABLE metrics_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(50) NOT NULL,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DECIMAL(10, 2),
  metric_unit VARCHAR(20),
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_service (service),
  INDEX idx_timestamp (timestamp),
  INDEX idx_metric (metric_name, timestamp)
);
```

### metrics_daily (Aggregated)
```sql
CREATE TABLE metrics_daily (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(50) NOT NULL,
  date DATE NOT NULL,
  avg_response_time DECIMAL(10, 2),
  error_count INT,
  request_count INT,
  healthy_host_count INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_service_date (service, date)
);
```

---

## DynamoDB Cache Schema

### Table: `portfolio-metrics-cache`

**Primary Key:** `pk` (Partition Key)

**Example Records:**
```json
{
  "pk": "metrics:portfolio:300",
  "data": {
    "RequestCount": [...],
    "TargetResponseTime": [...],
    "HTTPCode_Target_5XX_Count": [...],
    "HealthyHostCount": [...]
  },
  "expiresAt": 1704124500,
  "createdAt": "2024-01-02T10:35:00Z",
  "source": "cloudwatch"
}
```

**TTL:** Automatically deletes after 300 seconds (5 minutes)

---

## API Endpoints

### 1. Get Portfolio Metrics
```
GET /metrics?service=portfolio&timeRange=300&bypassCache=false

Response:
{
  "source": "cache|live",
  "data": {
    "RequestCount": [
      { "timestamp": "10:00", "value": 400 },
      { "timestamp": "10:05", "value": 450 }
    ],
    "TargetResponseTime": [...],
    "HealthyHostCount": [...]
  },
  "timestamp": "2024-01-02T10:35:45Z"
}
```

### 2. Get Portfolio Health
```
GET /health/portfolio

Response:
{
  "service": "portfolio",
  "status": "healthy",
  "healthyHosts": 2,
  "totalHosts": 2,
  "errorRate": 0.5,
  "lastCheck": "2024-01-02T10:35:45Z"
}
```

### 3. Force Cache Refresh
```
POST /metrics/cache/refresh?service=portfolio

Response:
{
  "message": "Cache refreshed",
  "cacheKey": "metrics:portfolio:300",
  "refreshedAt": "2024-01-02T10:35:45Z"
}
```

---

## Cost Breakdown (Monthly)

| Service | Usage | Cost |
|---------|-------|------|
| **ECS Fargate** | 2×(0.25 vCPU, 0.5GB) | $50-70 |
| **Lambda** | 100k invocations/day | $10-20 |
| **API Gateway** | 100k requests/month | $5-10 |
| **DynamoDB** | On-demand, cached reads | $5-10 |
| **RDS Aurora** | db.t3.small, Multi-AZ | $40-60 |
| **CloudWatch** | Logs (ECS + Lambda) | $10-15 |
| **ALB** | ALB hours + LCU | $20-30 |
| **NAT Gateway** | Processed bytes | $10-20 |
| **Route 53** | Hosted zone + queries | $1-5 |
| **ECR** | Storage | $1-5 |
| **S3** | Minimal backups | $1-5 |
| **Total** | | **$155-250/month** |

---

## Migration Path

### Week 1: Setup AWS Resources
- [ ] Create IAM Lambda execution role
- [ ] Create DynamoDB table (portfolio-metrics-cache)
- [ ] Create RDS Aurora cluster
- [ ] Create API Gateway REST API
- [ ] Run database schema creation

### Week 2: Develop Lambda Functions
- [ ] Code Metrics Handler Lambda
- [ ] Code Data Processor Lambda
- [ ] Write unit tests
- [ ] Local testing with SAM

### Week 3: Deploy & Test
- [ ] Deploy Lambda functions to AWS
- [ ] Configure API Gateway endpoints
- [ ] Test API responses
- [ ] Load test Lambda concurrency

### Week 4: Frontend Integration
- [ ] Update ECS task to call API instead of CloudWatch directly
- [ ] Implement error handling & fallbacks
- [ ] Update frontend environment variables
- [ ] Test end-to-end

### Week 5: Production Cutover
- [ ] Deploy updated ECS task
- [ ] Monitor both old and new systems
- [ ] Gradual traffic shift
- [ ] Keep old system as fallback

### Week 6: Optimization
- [ ] Monitor CloudWatch metrics
- [ ] Optimize Lambda performance
- [ ] Fine-tune DynamoDB capacity
- [ ] Analyze costs

---

## Monitoring & Alarms

### CloudWatch Metrics to Monitor

**Lambda Metrics:**
- Duration (execution time)
- Invocations (request count)
- Errors (failed invocations)
- Throttles (concurrency exceeded)
- ConcurrentExecutions

**DynamoDB Metrics:**
- ConsumedReadCapacityUnits
- ConsumedWriteCapacityUnits
- UserErrors
- SystemErrors

**RDS Metrics:**
- DatabaseConnections
- CPU Utilization
- Database Connections
- Replication Lag (if read replica)

### Recommended Alarms

1. **Lambda Duration > 1000ms**
   - Action: Scale up memory or optimize code

2. **Lambda Error Rate > 1%**
   - Action: Check logs, investigate issue

3. **DynamoDB Throttling**
   - Action: Increase on-demand capacity

4. **RDS CPU > 80%**
   - Action: Scale up instance size

5. **API Gateway 5xx Errors**
   - Action: Check Lambda and database

---

## Deployment via GitHub Actions

Add this to your `.github/workflows/deploy.yml`:

```yaml
- name: Deploy Lambda functions
  run: |
    cd lambda/metrics-handler
    npm install
    zip -r function.zip .
    aws lambda update-function-code \
      --function-name portfolio-metrics-handler \
      --zip-file fileb://function.zip \
      --region ap-south-1
    
    cd ../data-processor
    npm install
    zip -r function.zip .
    aws lambda update-function-code \
      --function-name portfolio-data-processor \
      --zip-file fileb://function.zip \
      --region ap-south-1
```

---

## Benefits Over Current Setup

| Feature | Current | New |
|---------|---------|-----|
| **Data Caching** | None | ✅ DynamoDB (< 10ms) |
| **Historical Data** | None | ✅ RDS (unlimited history) |
| **Backend API** | None | ✅ REST API endpoints |
| **Dashboard Load Time** | 500ms-2s | 50-100ms (cached) |
| **Scalability** | Fixed ECS | ✅ Unlimited Lambda |
| **Cost (Low Traffic)** | $75-100 | $155-250 |
| **Cost (High Traffic)** | $150-300 | $200-400 |
| **Maintenance** | Simple | Moderate |
| **Data Analysis** | Realtime only | ✅ Trends, historical |

---

## Rollback Plan

If issues occur:

**Quick Rollback (5 min):**
1. Update ECS task to call CloudWatch directly (old code)
2. Keep Lambda running (no harm)

**Full Rollback (10 min):**
1. Revert ECS task definition to previous version
2. Disable Lambda functions
3. Scale down RDS to minimal

---

## Questions Before Implementation?

1. Do you want to keep historical metrics data forever or purge after 90 days?
2. Should Lambda functions run in VPC (more secure, slightly slower)?
3. Do you need real-time dashboards or hourly aggregates?
4. What's your acceptable cost increase for new features?
5. Do you have CloudFormation/Terraform experience for IaC?
