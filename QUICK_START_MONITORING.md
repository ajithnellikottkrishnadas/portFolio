# Quick Start: AWS CloudWatch Monitoring Dashboard

## What You Have Built

A complete monitoring system that:
- 📊 Fetches CloudWatch metrics (CPU, Memory, Requests, Latency, Errors)
- 💰 Shows AWS billing & cost breakdown by service
- 🕐 Supports time ranges: 1H, 2H, 4H, 8H, 24H, 7D, 30D + custom date range
- 📈 Displays metrics with Recharts charts (area & line graphs)
- ⚡ Polls Lambda every 60 seconds for live data
- 🎨 Shows summary bars with status indicators (ok/warn/bad)

---

## Files Created/Updated

### Frontend Components
```
src/components/monitoring/
├── types/monitoring.types.ts         (TypeScript types for metrics)
├── hooks/useMonitoring.ts            (Hook for fetching & managing data)
├── services/monitoringApi.ts         (API calls to Lambda)
├── shared/
│   ├── MetricCard.tsx                (Chart card component)
│   ├── SummaryBar.tsx                (Status summary component)
│   ├── TimeRangeSelector.tsx         (Time filter buttons)
├── portfolio/PortfolioMonitoring.tsx (Portfolio dashboard)
└── account/AwsOverview.tsx           (AWS billing dashboard)
```

### Backend (Lambda)
```
lambda/
├── metrics-handler.ts   (Lambda function - fetches CloudWatch metrics)
├── package.json         (Dependencies)
```

### Documentation
```
├── LAMBDA_SETUP.md                  (Detailed Lambda setup guide)
├── AWS_INTEGRATION_CHECKLIST.md     (Step-by-step checklist)
└── QUICK_START_MONITORING.md        (This file)
```

---

## 🚀 5-Minute Setup

### Step 1: Get Your AWS Resource Names (2 minutes)
Run these commands to find your actual AWS resource IDs:

```bash
# 1. Find Portfolio ALB
aws elbv2 describe-load-balancers \
  --query 'LoadBalancers[?contains(LoadBalancerName, `portfolio`)].{Name:LoadBalancerName,Arn:LoadBalancerArn}' \
  --output text \
  --region ap-south-1

# Output looks like: app/portfolio-alb/abc123xyz789

# 2. Find ECS Cluster & Service
aws ecs list-clusters --region ap-south-1 --query 'clusterArns'
aws ecs list-services --cluster ANP-IN-ECS01 --region ap-south-1 --query 'serviceArns'
```

### Step 2: Update Lambda Code (1 minute)
Edit `lambda/metrics-handler.ts`:

Find these lines and replace with YOUR actual resource names:
```typescript
// Around line ~90
const albDimensions = [{ Name: 'LoadBalancer', Value: 'app/YOUR-ALB-NAME/abc123' }];

const ecsDimensions = [
  { Name: 'ServiceName', Value: 'YOUR-SERVICE-NAME' },
  { Name: 'ClusterName', Value: 'YOUR-CLUSTER-NAME' },
];

// Same for StockNear around line ~130
```

### Step 3: Deploy Lambda (1 minute)
```bash
cd lambda
npm install
npm run bundle
npm run deploy

# If deploy fails, see AWS_INTEGRATION_CHECKLIST.md Step 2 to create IAM role first
```

### Step 4: Get Lambda URL (30 seconds)
```bash
aws lambda get-function-url-config \
  --function-name monitoring-metrics \
  --query 'FunctionUrl' \
  --output text \
  --region ap-south-1

# Copy this URL: https://abc123def456.lambda-url.ap-south-1.on.aws/
```

### Step 5: Update Frontend (30 seconds)

Add to `.env.local`:
```
REACT_APP_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws
```

**That's it! You're done!** ✅

---

## 🧪 Test It

```bash
# 1. Test Lambda directly
LAMBDA_URL="https://abc123def456.lambda-url.ap-south-1.on.aws"

curl -X POST $LAMBDA_URL \
  -H "Content-Type: application/json" \
  -d '{
    "startTime": "2024-11-29T00:00:00Z",
    "endTime": "2024-12-01T00:00:00Z",
    "period": 3600,
    "services": ["portfolio"]
  }' | jq

# 2. Start React dev server
npm start

# 3. Open http://localhost:3000
# 4. See your monitoring dashboard with live data!
```

---

## 📋 What You Need to Add to AWS

### Infrastructure Already Needed (You should have these):
- ✅ ALB (Application Load Balancer) for portfolio
- ✅ ECS Cluster & Services running
- ✅ CloudWatch publishing metrics from your services

### New AWS Resources to Create:
- ⚡ Lambda function (we'll create this)
- 🔑 IAM Role for Lambda (we'll create this)
- 🌐 Lambda Function URL (creates HTTPS endpoint)

### AWS Permissions Needed:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "cloudwatch:GetMetricStatistics",
        "cloudwatch:ListMetrics"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage"
      ],
      "Resource": "*"
    }
  ]
}
```

---

## 📊 Data Flow Explained

```
React Component (PortfolioMonitoring.tsx)
         ↓
useMonitoring Hook (every 60 seconds)
         ↓
monitoringApi.ts (fetch request)
         ↓
Lambda URL (HTTPS POST)
         ↓
Lambda Function (metrics-handler.ts)
         ↓
AWS CloudWatch API
         ↓
Returns metric data
         ↓
React renders with Recharts
```

---

## 🎨 Component Usage

### Display Metrics
```tsx
import TimeRangeSelector from './shared/TimeRangeSelector';
import MetricCard from './shared/MetricCard';
import { useMonitoring } from './hooks/useMonitoring';

export default function Dashboard() {
  const { interval, setInterval, loading, error } = useMonitoring();

  return (
    <>
      <TimeRangeSelector 
        selected={interval} 
        onSelect={setInterval}
      />
      
      <MetricCard 
        metric={yourMetricData}
        title="CPU Usage"
        color="#38bdf8"
      />
    </>
  );
}
```

### Available Components
- **TimeRangeSelector**: Buttons for 1H, 2H, 4H, 8H, 24H, 7D, 30D + custom date picker
- **MetricCard**: Chart card with min/max/avg stats
- **SummaryBar**: Status indicators showing ok/warn/bad
- **useMonitoring**: Hook that manages all data fetching & caching

---

## 🔧 Available Time Ranges

```typescript
export type TimeInterval = '1H' | '2H' | '4H' | '8H' | '24H' | '7D' | '30D';

// Each has automatic CloudWatch aggregation period:
// 1H → 60s   (1 data point per minute)
// 2H → 300s  (1 data point per 5 minutes)
// 4H → 300s
// 8H → 600s  (1 data point per 10 minutes)
// 24H → 3600s (1 data point per hour)
// 7D → 86400s (1 data point per day)
// 30D → 86400s (1 data point per day)
```

---

## 📈 Supported Metrics

### Portfolio Metrics
- Request Count (traffic)
- Target Response Time (latency)
- 5xx Server Errors
- CPU Utilization
- Memory Utilization
- Healthy Host Count
- Unhealthy Host Count

### StockNear Metrics
- Same as Portfolio

### AWS Account Metrics
- Estimated Monthly Charges
- Daily Charges Trend
- Cost Breakdown by Service
- Budget vs Actual
- Remaining Budget

---

## ⚙️ Lambda Function URL Response Format

```json
{
  "success": true,
  "metrics": [
    {
      "metricName": "RequestCount",
      "metricType": "Requests",
      "unit": "Count",
      "dataPoints": [
        {"timestamp": "10:00", "value": 400},
        {"timestamp": "11:00", "value": 650}
      ],
      "stats": {
        "min": 400,
        "max": 1400,
        "avg": 950,
        "sum": 5700
      }
    }
  ],
  "timestamp": "2024-12-01T12:00:00.000Z"
}
```

---

## 🐛 Common Issues & Fixes

| Problem | Solution |
|---------|----------|
| "Cannot find resource" error in Lambda | Your ALB/ECS names are wrong. Check step 1. |
| "Lambda timeout" | Increase timeout in Lambda config to 60s. Increase memory to 512MB. |
| "CORS error in browser" | Lambda URL CORS config is wrong. Re-run Lambda URL creation. |
| "No data showing" | Check CloudWatch actually has metrics. Wait 15 mins if services just started. |
| "Module not found @aws-sdk" | Lambda doesn't include SDK. Use `npm run bundle` which bundles it. |

---

## 📱 Adding More Metrics

To add more metrics (e.g., DynamoDB, RDS):

1. Add to `lambda/metrics-handler.ts`:
```typescript
async function getMoreMetrics(startTime: Date, endTime: Date, period: number) {
  return await fetchCloudWatchMetric(
    'AWS/DynamoDB',  // namespace
    'ConsumedWriteCapacityUnits',  // metric name
    [{ Name: 'TableName', Value: 'MyTable' }],  // dimensions
    startTime,
    endTime,
    period,
    ['Sum']
  );
}
```

2. Call it in metricsHandler:
```typescript
if (services.includes('dynamodb')) {
  metrics.push(...(await getMoreMetrics(start, end, period)));
}
```

3. Update frontend to request it:
```typescript
await fetch('/api/monitoring/metrics', {
  body: JSON.stringify({
    services: ['portfolio', 'dynamodb']  // Added!
  })
});
```

---

## 🚀 Production Checklist

Before deploying to production:

- [ ] Lambda function tested with real data
- [ ] IAM role uses least-privilege principle
- [ ] CORS restricted to your domain only
- [ ] Environment variables set for production
- [ ] CloudWatch log retention configured (30 days)
- [ ] Cost alerting set up in AWS
- [ ] Error alerting configured
- [ ] Lambda monitored for errors/timeouts
- [ ] Tested with different time ranges
- [ ] Mobile responsive tested

---

## 📞 Support

If something doesn't work:

1. Check the Lambda logs: `aws logs tail /aws/lambda/monitoring-metrics --follow`
2. Test Lambda directly: See "Test It" section above
3. Verify ALB/ECS names: They must match exactly
4. Check CloudWatch console: Does your service have metrics?
5. See detailed setup: Read `LAMBDA_SETUP.md` or `AWS_INTEGRATION_CHECKLIST.md`

---

## 🎉 You're All Set!

Your monitoring dashboard is now:
- ✅ Fetching live CloudWatch metrics
- ✅ Showing AWS billing data
- ✅ Supporting multiple time ranges
- ✅ Auto-refreshing every 60 seconds
- ✅ Displaying beautiful charts with Recharts
- ✅ Responsive and production-ready

**Next steps:**
1. Customize the components (colors, layout, metrics)
2. Add more services (database, cache, etc.)
3. Set up alarms for critical metrics
4. Add authentication if needed
5. Deploy to production! 🚀

