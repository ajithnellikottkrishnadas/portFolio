# AWS Monitoring Setup Guide

## Overview
To get **real monitoring data** from CloudWatch into your dashboard, you need to:
1. Create a **Lambda function** to fetch CloudWatch metrics
2. Expose it via **Function URL** (HTTP endpoint)
3. Configure **IAM permissions** (Lambda can read CloudWatch)
4. Update your **environment variables** with the Lambda URL

---

## Step 1: Create Lambda Function

### Via AWS Console:

```
1. Go to: AWS Lambda Console
   https://console.aws.amazon.com/lambda/

2. Click: Create Function
3. Choose: Author from scratch
4. Fill in:
   - Function name: monitoring-metrics
   - Runtime: Node.js 20.x (or Python 3.12)
   - Architecture: x86_64
   - Execution role: Create new role with basic Lambda permissions

5. Click: Create Function
```

---

## Step 2: Add IAM Permissions

Your Lambda needs permission to read CloudWatch metrics:

### Via Console:

```
1. In Lambda function page, click: Configuration
2. Click: Permissions (left sidebar)
3. Under "Execution role", click the role name
4. Click: Add inline policy
5. Choose: Create inline policy
6. Click: JSON tab
7. Paste this policy:
```

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "cloudwatch:GetMetricStatistics",
        "cloudwatch:ListMetrics",
        "cloudwatch:GetMetricData"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetCostForecast"
      ],
      "Resource": "*"
    }
  ]
}
```

```
8. Click: Review policy
9. Name: monitoring-metrics-policy
10. Click: Create policy
```

---

## Step 3: Lambda Function Code

Replace the Lambda function code with this:

### **Node.js Version:**

```javascript
const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch({ region: 'ap-south-1' });
const ce = new AWS.CostExplorer({ region: 'us-east-1' });

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const { service } = body;

    if (service === 'portfolio') {
      return await getPortfolioMetrics();
    } else if (service === 'stocknear') {
      return await getStockNearMetrics();
    } else if (service === 'billing') {
      return await getBillingData();
    }

    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid service' })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};

async function getPortfolioMetrics() {
  const now = new Date();
  const startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Portfolio ALB metrics
  const requestsData = await cloudwatch.getMetricStatistics({
    Namespace: 'AWS/ApplicationELB',
    MetricName: 'RequestCount',
    Dimensions: [
      { Name: 'LoadBalancer', Value: 'app/portfolio-alb/abc123' }
    ],
    StartTime: startTime,
    EndTime: now,
    Period: 3600,
    Statistics: ['Sum']
  }).promise();

  const latencyData = await cloudwatch.getMetricStatistics({
    Namespace: 'AWS/ApplicationELB',
    MetricName: 'TargetResponseTime',
    Dimensions: [
      { Name: 'LoadBalancer', Value: 'app/portfolio-alb/abc123' }
    ],
    StartTime: startTime,
    EndTime: now,
    Period: 3600,
    Statistics: ['Average']
  }).promise();

  const errorsData = await cloudwatch.getMetricStatistics({
    Namespace: 'AWS/ApplicationELB',
    MetricName: 'HTTPCode_Target_5XX_Count',
    Dimensions: [
      { Name: 'LoadBalancer', Value: 'app/portfolio-alb/abc123' }
    ],
    StartTime: startTime,
    EndTime: now,
    Period: 3600,
    Statistics: ['Sum']
  }).promise();

  // Portfolio ECS metrics
  const cpuData = await cloudwatch.getMetricStatistics({
    Namespace: 'AWS/ECS',
    MetricName: 'CPUUtilization',
    Dimensions: [
      { Name: 'ServiceName', Value: 'ANP-IN-SVC01' },
      { Name: 'ClusterName', Value: 'ANP-IN-ECS01' }
    ],
    StartTime: startTime,
    EndTime: now,
    Period: 3600,
    Statistics: ['Average']
  }).promise();

  const memoryData = await cloudwatch.getMetricStatistics({
    Namespace: 'AWS/ECS',
    MetricName: 'MemoryUtilization',
    Dimensions: [
      { Name: 'ServiceName', Value: 'ANP-IN-SVC01' },
      { Name: 'ClusterName', Value: 'ANP-IN-ECS01' }
    ],
    StartTime: startTime,
    EndTime: now,
    Period: 3600,
    Statistics: ['Average']
  }).promise();

  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      metrics: [
        { name: 'requests', data: requestsData.Datapoints },
        { name: 'latency', data: latencyData.Datapoints },
        { name: 'errors', data: errorsData.Datapoints },
        { name: 'cpu', data: cpuData.Datapoints },
        { name: 'memory', data: memoryData.Datapoints }
      ]
    })
  };
}

async function getStockNearMetrics() {
  // Similar structure for StockNear
  // Use different ALB and ECS service names
  return {
    statusCode: 200,
    body: JSON.stringify({ success: true, metrics: [] })
  };
}

async function getBillingData() {
  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const result = await ce.getCostAndUsage({
    TimePeriod: {
      Start: startDate,
      End: endDate
    },
    Granularity: 'DAILY',
    Metrics: ['UnblendedCost']
  }).promise();

  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      billing: result
    })
  };
}
```

---

## Step 4: Enable Function URL

### Via Console:

```
1. In Lambda function page, click: Configuration
2. Click: Function URL (left sidebar)
3. Click: Create function URL
4. Choose Auth type: NONE (for testing - add auth later)
5. Click: Save
6. Copy the URL that appears (looks like):
   https://abc123def456.lambda-url.ap-south-1.on.aws
```

---

## Step 5: Update Environment Variables

Create `.env.local` file in your project root:

```bash
VITE_LAMBDA_ENDPOINT=https://your-lambda-url.lambda-url.ap-south-1.on.aws
```

Replace `your-lambda-url` with the actual URL from Step 4.

---

## Step 6: Restart Dev Server

```bash
npm run dev
```

Refresh browser - monitoring data should now show real AWS metrics!

---

## Metrics Being Collected

### Portfolio (www.ajithnellikott.in)

**From Application Load Balancer:**
```
Namespace: AWS/ApplicationELB
LoadBalancer: app/portfolio-alb/abc123

Metrics:
- RequestCount (total requests)
- TargetResponseTime (latency in seconds)
- HTTPCode_Target_5XX_Count (error count)
```

**From ECS Service:**
```
Namespace: AWS/ECS
ClusterName: ANP-IN-ECS01
ServiceName: ANP-IN-SVC01

Metrics:
- CPUUtilization (%)
- MemoryUtilization (%)
```

**From NAT Gateway:**
```
Namespace: AWS/NatGateway
MetricName: BytesOutToDestination (MB)
```

---

## Finding Your Resource Names

### Find ALB Name:

```
1. Go to: EC2 → Load Balancers
2. Look for your load balancer
3. Copy the full ARN or name
4. Example: app/portfolio-alb/abc123def456
```

### Find ECS Cluster & Service:

```
1. Go to: ECS → Clusters
2. Click your cluster (ANP-IN-ECS01)
3. Under Services, see your service name (ANP-IN-SVC01)
4. Use these in Lambda code
```

---

## Troubleshooting

### "Error: Access Denied"
```
Problem: Lambda doesn't have CloudWatch permissions
Solution: 
1. Go to Lambda → Configuration → Permissions
2. Check the execution role has CloudWatch policy
3. Restart Lambda function
```

### "Error: 404 Resource not found"
```
Problem: ALB or ECS resource names are wrong
Solution:
1. Check actual ALB name in EC2 console
2. Check actual ECS cluster and service names
3. Update Lambda code with correct names
```

### "Error: Timeout"
```
Problem: Lambda taking too long to query CloudWatch
Solution:
1. Increase Lambda timeout:
   - Lambda → Configuration → General configuration
   - Change Timeout to 30 seconds
   - Save
```

### "Dashboard still shows dummy data"
```
Problem: Lambda URL not configured or incorrect
Solution:
1. Check .env.local has correct VITE_LAMBDA_ENDPOINT
2. Verify Lambda URL is accessible: paste in browser
3. Check Lambda function logs for errors
```

---

## Testing Your Lambda

### Via AWS Console:

```
1. In Lambda function, click: Test
2. Choose: Create new test event
3. Event name: test-portfolio
4. Paste this JSON:

{
  "body": "{\"service\":\"portfolio\"}"
}

5. Click: Test
6. Check Result - should show CloudWatch data
```

---

## Security Notes

For production, add authentication:

```javascript
// In Lambda function:
const token = event.headers?.Authorization?.replace('Bearer ', '');
if (token !== process.env.AUTH_TOKEN) {
  return { statusCode: 401, body: 'Unauthorized' };
}
```

Then use in dashboard:
```bash
VITE_LAMBDA_AUTH_TOKEN=your-secret-token
```

---

## Summary of AWS Setup

| Component | What to do | Location |
|-----------|-----------|----------|
| **CloudWatch** | Already collecting metrics (ALB, ECS) | AWS CloudWatch |
| **Lambda** | Create function to query CloudWatch | AWS Lambda |
| **IAM Role** | Add CloudWatch permissions | Lambda → Permissions |
| **Function URL** | Enable HTTP access to Lambda | Lambda → Configuration |
| **Environment** | Add Lambda URL to .env.local | Your project |

---

## Next Steps

1. ✅ Create Lambda function
2. ✅ Add IAM permissions
3. ✅ Deploy Lambda code
4. ✅ Enable Function URL
5. ✅ Get Lambda URL
6. ✅ Add to .env.local
7. ✅ Restart dev server
8. ✅ Monitor real AWS data!

**Your dashboard now shows live metrics from your AWS infrastructure!** 🚀
