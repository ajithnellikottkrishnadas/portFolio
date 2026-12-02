# AWS Infrastructure Architecture with Lambda Backend

## Overview

This document describes the new AWS infrastructure architecture for the Portfolio & StockNear monitoring platform, which now includes a **Lambda-based backend** that wasn't present in the previous version.

### Key Difference from Previous Architecture

**Previous Architecture:**
- Frontend only (React app running on ECS/Fargate)
- Monitoring data was pulled from CloudWatch directly in the browser
- No dedicated backend API
- Limited scalability for data processing

**New Architecture:**
- **Backend Lambda Functions** as the central API layer
- **API Gateway** for route management, authentication, and throttling
- Separated frontend and backend concerns
- DynamoDB for fast metrics caching
- RDS/Aurora for persistent data storage
- Better scalability and performance

---

## Architecture Layers

### 1. **External Services Layer**

External services that interact with your AWS infrastructure:

| Component | Purpose |
|-----------|---------|
| **Visitor Browser** | End users accessing the site |
| **GitHub** | Source code repository |
| **GoDaddy** | Domain registrar (points to Route 53) |
| **GitHub Actions** | CI/CD pipeline for automatic deployments |

---

### 2. **AWS Global Services**

Services used globally across all regions:

| Component | Role | Key Details |
|-----------|------|-------------|
| **Route 53** | DNS service | Alias record pointing domain to ALB |
| **ACM** | TLS/SSL certificates | HTTPS encryption on port 443 |
| **ECR** | Container registry | Stores Docker images for ECS and Lambda |
| **IAM** | Identity & Access | OIDC role for GitHub Actions, Lambda execution roles |
| **CloudWatch** | Monitoring & Logging | Centralized logs and metrics for all services |
| **API Gateway** | Backend API | NEW - REST API endpoint for Lambda functions |

---

### 3. **Frontend Layer - ECS (Fargate)**

Runs your React-based monitoring dashboard:

```
┌─────────────────────────────────────────────────────┐
│                      VPC (10.0.0.0/16)              │
│                                                     │
│  ┌────────────────────────────────────────────┐   │
│  │  Internet Gateway                          │   │
│  │  - Ingress point for all traffic           │   │
│  └────────────────────────────────────────────┘   │
│                        ↓                           │
│  ┌────────────────────────────────────────────┐   │
│  │  Application Load Balancer (ALB)           │   │
│  │  - HTTPS on port 443                       │   │
│  │  - Redirects HTTP → HTTPS                  │   │
│  │  - Distributes traffic to ECS tasks        │   │
│  └────────────────────────────────────────────┘   │
│        ↙                               ↘           │
│  ┌──────────────┐              ┌──────────────┐   │
│  │  Zone A      │              │  Zone B      │   │
│  │  ┌────────┐  │              │  ┌────────┐  │   │
│  │  │ECS Task│  │              │  │ECS Task│  │   │
│  │  │nginx   │  │              │  │nginx   │  │   │
│  │  │:8080   │  │              │  │:8080   │  │   │
│  │  └────────┘  │              │  └────────┘  │   │
│  └──────────────┘              └──────────────┘   │
│        ↓                               ↓           │
│  ┌──────────────┐              ┌──────────────┐   │
│  │  Portfolio   │              │  StockNear   │   │
│  │  Cluster     │              │  Cluster     │   │
│  │  - Metrics   │              │  - Metrics   │   │
│  │  - Health    │              │  - Health    │   │
│  └──────────────┘              └──────────────┘   │
│                                                     │
│  ┌────────────────────────────────────────────┐   │
│  │  NAT Gateway                               │   │
│  │  - Allows outbound internet access         │   │
│  │  - Keeps tasks private/secure              │   │
│  └────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

**Components:**
- **Internet Gateway (IGW):** Entry point for traffic
- **ALB (Application Load Balancer):** Distributes requests to ECS tasks
- **ECS Fargate Tasks:** Run nginx serving React dashboard (2 instances for HA)
- **NAT Gateway:** Enables outbound traffic for updates
- **Multi-AZ Deployment:** High availability across 2 availability zones

---

### 4. **Backend Layer - Lambda (NEW!)**

NEW serverless backend for API requests:

```
┌─────────────────────────────────────────────────────┐
│                    API Gateway                      │
│  - REST API endpoint                               │
│  - Request validation & throttling                 │
│  - JWT/API key authentication                      │
│  - CORS configuration                              │
└──────────────────┬──────────────────────────────────┘
                   │
         ┌─────────┴──────────┐
         ↓                    ↓
   ┌──────────────┐    ┌──────────────┐
   │   Lambda     │    │   Lambda     │
   │  Metrics     │    │    Data      │
   │  Handler     │    │  Processor   │
   └──────────────┘    └──────────────┘
         ↓                    ↓
         └─────────┬──────────┘
                   ↓
         ┌─────────────────────┐
         │   Data Tier         │
         ├─────────────────────┤
         │ DynamoDB (Cache)    │
         │ RDS/Aurora (Primary)│
         │ S3 (Static)         │
         └─────────────────────┘
```

**Components:**

#### API Gateway
- **Purpose:** Manages backend API requests
- **Features:**
  - REST API endpoint
  - Request validation and rate limiting
  - JWT/API key authentication
  - CORS configuration for cross-origin requests
  - Request/response transformation
  - CloudWatch integration

#### Lambda Functions

**Function 1: Metrics Handler**
- Retrieves CloudWatch metrics
- Formats data for the dashboard
- Caches results in DynamoDB
- Triggered by API Gateway

**Function 2: Data Processor**
- Processes raw metrics data
- Performs aggregations and calculations
- Stores processed data in RDS
- Runs on schedule or on-demand

**Benefits of Lambda:**
- **Serverless:** No servers to manage
- **Auto-scaling:** Scales automatically with demand
- **Cost-efficient:** Pay only for invocations
- **High availability:** Built-in redundancy
- **Easy deployment:** Deploy from GitHub Actions

---

### 5. **Data Storage Layer**

#### **DynamoDB**
- **Purpose:** Fast metrics cache
- **Features:**
  - NoSQL database
  - Sub-millisecond latency
  - Auto-scaling capacity
  - TTL (Time To Live) for automatic cleanup
- **Use Case:** Store recently fetched metrics for quick access

#### **RDS/Aurora**
- **Purpose:** Primary application database
- **Features:**
  - Relational database (SQL)
  - Multi-AZ automatic failover
  - Automated backups
  - Performance monitoring
- **Use Case:** Store historical data, user preferences, monitoring logs

#### **S3**
- **Purpose:** Static assets and backups
- **Features:**
  - Scalable object storage
  - Versioning enabled
  - Server-side encryption
  - Lifecycle policies
- **Use Case:** Store static files, backups, archived logs

---

### 6. **Security Layer**

#### Security Groups
- **ALB Security Group:** Allows HTTP (80) & HTTPS (443) from anywhere
- **ECS Security Group:** Allows port 8080 from ALB only
- **Lambda Security Group:** Allows access to RDS/DynamoDB
- **RDS Security Group:** Allows access from Lambda only

#### IAM Roles & Policies
- **GitHub Actions Role:** Temporary access to ECR for deployments
- **ECS Task Role:** CloudWatch Logs, S3 access
- **Lambda Execution Role:** DynamoDB, RDS, S3, CloudWatch access

#### Network Isolation
- **VPC:** Private network (10.0.0.0/16)
- **Public Subnets:** ALB and NAT Gateway
- **Private Subnets:** ECS tasks, RDS database
- **NAT Gateway:** Outbound internet access for private subnets

#### Data Protection
- **TLS/HTTPS:** All data in transit encrypted
- **At-Rest Encryption:** RDS, S3, DynamoDB encryption enabled
- **API Authentication:** JWT tokens or API keys

---

### 7. **Monitoring & Observability**

#### CloudWatch
- **Logs:** Aggregated logs from ECS and Lambda
- **Metrics:** Performance, errors, invocations, latency
- **Alarms:** Notifications for anomalies
- **Dashboard:** Real-time visualization

#### Metrics Tracked

**Frontend (ECS):**
- Request count
- Latency
- Error rates (4xx, 5xx)
- CPU & memory utilization
- Task health checks

**Backend (Lambda):**
- Invocation count
- Execution duration
- Error rates
- Concurrency utilization
- DynamoDB read/write capacity

**Database:**
- Connection count
- Query latency
- CPU utilization
- Storage usage

#### X-Ray (Optional)
- Distributed tracing
- Service map visualization
- Performance analysis

---

## Data Flow

### Request Flow (Visitor → Dashboard)

```
1. Visitor Browser
   ↓
2. Route 53 (DNS lookup)
   ↓
3. Internet Gateway
   ↓
4. ALB (HTTPS port 443)
   ↓
5. ECS Task (nginx → React app)
   ↓
6. Browser loads dashboard
   ↓
7. Dashboard calls API Gateway
   ↓
8. Lambda Function processes request
   ↓
9. Lambda checks DynamoDB cache
   ↓
10. If not cached: query RDS/Aurora
    ↓
11. Lambda caches result in DynamoDB
    ↓
12. Response sent back to dashboard
    ↓
13. Dashboard displays metrics
```

### Data Processing Flow

```
GitHub Push
   ↓
GitHub Actions (Build & Test)
   ↓
Push to ECR
   ↓
ECS deploys new tasks
   ↓
Lambda functions automatically available
   ↓
CloudWatch logs all activity
```

---

## Regional Setup

- **Region:** ap-south-1 (Mumbai)
- **Availability Zones:** 2 (for high availability)
- **Redundancy:** Services span multiple AZs

---

## Cost Breakdown

| Service | Cost Driver | Estimation |
|---------|------------|-----------|
| **ECS Fargate** | vCPU-hours, memory-hours | $50-100/month |
| **Lambda** | Invocations, GB-seconds | $10-30/month |
| **RDS/Aurora** | Instance size, storage | $30-50/month |
| **DynamoDB** | Read/write capacity | $5-20/month |
| **ALB** | ALB hours, LCU | $20-30/month |
| **CloudWatch** | Log ingestion, storage | $5-15/month |
| **NAT Gateway** | Processed bytes | $10-20/month |
| **Route 53** | Hosted zone, queries | $1-5/month |
| **ACM** | Free | $0 |
| **ECR** | Storage | $1-5/month |
| **Total Estimate** | | **$130-275/month** |

---

## Migration Path from Previous Architecture

If migrating from the previous ECS-only architecture:

### Phase 1: Prepare (Week 1)
- Create Lambda execution roles and policies
- Set up API Gateway
- Create DynamoDB table for metrics cache
- Create RDS database

### Phase 2: Develop (Week 2-3)
- Develop Lambda functions for metrics retrieval
- Develop Lambda functions for data processing
- Create API endpoints in API Gateway
- Write Lambda unit tests

### Phase 3: Deploy (Week 4)
- Deploy Lambda functions via GitHub Actions
- Configure API Gateway routes
- Update frontend to call API Gateway instead of CloudWatch directly
- Run parallel testing (old + new systems)

### Phase 4: Cutover (Week 5)
- Monitor both systems
- Gradually shift traffic to new Lambda API
- Keep old system as fallback
- Monitor performance and errors

### Phase 5: Optimize (Ongoing)
- Adjust Lambda provisioned concurrency
- Optimize database queries
- Tune caching strategies
- Monitor costs

---

## Security Considerations

### Best Practices Implemented
✅ Principle of Least Privilege (IAM roles)
✅ Defense in Depth (multiple security layers)
✅ Encryption in Transit (HTTPS/TLS)
✅ Encryption at Rest (all data stores)
✅ VPC Isolation (private subnets)
✅ Security Groups (firewall rules)
✅ API Authentication (JWT/API keys)
✅ Audit Logging (CloudTrail)

### Additional Recommendations
- Enable MFA for AWS console access
- Use AWS Secrets Manager for sensitive data
- Enable VPC Flow Logs for traffic analysis
- Regular security audits with AWS Security Hub
- Implement DDoS protection with AWS Shield
- Enable WAF on ALB for attack prevention

---

## Deployment via GitHub Actions

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read

    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          role-to-assume: arn:aws:iam::YOUR-ACCOUNT:role/GitHubActionsRole
          aws-region: ap-south-1
      
      - name: Build Docker image
        run: docker build -t portfolio:${{ github.sha }} .
      
      - name: Push to ECR
        run: |
          aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin YOUR-ACCOUNT.dkr.ecr.ap-south-1.amazonaws.com
          docker tag portfolio:${{ github.sha }} YOUR-ACCOUNT.dkr.ecr.ap-south-1.amazonaws.com/portfolio:${{ github.sha }}
          docker push YOUR-ACCOUNT.dkr.ecr.ap-south-1.amazonaws.com/portfolio:${{ github.sha }}
      
      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster portfolio-cluster --service portfolio-service --force-new-deployment
      
      - name: Deploy Lambda functions
        run: |
          cd lambda/metrics-handler && zip -r function.zip . && aws lambda update-function-code --function-name metrics-handler --zip-file fileb://function.zip
          cd ../data-processor && zip -r function.zip . && aws lambda update-function-code --function-name data-processor --zip-file fileb://function.zip
```

---

## Monitoring Dashboard Endpoints

Your new API Gateway would expose endpoints like:

```
GET  /api/v1/metrics/portfolio         → Get Portfolio metrics
GET  /api/v1/metrics/stocknear         → Get StockNear metrics
GET  /api/v1/health/portfolio          → Check Portfolio health
GET  /api/v1/health/stocknear          → Check StockNear health
GET  /api/v1/account/overview          → AWS account overview
POST /api/v1/metrics/cache/refresh     → Force cache refresh
```

---

## Next Steps

1. **Create Lambda Functions** - Implement metrics handlers
2. **Set up API Gateway** - Configure routes and authentication
3. **Configure Databases** - Create DynamoDB table and RDS instance
4. **Update Frontend** - Modify dashboard to call API Gateway
5. **Deploy & Test** - Deploy via GitHub Actions and validate
6. **Monitor** - Set up CloudWatch alarms and dashboards
7. **Optimize** - Fine-tune performance and costs

---

## Questions & Support

For implementation help, refer to the AWS documentation:
- [Lambda Developer Guide](https://docs.aws.amazon.com/lambda/)
- [API Gateway Developer Guide](https://docs.aws.amazon.com/apigateway/)
- [DynamoDB Developer Guide](https://docs.aws.amazon.com/dynamodb/)
- [RDS User Guide](https://docs.aws.amazon.com/rds/)
