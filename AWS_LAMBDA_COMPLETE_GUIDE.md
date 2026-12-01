# AWS Lambda Complete Setup Guide - Detailed with Infrastructure Explanation

## Overview of Your Monitoring Architecture

Your current setup:
```
Your Portfolio & StockNear Apps
        ↓
   AWS CloudWatch
   (Collects metrics from ALB, ECS)
        ↓
   AWS Lambda
   (Queries CloudWatch & returns JSON)
        ↓
   Function URL (HTTPS endpoint)
        ↓
Your React Dashboard
   (Displays real AWS data)
```

---

# PART 1: Create Lambda Function - DETAILED

## What is AWS Lambda?
Lambda is a **serverless function** - you don't manage servers, just upload code and AWS runs it when called. Perfect for getting CloudWatch data.

## Step 1.1: Navigate to AWS Lambda Console

```
Browser:
  1. Go to: https://console.aws.amazon.com/lambda/
  2. Make sure you're in region: ap-south-1 (Mumbai)
     (Check top-right corner of AWS console)
  3. If wrong region, click region dropdown → Select ap-south-1
```

**What you'll see:**
```
AWS Lambda Dashboard
├─ Functions (empty list if first time)
├─ Create function (orange button, top right)
└─ Getting started guide
```

## Step 1.2: Click "Create Function"

```
You'll see a form with options:
  ○ Author from scratch (← Select this)
  ○ Use a blueprint
  ○ Container image
  ○ Browse serverless app repository
```

## Step 1.3: Fill in Function Details

**Form Fields:**

```
1. Function name:
   Enter: monitoring-metrics
   (This is what you'll call it)

2. Runtime:
   Dropdown → Node.js 20.x
   (Latest Node.js version)

3. Architecture:
   ○ x86_64 (← Select this)
   ○ arm64

4. Permissions:
   Change default execution role
   ├─ ○ Create a new role with basic Lambda permissions (← Select)
   │
   └─ Role name auto-fills: 
      monitoring-metrics-role-[random]
```

## Step 1.4: Create Function

```
Click: Create function (orange button at bottom)

Wait for: "Successfully created the function"

You'll see:
  ✓ Function created
  ✓ Code editor appears
  ✓ Default "Hello from Lambda" code shown
```

**What happened:**
- AWS created the Lambda function
- AWS created an IAM role for permissions
- Function is ready for code

---

# PART 2: Add IAM Permissions - DETAILED

## Why IAM Permissions?

Your Lambda needs **permission to read CloudWatch data**. Without it, queries will fail with "AccessDenied".

### Current Permission Flow:
```
Lambda Function
   ↓
(needs permission to read)
   ↓
AWS CloudWatch
   ↓
Your metrics (RequestCount, CPU%, etc.)
```

## Step 2.1: Go to Function Configuration

```
In Lambda function page:
  1. Click: Configuration (top menu bar)
  2. Left sidebar appears with options:
     ├─ General configuration
     ├─ Permissions (← Click this)
     ├─ Environment variables
     ├─ Function URL
     └─ etc.
```

## Step 2.2: Find Your Execution Role

```
Under "Permissions" section:
  You'll see:
  "Execution role"
  └─ Role name: monitoring-metrics-role-abc123def456
  
Click on the role name
  ↓
Opens in NEW TAB (keep Lambda tab open too)
```

## Step 2.3: Add Policy to Role

**In the IAM Role tab:**

```
You're now in IAM console
  1. Find section: "Permissions"
  2. Click: Add permissions (dropdown, top right)
  3. Click: Create inline policy
```

**What's an inline policy?**
- A permission rule specific to this role
- Says "this role can do these actions"

## Step 2.4: Add CloudWatch Permissions

```
In the policy editor:
  1. Click: JSON (tab at top)
  2. Delete all existing JSON
  3. Paste this exact policy:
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

**What this means:**
```
Statement 1: CloudWatch Permissions
  ├─ GetMetricStatistics: Get metric data for a time range
  ├─ ListMetrics: See available metrics
  └─ GetMetricData: Get metric details

Statement 2: Cost Explorer Permissions
  └─ GetCostAndUsage: Get billing/cost data
```

```
  4. Click: Review policy (button bottom right)
  5. Policy name field appears:
     Enter: monitoring-metrics-policy
  6. Click: Create policy (blue button)
  7. Wait for: "Successfully created the inline policy"
```

**Success indicator:**
```
You'll see under "Permissions":
  ✓ monitoring-metrics-policy (inline)
  ✓ AWSLambdaBasicExecutionRole (created with function)
```

---

# PART 3: Add Lambda Code - DETAILED

## Infrastructure Concept

Your Lambda will:
1. Receive request from dashboard
2. Query CloudWatch for specific metrics
3. Format data as JSON
4. Return to dashboard

```
Dashboard Request:
{
  "body": "{\"service\":\"portfolio\"}"
}
        ↓
Lambda receives → Parses request
        ↓
Queries CloudWatch for:
  ├─ ALB metrics (Requests, Latency, Errors)
  ├─ ECS metrics (CPU, Memory)
  └─ NAT metrics (Traffic)
        ↓
Formats as JSON with timestamps
        ↓
Returns to dashboard
```

## Step 3.1: Find Your AWS Resource Names

**You MUST have these values BEFORE adding code:**

### A) Find ALB Name

```
AWS Console:
  1. Go to: EC2 → Load Balancers
  2. Look for your load balancer
     Example names:
     - portfolio-alb
     - app/portfolio-alb/abc123def456
  3. Copy the FULL ARN or name
  
In Name column:
  You'll see: app/portfolio-alb/abc123def456
  
COPY THIS EXACTLY
```

### B) Find ECS Cluster Name

```
AWS Console:
  1. Go to: ECS → Clusters
  2. Click your cluster
  3. Note the name:
     Example: ANP-IN-ECS01
     
COPY THIS EXACTLY
```

### C) Find ECS Service Name

```
In the same cluster page:
  1. Look for "Services" section
  2. Under Services tab, see your service:
     Example: ANP-IN-SVC01
     
COPY THIS EXACTLY
```

## Step 3.2: Go Back to Lambda

```
Return to Lambda tab (keep open from Step 1)
  1. Find "index.mjs" tab (code editor)
  2. The code editor shows default code
```

## Step 3.3: Replace Code

```
In code editor:
  1. Select ALL code (Ctrl+A)
  2. Delete it
  3. Paste the complete code below:
```

**Copy and paste this ENTIRE code:**

```javascript
const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch({ region: 'ap-south-1' });
const ce = new AWS.CostExplorer({ region: 'us-east-1' });

// REPLACE THESE WITH YOUR ACTUAL VALUES:
const ALB_NAME = 'app/portfolio-alb/abc123def456';  // Your ALB name from Step 3.1 A
const ECS_CLUSTER = 'ANP-IN-ECS01';                 // Your cluster name from Step 3.1 B
const ECS_SERVICE = 'ANP-IN-SVC01';                 // Your service name from Step 3.1 C

exports.handler = async (event) => {
  try {
    console.log('Received event:', JSON.stringify(event));
    
    const body = event.body ? JSON.parse(event.body) : {};
    const service = body.service || 'portfolio';

    if (service === 'portfolio') {
      return await getPortfolioMetrics();
    } else if (service === 'billing') {
      return await getBillingData();
    }

    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Invalid service' })
    };
  } catch (error) {
    console.error('Lambda error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      })
    };
  }
};

async function getPortfolioMetrics() {
  const now = new Date();
  const startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours

  try {
    console.log(`Querying metrics from ${startTime} to ${now}`);

    // Query 1: Requests from ALB
    console.log('Fetching RequestCount...');
    const requestsResult = await cloudwatch.getMetricStatistics({
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'RequestCount',
      Dimensions: [
        { Name: 'LoadBalancer', Value: ALB_NAME }
      ],
      StartTime: startTime,
      EndTime: now,
      Period: 3600,  // 1 hour buckets
      Statistics: ['Sum']
    }).promise();

    // Query 2: Response Time (Latency) from ALB
    console.log('Fetching TargetResponseTime...');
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

    // Query 3: 5xx Errors from ALB
    console.log('Fetching HTTPCode_Target_5XX_Count...');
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

    // Query 4: CPU from ECS
    console.log('Fetching CPUUtilization...');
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

    // Query 5: Memory from ECS
    console.log('Fetching MemoryUtilization...');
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
      const values = sorted.map(d => d.Sum || d.Average || 0);
      
      return {
        metricName,
        metricType: metricName,
        unit,
        dataPoints: sorted.map(dp => ({
          timestamp: dp.Timestamp.toLocaleTimeString(),
          value: dp.Sum || dp.Average || 0
        })),
        stats: {
          min: Math.min(...values),
          max: Math.max(...values),
          avg: values.reduce((a, b) => a + b, 0) / values.length || 0,
          sum: values.reduce((a, b) => a + b, 0)
        }
      };
    };

    const formattedData = {
      success: true,
      metrics: {
        traffic: formatMetric(requestsResult.Datapoints, 'RequestCount', 'Count'),
        latency: formatMetric(latencyResult.Datapoints, 'TargetResponseTime', 'ms'),
        errors: formatMetric(errorsResult.Datapoints, 'HTTPCode_Target_5XX_Count', 'Count'),
        cpu: formatMetric(cpuResult.Datapoints, 'CPUUtilization', '%'),
        memory: formatMetric(memoryResult.Datapoints, 'MemoryUtilization', '%')
      }
    };

    console.log('Successfully formatted metrics');
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(formattedData)
    };
  } catch (error) {
    console.error('Error fetching metrics:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
}

async function getBillingData() {
  try {
    console.log('Fetching billing data...');
    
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

    let totalCost = 0;
    result.ResultsByTime.forEach(period => {
      if (period.Total && period.Total.UnblendedCost) {
        totalCost += parseFloat(period.Total.UnblendedCost.Amount || 0);
      }
    });

    const billingData = {
      success: true,
      billing: {
        estimatedCharges: Math.round(totalCost * 100) / 100,
        budget: 100,
        remaining: Math.round((100 - totalCost) * 100) / 100,
        percentUsed: Math.round((totalCost / 100) * 100)
      }
    };

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(billingData)
    };
  } catch (error) {
    console.error('Error fetching billing:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
}
```

## Step 3.4: Replace Your Values

**CRITICAL: Update these 3 lines with YOUR values:**

```javascript
// Line 5-7 - CHANGE THESE:
const ALB_NAME = 'app/portfolio-alb/abc123def456';  // ← Put YOUR ALB name
const ECS_CLUSTER = 'ANP-IN-ECS01';                 // ← Put YOUR cluster name
const ECS_SERVICE = 'ANP-IN-SVC01';                 // ← Put YOUR service name
```

**Example if your actual names are:**
```javascript
const ALB_NAME = 'app/my-load-balancer/1a2b3c4d5e6f7g8h';
const ECS_CLUSTER = 'production-web-cluster';
const ECS_SERVICE = 'web-api-service';
```

## Step 3.5: Deploy

```
In Lambda code editor:
  1. Click: Deploy (orange button, top right)
  2. Wait for: "Successfully deployed"
  3. You'll see confirmation message
```

**What happened:**
- AWS packaged your code
- AWS made it ready to execute
- Your Lambda is now live but not accessible yet

---

# PART 4: Enable Function URL - DETAILED

## Why Function URL?

Your dashboard needs an **HTTPS endpoint** to call Lambda. Function URL provides this automatically.

```
Before (no URL):
  Dashboard → Can't reach Lambda
  
After (with Function URL):
  Dashboard → https://abc123.lambda-url.ap-south-1.on.aws → Lambda
```

## Step 4.1: Navigate to Function URL Settings

```
In Lambda function page:
  1. Click: Configuration (top menu)
  2. Left sidebar:
     ├─ General configuration
     ├─ Permissions
     ├─ Environment variables
     ├─ Function URL (← Click this)
     └─ etc.
```

## Step 4.2: Create Function URL

```
In Function URL section:
  You'll see: "Create function URL"
  Click it
```

## Step 4.3: Configure URL Settings

```
Form appears:
  
1. Auth type (most important):
   ○ AWS_IAM (requires AWS credentials)
   ○ NONE (← Select this for dashboard)
   
   For dashboard: Choose NONE
   (Later for production, use AWS_IAM with token)

2. Cross-origin resource sharing (CORS):
   Auto-enabled when you create URL
   (Allows dashboard to call from different domain)

Click: Save
```

**Success:**
```
You'll see:
  "Function URL successfully created"
  
With your URL:
  https://abc123def456.lambda-url.ap-south-1.on.aws

This is your endpoint!
```

## Step 4.4: Copy and Save Your URL

```
Your Lambda URL format:
  https://[random-id].lambda-url.ap-south-1.on.aws

COPY THIS EXACTLY - You'll need it in Step 6
```

---

# PART 5: Test Lambda - DETAILED

## Why Test?

Before connecting to dashboard, verify Lambda works correctly:
1. Can it receive requests?
2. Can it query CloudWatch?
3. Does it return data?

## Step 5.1: Create Test Event

```
In Lambda function page:
  1. Click: Test (top menu)
  2. If no saved events, see: "No test events yet"
  3. Click: Create new test event
```

## Step 5.2: Configure Test

```
Test configuration form:

1. Event source:
   AWS service (already selected)

2. Event template:
   None (default)

3. Test name:
   Enter: test-portfolio

4. Event JSON:
   Delete default and paste:
```

```json
{
  "body": "{\"service\":\"portfolio\"}"
}
```

**What this means:**
```
"body": "{\"service\":\"portfolio\"}"
  ↓
Simulates dashboard sending:
  Service: "portfolio" 
  (Get portfolio metrics, not billing)
```

```
5. Click: Save
6. Click: Test (orange button)
7. Wait for execution...
```

## Step 5.3: Check Results

**Success Result:**
```
Execution result: Succeeded

You'll see:
{
  "statusCode": 200,
  "headers": { ... },
  "body": "{
    \"success\": true,
    \"metrics\": {
      \"traffic\": { ... real data ... },
      \"latency\": { ... real data ... },
      \"errors\": { ... real data ... },
      \"cpu\": { ... real data ... },
      \"memory\": { ... real data ... }
    }
  }"
}
```

**Error Result:**
```
Execution result: Failed

Common errors:
  "AccessDenied" → IAM permissions not ready (wait 2 minutes)
  "Resource not found" → ALB/cluster/service names wrong
  "Timeout" → Lambda took too long (increase timeout)
```

## Step 5.4: Check Logs if Error

```
If error occurs:
  1. Click: Monitor (top menu)
  2. Click: Logs (left sidebar)
  3. Click: /aws/lambda/monitoring-metrics
  4. See recent log streams
  5. Click to expand
  6. Read error details
```

**Example error log:**
```
Request ID: abc-123-def
Task timed out after 30 seconds
  → Solution: Increase timeout to 60 seconds
  
RequestCanceled when calling the GetMetricStatistics operation
  → Solution: Check ALB name is correct
  
User is not authorized to perform action
  → Solution: Wait 2 minutes for IAM permissions to sync
```

---

# PART 6: Connect to Dashboard - DETAILED

## Infrastructure: Final Connection

```
Lambda (working, tested)
  ↓
Function URL endpoint
  ↓
.env.local (your config file)
  ↓
React app reads VITE_LAMBDA_ENDPOINT
  ↓
Dashboard calls Lambda
  ↓
Gets real AWS metrics
  ↓
Displays on monitoring dashboard
```

## Step 6.1: Create .env.local File

**In your project root directory:**

```
Your project structure:
  my-project/
  ├─ src/
  ├─ package.json
  ├─ .env.example (exists)
  ├─ .env.local (← Create this)
  └─ ...
```

**How to create:**

### Option A: Terminal
```bash
cd /path/to/your/project
echo "VITE_LAMBDA_ENDPOINT=https://your-url-here.lambda-url.ap-south-1.on.aws" > .env.local
```

### Option B: Text Editor
```
1. Open VSCode
2. Right-click project folder → New File
3. Name: .env.local
4. Add content (see Step 6.2)
```

## Step 6.2: Add Your Lambda URL

**In .env.local:**

```env
VITE_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws
```

**Replace `abc123def456` with YOUR actual URL from Part 4**

**Example:**
```env
VITE_LAMBDA_ENDPOINT=https://xyz789abc123.lambda-url.ap-south-1.on.aws
```

## Step 6.3: Restart Dev Server

**In terminal:**

```bash
# Stop current server
Ctrl+C

# Restart
npm run dev
```

**Wait for:**
```
✓ VITE v8.3.8 ready in 1234 ms
✓ Local: http://localhost:5173
```

## Step 6.4: Refresh Dashboard

```
Browser:
  1. Go to: http://localhost:5173
  2. Press: F5 (refresh)
  3. Open DevTools: F12
  4. Check Console for messages
```

**Success indicators:**
```
✓ Dashboard loads
✓ Monitoring section shows real data (not dummy data)
✓ Charts show actual AWS metrics
✓ No errors in console (F12)
✓ Data updates periodically
```

**Check data is real:**
```
Look for:
  - Different numbers than before
  - Timestamps from actual time ranges
  - Matching your actual AWS usage patterns
```

---

# PART 7: Infrastructure Summary

## Complete Data Flow

```
AWS Infrastructure:
  Your Apps (Portfolio, StockNear)
    ├─ Running on ECS (Fargate)
    ├─ Behind Application Load Balancer
    └─ Sends metrics to CloudWatch
         ↓
  CloudWatch (Metric Storage)
    ├─ RequestCount (from ALB)
    ├─ TargetResponseTime (from ALB)
    ├─ HTTPCode_Target_5XX_Count (from ALB)
    ├─ CPUUtilization (from ECS)
    └─ MemoryUtilization (from ECS)
         ↓
  Lambda Function (monitoring-metrics)
    ├─ Receives request from dashboard
    ├─ Queries CloudWatch for metrics
    ├─ Formats data as JSON
    └─ Returns via Function URL
         ↓
  Your Dashboard (React App)
    ├─ Calls Lambda via Function URL
    ├─ Receives JSON metrics
    ├─ Displays charts and data
    └─ Updates every 5 seconds
```

## Metrics Your Lambda Collects

```
From Application Load Balancer (AWS/ApplicationELB):
  ├─ RequestCount
  │  What: Total HTTP requests per hour
  │  Used for: Traffic chart
  │
  ├─ TargetResponseTime
  │  What: Average time to respond (seconds)
  │  Used for: Latency chart
  │
  └─ HTTPCode_Target_5XX_Count
     What: Number of 500+ errors per hour
     Used for: Error tracking

From ECS Service (AWS/ECS):
  ├─ CPUUtilization
  │  What: Average CPU % across all tasks
  │  Used for: CPU chart
  │
  └─ MemoryUtilization
     What: Average memory % across all tasks
     Used for: Memory chart

From Cost Explorer (AWS/CE):
  └─ GetCostAndUsage
     What: AWS billing data
     Used for: Budget card
```

---

# TROUBLESHOOTING DETAILED

## Error: "AccessDenied" or "UnauthorizedOperation"

**Cause:** IAM permissions not synced yet

**Solution:**
```
1. Wait 2-3 minutes after adding policy
2. Go to Lambda → Test → Run test again
3. If still fails, verify policy in IAM console
4. Confirm all 3 permissions added:
   ✓ cloudwatch:GetMetricStatistics
   ✓ cloudwatch:ListMetrics
   ✓ cloudwatch:GetMetricData
5. Try again
```

## Error: "Resource not found" or "InvalidParameter"

**Cause:** Wrong ALB, cluster, or service name

**Solution:**
```
1. Go to your Lambda code (Part 3)
2. Check lines 5-7:
   const ALB_NAME = 'app/portfolio-alb/abc123def456';
   const ECS_CLUSTER = 'ANP-IN-ECS01';
   const ECS_SERVICE = 'ANP-IN-SVC01';

3. Verify each name:
   ALB_NAME → EC2 → Load Balancers (copy exact name)
   ECS_CLUSTER → ECS → Clusters (copy exact name)
   ECS_SERVICE → ECS → Cluster → Services (copy exact name)

4. Update code with correct names
5. Click Deploy
6. Test again
```

## Error: "Task timed out after 30 seconds"

**Cause:** Lambda taking too long to query CloudWatch

**Solution:**
```
1. In Lambda → Configuration → General configuration
2. Find "Timeout"
3. Change from 30 seconds to 60 seconds
4. Click Save
5. Test again
```

## Error: "Dashboard still shows dummy data"

**Cause:** Dashboard not using Lambda URL

**Solution:**
```
1. Check .env.local file exists:
   Project root/.env.local
   ✓ File should exist

2. Verify content:
   VITE_LAMBDA_ENDPOINT=https://your-url.lambda-url.ap-south-1.on.aws
   ✓ No spaces before/after

3. Restart dev server:
   npm run dev

4. Clear browser cache:
   Ctrl+Shift+Delete → Clear all

5. Refresh dashboard:
   F5

6. Check browser console (F12):
   Should NOT see fetch errors
   Should see network request to Lambda URL
```

## Error: "CORS error" in browser console

**Cause:** Browser blocking Lambda request

**Solution:**
```
1. Lambda Function URL auto-enables CORS
   (should be working)

2. Test Lambda URL directly in browser:
   Paste your Lambda URL in address bar
   
   Should see JSON response or error
   If 404, URL is wrong

3. Check Lambda logs:
   Lambda → Monitor → Logs
   Look for CORS errors

4. If still fails:
   - Contact AWS support
   - Or try with AWS_IAM auth instead of NONE
```

## Error: "Dashboard blank or not loading"

**Cause:** Multiple possibilities

**Solution (systematic):**
```
1. Check dev server running:
   npm run dev
   Should see "Local: http://localhost:5173"

2. Check no TypeScript errors:
   Terminal should not show red errors

3. Check browser console (F12):
   See any red errors?
   
4. If errors:
   - Close dev server (Ctrl+C)
   - Run: npm install
   - Run: npm run dev
   - Refresh browser

5. If still blank:
   - Check .env.local exists
   - Try removing .env.local temporarily
   - Restart npm run dev
   - Refresh (should show dummy data)
   - If works, then issue is Lambda URL
```

---

# VERIFICATION CHECKLIST

After all 6 parts, verify:

```
✓ Lambda function created
  → AWS Lambda Console shows "monitoring-metrics"

✓ Permissions added
  → IAM Role has CloudWatch policy attached

✓ Code deployed
  → Lambda code editor shows your code
  → No syntax errors

✓ Function URL created
  → Configuration → Function URL shows endpoint
  → Can copy the URL

✓ Lambda tested
  → Test event returns 200 status
  → Response includes metrics data

✓ .env.local created
  → Project root/.env.local exists
  → Contains VITE_LAMBDA_ENDPOINT

✓ Dashboard connected
  → http://localhost:5173 loads
  → Metrics show real AWS data
  → Charts update with real values
  → No errors in browser console (F12)
```

---

# NEXT STEPS

**Your monitoring dashboard is now live with real AWS data!**

## For Production:

1. **Add Authentication**
   - Change Function URL auth to AWS_IAM
   - Add token to .env.local

2. **Add More Metrics**
   - Database queries
   - Cache hits/misses
   - Custom application metrics

3. **Set Up Alerts**
   - CloudWatch Alarms
   - SNS notifications
   - Slack integration

4. **Monitor Multiple Services**
   - Add StockNear cluster
   - Add other environments
   - Aggregate across regions

---

# Quick Reference

```
Your Lambda URL: 
  https://[from-Part-4].lambda-url.ap-south-1.on.aws

Your .env.local:
  VITE_LAMBDA_ENDPOINT=https://[your-url].lambda-url.ap-south-1.on.aws

Your resource names:
  ALB_NAME: [from-EC2-console]
  ECS_CLUSTER: [from-ECS-console]
  ECS_SERVICE: [from-ECS-console]

Restart after any change:
  npm run dev

Dashboard URL:
  http://localhost:5173
```

You're done! 🎉 Your AWS Lambda is live and feeding real metrics to your dashboard!
