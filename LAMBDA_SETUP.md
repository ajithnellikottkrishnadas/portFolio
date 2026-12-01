# AWS Lambda Setup Guide for Monitoring Metrics

## Overview
This guide explains how to set up Lambda functions to fetch CloudWatch metrics and billing data for your monitoring dashboard.

## Architecture
```
Frontend (React) 
  ↓ HTTPS
API Gateway + Lambda URL
  ↓
Lambda Function (metrics-handler.ts)
  ↓
AWS Services:
  - CloudWatch (Metrics)
  - Cost Explorer (Billing)
```

## Step 1: Create IAM Role for Lambda

### Via AWS Console:
1. Go to **IAM** → **Roles** → **Create role**
2. Select **AWS service** → **Lambda** → **Next**
3. Add permissions:
   - `CloudWatchReadOnlyAccess`
   - `AWSCostExplorerFullAccess`
4. Click **Create role**
5. Name it: `monitoring-lambda-role`

### Via AWS CLI:
```bash
# Create trust policy
cat > trust-policy.json << 'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

# Create role
aws iam create-role \
  --role-name monitoring-lambda-role \
  --assume-role-policy-document file://trust-policy.json

# Attach policies
aws iam attach-role-policy \
  --role-name monitoring-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchReadOnlyAccess

aws iam attach-role-policy \
  --role-name monitoring-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/AWSCostExplorerReadOnlyAccess
```

## Step 2: Create Lambda Function

### Option A: Using AWS Console
1. Go to **Lambda** → **Create function**
2. Function name: `monitoring-metrics`
3. Runtime: **Node.js 18.x**
4. Architecture: **x86_64**
5. Execution role: Select `monitoring-lambda-role` (created above)
6. Click **Create function**

### Option B: Using AWS CLI
```bash
# Get role ARN
ROLE_ARN=$(aws iam get-role --role-name monitoring-lambda-role --query 'Role.Arn' --output text)

# Create function
aws lambda create-function \
  --function-name monitoring-metrics \
  --runtime nodejs18.x \
  --role $ROLE_ARN \
  --handler index.metricsHandler \
  --zip-file fileb://dist/function.zip \
  --timeout 30 \
  --memory-size 512 \
  --environment Variables="{AWS_REGION=ap-south-1,CORS_ORIGIN=https://www.ajithnellikott.in}"
```

## Step 3: Build and Deploy Lambda Code

### Local Setup:
```bash
cd lambda

# Install dependencies
npm install

# Build TypeScript
npm run build

# Bundle for Lambda (creates dist/function.zip)
npm run bundle

# Deploy
npm run deploy
# Or manually:
aws lambda update-function-code \
  --function-name monitoring-metrics \
  --zip-file fileb://dist/function.zip
```

## Step 4: Create Lambda Function URL (For Direct HTTPS Access)

### Via AWS Console:
1. Go to **Lambda** → **monitoring-metrics**
2. Click **Configuration** → **Function URL**
3. Click **Create function URL**
4. Auth type: **NONE** (or use API key)
5. CORS: Enable
6. Copy the URL (looks like: `https://abc123def456.lambda-url.ap-south-1.on.aws/`)

### Via AWS CLI:
```bash
aws lambda create-function-url-config \
  --function-name monitoring-metrics \
  --auth-type NONE \
  --cors AllowOrigins='["https://www.ajithnellikott.in"]',AllowMethods='["POST","GET"]',AllowHeaders='["Content-Type","Authorization"]'
```

## Step 5: Setup API Gateway (Alternative to Function URL)

If you prefer API Gateway for more control:

```bash
# Create API
API_ID=$(aws apigatewayv2 create-api \
  --name monitoring-api \
  --protocol-type HTTP \
  --query 'ApiId' \
  --output text)

# Create integration
INTEGRATION_ID=$(aws apigatewayv2 create-integration \
  --api-id $API_ID \
  --integration-type AWS_PROXY \
  --integration-method POST \
  --payload-format-version 2.0 \
  --target-arn arn:aws:lambda:ap-south-1:ACCOUNT_ID:function:monitoring-metrics \
  --query 'IntegrationId' \
  --output text)

# Create routes
aws apigatewayv2 create-route \
  --api-id $API_ID \
  --route-key 'POST /metrics' \
  --target integrations/$INTEGRATION_ID

aws apigatewayv2 create-route \
  --api-id $API_ID \
  --route-key 'GET /billing' \
  --target integrations/$INTEGRATION_ID

# Deploy
STAGE_ID=$(aws apigatewayv2 create-stage \
  --api-id $API_ID \
  --stage-name prod \
  --auto-deploy \
  --query 'StageName' \
  --output text)
```

## Step 6: Update Frontend Environment Variables

Add to your `.env.local` or `.env.production`:

```env
# If using Lambda Function URL:
REACT_APP_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws

# If using API Gateway:
REACT_APP_LAMBDA_ENDPOINT=https://abc123.execute-api.ap-south-1.amazonaws.com/prod

# Optional: Auth token (if you've set up authentication)
REACT_APP_LAMBDA_AUTH_TOKEN=your-token-here
```

## Step 7: Configure CloudWatch Metrics for Your Services

Replace the ALB and ECS resource names in `lambda/metrics-handler.ts`:

### For Portfolio:
```typescript
// Find ALB name in AWS Console → Load Balancers
const albDimensions = [{ Name: 'LoadBalancer', Value: 'app/YOUR-ALB-NAME/abc123' }];

// Find Cluster & Service names in AWS Console → ECS
const ecsDimensions = [
  { Name: 'ServiceName', Value: 'YOUR-SERVICE-NAME' },
  { Name: 'ClusterName', Value: 'YOUR-CLUSTER-NAME' },
];
```

Get these values:
```bash
# List ALBs
aws elbv2 describe-load-balancers --query 'LoadBalancers[*].LoadBalancerArn' --output text

# List ECS Clusters
aws ecs list-clusters --query 'clusterArns' --output text

# List ECS Services
aws ecs list-services --cluster YOUR-CLUSTER-NAME --query 'serviceArns' --output text

# Describe service to get more details
aws ecs describe-services \
  --cluster YOUR-CLUSTER-NAME \
  --services YOUR-SERVICE-NAME \
  --query 'services[0]'
```

## Step 8: Test the Lambda Function

### Test via AWS Console:
1. Go to **Lambda** → **monitoring-metrics** → **Test**
2. Create test event:
```json
{
  "body": "{\"startTime\":\"2024-11-30T00:00:00Z\",\"endTime\":\"2024-12-01T00:00:00Z\",\"period\":3600,\"services\":[\"portfolio\",\"stockNear\"]}"
}
```
3. Click **Test**

### Test via cURL:
```bash
LAMBDA_URL="https://abc123def456.lambda-url.ap-south-1.on.aws"

curl -X POST $LAMBDA_URL/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "startTime": "2024-11-30T00:00:00Z",
    "endTime": "2024-12-01T00:00:00Z",
    "period": 3600,
    "services": ["portfolio", "stockNear"]
  }'
```

## Step 9: Enable CORS in Lambda

Already included in the response headers:
```typescript
headers: {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}
```

## Step 10: Monitor Lambda Performance

```bash
# View logs
aws logs tail /aws/lambda/monitoring-metrics --follow

# Check metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=monitoring-metrics \
  --start-time 2024-11-30T00:00:00Z \
  --end-time 2024-12-01T00:00:00Z \
  --period 3600 \
  --statistics Average,Maximum
```

## Troubleshooting

### "Permission Denied" on CloudWatch:
- Verify IAM role has `CloudWatchReadOnlyAccess`
- Check role trust policy allows Lambda service

### "Cost Explorer not found":
- Cost Explorer must be enabled in AWS Account
- Region must be `us-east-1` for Cost Explorer API

### "No metrics data returned":
- Verify ALB/ECS resource names are correct
- Ensure CloudWatch metrics are being published (check CloudWatch console)
- Increase time range (some metrics take 5-10 mins to appear)

### Lambda timeout:
- Increase timeout in Lambda configuration to 60+ seconds
- Increase memory to 1GB (affects CPU allocation)
- Use provisioned concurrency for predictable performance

## Pricing Estimation

- **Lambda**: ~$0.20/million requests
- **CloudWatch API calls**: ~$0.01 per 1,000 calls
- **Cost Explorer**: Free tier (first 1,000 requests)
- **Data transfer**: Minimal if same region

For typical usage (10 fetches/hour): ~$0.50/month

## Security Recommendations

1. **Use API Gateway with API Keys** instead of open Lambda URL
2. **Add VPC endpoint** for CloudWatch if needed
3. **Enable CloudTrail** to audit metrics access
4. **Use temporary credentials** via STS AssumeRole if cross-account
5. **Restrict CORS** to your domain only

## Next Steps

1. Add authentication (API Gateway API key or JWT)
2. Add caching layer (Lambda @ Edge or CloudFront)
3. Add more metric types (DynamoDB, RDS, etc.)
4. Set up alarms for metric thresholds
5. Add database to store historical metrics
