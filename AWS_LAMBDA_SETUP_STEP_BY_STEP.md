# AWS Lambda Setup - Complete Step-by-Step Guide

## Overview
You need a Lambda function that:
1. Receives requests from your dashboard
2. Queries CloudWatch for metrics
3. Returns the data as JSON

---

## PART 1: Create Lambda Function

### Step 1.1: Open AWS Lambda Console

```
1. Go to: https://console.aws.amazon.com/lambda/
2. Make sure Region is: ap-south-1 (Mumbai)
3. Click: Create function (orange button)
```

### Step 1.2: Configure Function

```
Choose: Author from scratch

Fill in:
  Function name:  monitoring-metrics
  Runtime:        Node.js 20.x
  Architecture:   x86_64
  
Execution role:   Create a new role with basic Lambda permissions
  (default is fine)

Click: Create function
```

### Step 1.3: Wait for Creation

```
You'll see:
  "Successfully created the function"
  
Page will show your function code editor.
```

---

## PART 2: Add IAM Permissions

Your Lambda needs permission to read CloudWatch data.

### Step 2.1: Navigate to Permissions

```
In Lambda function page:
  1. Click: Configuration (top menu)
  2. Click: Permissions (left sidebar)
  3. Under "Execution role", you'll see a role name
     Example: monitoring-metrics-role-abc123
  4. Click on the role name (it opens in new tab)
```

### Step 2.2: Add CloudWatch Permission

```
In IAM Role page:
  1. Click: Add permissions (top right)
  2. Click: Create inline policy
  3. Click: JSON tab
  4. Delete existing JSON
  5. Paste this:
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
        "ce:GetCostAndUsage"
      ],
      "Resource": "*"
    }
  ]
}
```

```
  6. Click: Review policy
  7. Policy name: monitoring-metrics-policy
  8. Click: Create policy
  
Wait for: "Successfully created the inline policy"
```

### Step 2.3: Go Back to Lambda

```
Close the IAM tab, return to Lambda function tab
```

---

## PART 3: Add Lambda Code

### Step 3.1: Copy Your CloudWatch Names

First, find your actual resource names in AWS:

#### **Find ALB Name:**
```
1. Go to: EC2 → Load Balancers
2. Find your load balancer (e.g., "portfolio-alb")
3. Copy the full name from the Name column
4. Example: app/portfolio-alb/abc123def456
```

#### **Find ECS Cluster & Service:**
```
1. Go to: ECS → Clusters
2. Click your cluster name
3. Note the cluster name (e.g., "ANP-IN-ECS01")
4. Under Services, note the service name (e.g., "ANP-IN-SVC01")
```

### Step 3.2: Replace Code in Lambda

```
In Lambda function:
  1. Click on the code editor (where it says "index.mjs")
  2. Select ALL code (Ctrl+A)
  3. Delete it
  4. Paste the code below
  5. Click: Deploy (orange button, top right)
```

**Paste This Code:**

```javascript
const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch({ region: 'ap-south-1' });
const ce = new AWS.CostExplorer({ region: 'us-east-1' });

exports.handler = async (event) => {
  try {
    console.log('Event:', JSON.stringify(event));
    
    const body = event.body ? JSON.parse(event.body) : {};
    const service = body.service || 'portfolio';

    if (service === 'portfolio') {
      const data = await getPortfolioMetrics();
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify(data)
      };
    } else if (service === 'billing') {
      const data = await getBillingData();
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify(data)
      };
    }

    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid service' })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      })
    };
  }
};

async function getPortfolioMetrics() {
  const now = new Date();
  const startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // CHANGE THESE TO YOUR ACTUAL VALUES:
  const ALB_NAME = 'app/portfolio-alb/abc123def456';  // Your ALB name
  const ECS_CLUSTER = 'ANP-IN-ECS01';                 // Your cluster name
  const ECS_SERVICE = 'ANP-IN-SVC01';                 // Your service name

  try {
    // Get Requests from ALB
    const requestsResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'RequestCount',
      Dimensions: [
        { Name: 'LoadBalancer', Value: ALB_NAME }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,
      Statistics: ['Sum']
    }).promise();

    // Get Latency from ALB
    const latencyResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'TargetResponseTime',
      Dimensions: [
        { Name: 'LoadBalancer', Value: ALB_NAME }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,
      Statistics: ['Average']
    }).promise();

    // Get 5xx Errors from ALB
    const errorsResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'HTTPCode_Target_5XX_Count',
      Dimensions: [
        { Name: 'LoadBalancer', Value: ALB_NAME }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,
      Statistics: ['Sum']
    }).promise();

    // Get CPU from ECS
    const cpuResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ECS',
      MetricName: 'CPUUtilization',
      Dimensions: [
        { Name: 'ClusterName', Value: ECS_CLUSTER },
        { Name: 'ServiceName', Value: ECS_SERVICE }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,
      Statistics: ['Average']
    }).promise();

    // Get Memory from ECS
    const memoryResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ECS',
      MetricName: 'MemoryUtilization',
      Dimensions: [
        { Name: 'ClusterName', Value: ECS_CLUSTER },
        { Name: 'ServiceName', Value: ECS_SERVICE }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,
      Statistics: ['Average']
    }).promise();

    // Format data for dashboard
    const formatMetric = (dataPoints, metricName, unit) => {
      const sorted = dataPoints.sort((a, b) => a.Timestamp - b.Timestamp);
      return {
        metricName,
        unit,
        dataPoints: sorted.map(dp => ({
          timestamp: dp.Timestamp.toLocaleTimeString(),
          value: dp.Sum || dp.Average || 0
        })),
        stats: {
          min: Math.min(...sorted.map(d => d.Sum || d.Average || 0)),
          max: Math.max(...sorted.map(d => d.Sum || d.Average || 0)),
          avg: sorted.reduce((a, b) => a + (b.Sum || b.Average || 0), 0) / sorted.length,
          sum: sorted.reduce((a, b) => a + (b.Sum || 0), 0)
        }
      };
    };

    return {
      success: true,
      metrics: {
        traffic: formatMetric(requestsResult.Datapoints, 'RequestCount', 'Count'),
        latency: formatMetric(latencyResult.Datapoints, 'TargetResponseTime', 'ms'),
        errors: formatMetric(errorsResult.Datapoints, 'HTTPCode_Target_5XX_Count', 'Count'),
        cpu: formatMetric(cpuResult.Datapoints, 'CPUUtilization', '%'),
        memory: formatMetric(memoryResult.Datapoints, 'MemoryUtilization', '%')
      }
    };
  } catch (error) {
    console.error('Error fetching metrics:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

async function getBillingData() {
  try {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const result = await ce.getCostAndUsage({
      TimePeriod: {
        Start: startDate,
        End: endDate
      },
      Granularity: 'DAILY',
      Metrics: ['UnblendedCost'],
      GroupBy: [
        {
          Type: 'DIMENSION',
          Key: 'SERVICE'
        }
      ]
    }).promise();

    // Calculate total cost
    let totalCost = 0;
    result.ResultsByTime.forEach(period => {
      period.Total.UnblendedCost.Amount && (totalCost += parseFloat(period.Total.UnblendedCost.Amount));
    });

    return {
      success: true,
      billing: {
        estimatedCharges: Math.round(totalCost * 100) / 100,
        budget: 100,
        remaining: Math.round((100 - totalCost) * 100) / 100,
        percentUsed: Math.round((totalCost / 100) * 100)
      }
    };
  } catch (error) {
    console.error('Error fetching billing:', error);
    return {
      success: false,
      error: error.message
    };
  }
}
```

### Step 3.3: Update Your Resource Names

**In the code above, find and replace:**

```javascript
// CHANGE THESE TO YOUR ACTUAL VALUES:
const ALB_NAME = 'app/portfolio-alb/abc123def456';  // ← Put your ALB name here
const ECS_CLUSTER = 'ANP-IN-ECS01';                 // ← Put your cluster name here
const ECS_SERVICE = 'ANP-IN-SVC01';                 // ← Put your service name here
```

**Example if your actual names are:**
```javascript
const ALB_NAME = 'app/my-portfolio-lb/1234567890abcdef';
const ECS_CLUSTER = 'production-cluster';
const ECS_SERVICE = 'web-service';
```

### Step 3.4: Deploy

```
Click: Deploy (orange button, top right)
Wait for: "Successfully deployed"
```

---

## PART 4: Enable Function URL

Your Lambda needs an HTTP endpoint to call from your dashboard.

### Step 4.1: Create Function URL

```
In Lambda function page:
  1. Click: Configuration (top menu)
  2. Click: Function URL (left sidebar)
  3. Click: Create function URL
```

### Step 4.2: Configure

```
Settings:
  Auth type: NONE
  (For production, change to AWS_IAM and add auth token)

Click: Save
```

### Step 4.3: Copy Your URL

```
You'll see:
  Function URL: https://abc123def456.lambda-url.ap-south-1.on.aws

COPY THIS URL ← You'll need it
```

---

## PART 5: Test Lambda Function

### Step 5.1: Create Test Event

```
In Lambda function page:
  1. Click: Test (top menu)
  2. If no test events, click: Create new test event
  3. Test name: test-portfolio
  4. Event JSON:
```

```json
{
  "body": "{\"service\":\"portfolio\"}"
}
```

```
  5. Click: Test
  6. Look at Result:
     - Should show green "Succeeded"
     - Should show your metrics data
```

### Step 5.2: Check CloudWatch Logs

```
If error, check logs:
  1. Click: Monitor (top menu)
  2. Click: Logs (left sidebar)
  3. Click: /aws/lambda/monitoring-metrics
  4. See recent log streams
  5. Click to expand and see errors
```

---

## PART 6: Connect to Your Dashboard

### Step 6.1: Create .env.local

```
In your project root:
  Create file: .env.local

Add:
  VITE_LAMBDA_ENDPOINT=https://your-url-here.lambda-url.ap-south-1.on.aws
```

**Example:**
```
VITE_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws
```

### Step 6.2: Restart Dev Server

```
Terminal:
  npm run dev
```

### Step 6.3: Refresh Dashboard

```
Browser: http://localhost:5173

You should see REAL AWS data instead of dummy data!
```

---

## Troubleshooting

### "Access Denied" or "UnauthorizedOperation"

```
Problem: Lambda doesn't have CloudWatch permissions
Solution:
  1. Check IAM role has CloudWatch permissions (Part 2)
  2. Wait 1-2 minutes for permissions to sync
  3. Test Lambda again (Part 5)
```

### "Resource not found"

```
Problem: ALB name, cluster name, or service name is wrong
Solution:
  1. Go to EC2 → Load Balancers (find actual ALB name)
  2. Go to ECS → Clusters → your cluster (find actual names)
  3. Update the names in Lambda code (Part 3.3)
  4. Click Deploy
  5. Test again
```

### "Timeout"

```
Problem: Lambda taking too long to query CloudWatch
Solution:
  1. Click: Configuration
  2. Click: General configuration
  3. Change Timeout: 30 seconds (or more)
  4. Click Save
  5. Test again
```

### "Dashboard still shows dummy data"

```
Problem: Dashboard not using Lambda
Solution:
  1. Check .env.local has VITE_LAMBDA_ENDPOINT
  2. Verify URL is correct (copy from Part 4.3)
  3. Restart dev server: npm run dev
  4. Clear browser cache: Ctrl+Shift+Delete
  5. Refresh page: F5
  6. Check browser console for errors (F12)
```

### "CORS errors in browser console"

```
Problem: Browser blocking Lambda request
Solution:
  Lambda already has CORS headers in code:
    'Access-Control-Allow-Origin': '*'
  
  If still fails:
  1. Check Lambda logs (Part 5.2)
  2. Verify Lambda URL is accessible
  3. Test in browser: paste Lambda URL, should return JSON
```

---

## Testing Lambda URL Directly

### Via Browser

```
1. Copy your Lambda URL from Part 4.3
   https://abc123def456.lambda-url.ap-south-1.on.aws

2. Paste in browser
   
3. If Function URL works, you'll see:
   {"success":false,"error":"Invalid service"}
   (That's OK - we didn't specify a service)

4. If error 404:
   Function URL not enabled, go back to Part 4
```

### Via curl (Terminal)

```bash
# Test portfolio metrics
curl -X POST https://your-url.lambda-url.ap-south-1.on.aws \
  -H "Content-Type: application/json" \
  -d '{"service":"portfolio"}'

# Should return JSON with your metrics
```

---

## Summary

| Step | What | Where |
|------|------|-------|
| **1** | Create Lambda | AWS Lambda Console |
| **2** | Add Permissions | IAM Role |
| **3** | Add Code | Lambda Code Editor |
| **4** | Enable URL | Lambda Configuration |
| **5** | Test | Lambda Test Tab |
| **6** | Connect | .env.local file |

---

## Next: What's Your Next Question?

- Need help finding ALB name? → Go to Part 3.1
- Getting an error? → Check Troubleshooting
- Want to add more metrics? → Ask me
- Ready to deploy to production? → Security setup needed

Your dashboard is now **live with real AWS data!** 🚀
