# AWS Integration Setup Checklist

## Overview
This document lists everything needed to connect your React app to AWS CloudWatch metrics via Lambda.

---

## ✅ STEP 1: AWS Account Prerequisites

- [ ] AWS Account with appropriate permissions
- [ ] AWS CLI installed and configured: `aws configure`
- [ ] Region set to: `ap-south-1` (Mumbai) for all resources
- [ ] Cost Explorer enabled in AWS Console

**Check your credentials:**
```bash
aws sts get-caller-identity
```

---

## ✅ STEP 2: Create IAM Role

Name: `monitoring-lambda-role`

**Required Permissions:**
- [ ] `CloudWatchReadOnlyAccess`
- [ ] `AWSCostExplorerReadOnlyAccess`

**Create via CLI:**
```bash
# Save this as trust-policy.json
cat > trust-policy.json << 'EOF'
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "lambda.amazonaws.com"},
    "Action": "sts:AssumeRole"
  }]
}
EOF

# Create role
aws iam create-role \
  --role-name monitoring-lambda-role \
  --assume-role-policy-document file://trust-policy.json

# Add permissions
aws iam attach-role-policy \
  --role-name monitoring-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchReadOnlyAccess

aws iam attach-role-policy \
  --role-name monitoring-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/AWSCostExplorerReadOnlyAccess

# Wait 10 seconds for role to propagate
sleep 10

# Get the ARN
aws iam get-role --role-name monitoring-lambda-role --query 'Role.Arn' --output text
```

---

## ✅ STEP 3: Create Lambda Function

Name: `monitoring-metrics`
Runtime: `Node.js 18.x`
Memory: `512 MB`
Timeout: `60 seconds`

**What you have ready:**
- [ ] TypeScript code at `lambda/metrics-handler.ts`
- [ ] Package.json at `lambda/package.json`

**Build the function:**
```bash
cd lambda
npm install
npm run bundle

# This creates: dist/function.zip
```

**Deploy to AWS:**
```bash
# Get your AWS Account ID
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ROLE_ARN="arn:aws:iam::$ACCOUNT_ID:role/monitoring-lambda-role"

# Create the function
aws lambda create-function \
  --function-name monitoring-metrics \
  --runtime nodejs18.x \
  --role $ROLE_ARN \
  --handler index.metricsHandler \
  --zip-file fileb://dist/function.zip \
  --timeout 60 \
  --memory-size 512 \
  --environment Variables="{AWS_REGION=ap-south-1,CORS_ORIGIN=https://www.ajithnellikott.in}" \
  --region ap-south-1

# Save the ARN
LAMBDA_ARN=$(aws lambda get-function --function-name monitoring-metrics --query 'Configuration.FunctionArn' --output text)
echo "Lambda ARN: $LAMBDA_ARN"
```

---

## ✅ STEP 4: Create Lambda Function URL

This creates an HTTPS endpoint you can call directly from your React app.

```bash
# Create function URL
aws lambda create-function-url-config \
  --function-name monitoring-metrics \
  --auth-type NONE \
  --cors AllowOrigins='["https://www.ajithnellikott.in"]',AllowMethods='["POST","GET","OPTIONS"]',AllowHeaders='["Content-Type","Authorization"]' \
  --region ap-south-1

# Get the URL
LAMBDA_URL=$(aws lambda get-function-url-config \
  --function-name monitoring-metrics \
  --query 'FunctionUrl' \
  --output text \
  --region ap-south-1)

echo "Lambda URL: $LAMBDA_URL"
# Output: https://abc123def456.lambda-url.ap-south-1.on.aws/
```

---

## ✅ STEP 5: Identify Your AWS Resources

You need to find the actual names of your infrastructure. Update `lambda/metrics-handler.ts` with these values.

### For Portfolio:

**Find ALB (Load Balancer):**
```bash
aws elbv2 describe-load-balancers \
  --query 'LoadBalancers[?contains(LoadBalancerName, `portfolio`)].LoadBalancerArn' \
  --output text \
  --region ap-south-1

# Output: arn:aws:elasticloadbalancing:ap-south-1:ACCOUNT:loadbalancer/app/portfolio-alb/abc123xyz789
# Extract: app/portfolio-alb/abc123xyz789
```

**Find ECS Cluster & Service:**
```bash
# List clusters
aws ecs list-clusters --region ap-south-1 --query 'clusterArns'

# List services in cluster
aws ecs list-services --cluster ANP-IN-ECS01 --region ap-south-1 --query 'serviceArns'

# Get service details
aws ecs describe-services \
  --cluster ANP-IN-ECS01 \
  --services ANP-IN-SVC01 \
  --region ap-south-1 \
  --query 'services[0].{Name:serviceName,Status:status,DesiredCount:desiredCount,RunningCount:runningCount}'
```

**Update in lambda/metrics-handler.ts:**
```typescript
// Portfolio ALB
const albDimensions = [{ Name: 'LoadBalancer', Value: 'app/YOUR-ALB-NAME/abc123' }];

// Portfolio ECS
const ecsDimensions = [
  { Name: 'ServiceName', Value: 'YOUR-SERVICE-NAME' },
  { Name: 'ClusterName', Value: 'YOUR-CLUSTER-NAME' },
];
```

### For StockNear:

Do the same for your StockNear resources.

---

## ✅ STEP 6: Update Frontend Environment Variables

Add to your project:

**`.env.local` (development):**
```
REACT_APP_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws
REACT_APP_LAMBDA_AUTH_TOKEN=
```

**`.env.production` (production):**
```
REACT_APP_LAMBDA_ENDPOINT=https://abc123def456.lambda-url.ap-south-1.on.aws
REACT_APP_LAMBDA_AUTH_TOKEN=
```

Replace the URL with your actual Lambda Function URL from Step 4.

---

## ✅ STEP 7: Test Lambda Function

**Via AWS Console:**
1. Go to Lambda → monitoring-metrics → Test
2. Create test event with:
```json
{
  "body": "{\"startTime\":\"2024-11-30T00:00:00Z\",\"endTime\":\"2024-12-01T00:00:00Z\",\"period\":3600,\"services\":[\"portfolio\"]}"
}
```
3. Click "Test"
4. Expected response: `{"success":true,"metrics":[...]}`

**Via cURL:**
```bash
LAMBDA_URL="https://abc123def456.lambda-url.ap-south-1.on.aws"

curl -X POST $LAMBDA_URL \
  -H "Content-Type: application/json" \
  -d '{
    "startTime": "2024-11-30T00:00:00Z",
    "endTime": "2024-12-01T00:00:00Z",
    "period": 3600,
    "services": ["portfolio"]
  }' | jq
```

Expected output:
```json
{
  "success": true,
  "metrics": [
    {
      "metricName": "RequestCount",
      "metricType": "RequestCount",
      "unit": "Count",
      "dataPoints": [...],
      "stats": {...}
    }
  ],
  "timestamp": "2024-12-01T12:00:00.000Z"
}
```

---

## ✅ STEP 8: Test Frontend Connection

In your React component:

```typescript
import { useMonitoring } from '../hooks/useMonitoring';

export default function TestComponent() {
  const { portfolio, stockNear, awsAccount, loading, error } = useMonitoring();

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {portfolio && <div>Portfolio data loaded!</div>}
      {awsAccount && <div>AWS Account data loaded!</div>}
    </div>
  );
}
```

---

## ✅ STEP 9: Enable CloudWatch Metrics for Your Services

Ensure your services are publishing metrics to CloudWatch:

**Check if metrics exist:**
```bash
# For ALB
aws cloudwatch list-metrics \
  --namespace AWS/ApplicationELB \
  --metric-name RequestCount \
  --region ap-south-1

# For ECS
aws cloudwatch list-metrics \
  --namespace AWS/ECS \
  --metric-name CPUUtilization \
  --region ap-south-1

# For Cost
aws cloudwatch list-metrics \
  --namespace AWS/Billing \
  --metric-name EstimatedCharges \
  --region us-east-1  # Note: us-east-1 for billing
```

If no metrics found:
1. Ensure services are running
2. Wait 10-15 minutes for metrics to appear
3. Check CloudWatch console → Metrics → Browse

---

## ✅ STEP 10: Setup API Endpoint in Frontend

The frontend expects the Lambda URL at:
```
/api/monitoring/metrics  (POST)
/api/monitoring/billing  (GET)
```

**Option A: Proxy in package.json (development)**
```json
{
  "proxy": "https://abc123def456.lambda-url.ap-south-1.on.aws",
  "dependencies": {...}
}
```

**Option B: Reverse proxy with nginx (production)**
```nginx
location /api/monitoring {
  proxy_pass https://abc123def456.lambda-url.ap-south-1.on.aws;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
}
```

**Option C: Update monitoringApi.ts directly**
```typescript
const LAMBDA_ENDPOINT = 'https://abc123def456.lambda-url.ap-south-1.on.aws';

// Already done in src/components/monitoring/services/monitoringApi.ts
```

---

## ✅ STEP 11: Monitor & Debug

**View Lambda Logs:**
```bash
# Real-time logs
aws logs tail /aws/lambda/monitoring-metrics --follow

# Last 50 lines
aws logs tail /aws/lambda/monitoring-metrics --max-items 50

# Search for errors
aws logs filter-log-events \
  --log-group-name /aws/lambda/monitoring-metrics \
  --filter-pattern "ERROR"
```

**Check Lambda Metrics:**
```bash
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=monitoring-metrics \
  --start-time 2024-11-30T00:00:00Z \
  --end-time 2024-12-01T00:00:00Z \
  --period 3600 \
  --statistics Average,Maximum \
  --region ap-south-1
```

**Check Invocation Count:**
```bash
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=monitoring-metrics \
  --start-time 2024-11-30T00:00:00Z \
  --end-time 2024-12-01T00:00:00Z \
  --period 3600 \
  --statistics Sum \
  --region ap-south-1
```

---

## ✅ STEP 12: Production Deployment

**Before going live:**
- [ ] Lambda function tested and working
- [ ] IAM role has minimal required permissions
- [ ] CORS configured for your domain only
- [ ] Environment variables set correctly
- [ ] CloudWatch log retention set (e.g., 30 days)
- [ ] Cost Explorer billing API enabled
- [ ] Error alerting configured

**Update CORS for production:**
```bash
aws lambda update-function-url-config \
  --function-name monitoring-metrics \
  --cors AllowOrigins='["https://www.ajithnellikott.in"]',AllowMethods='["POST","GET","OPTIONS"]',AllowHeaders='["Content-Type","Authorization"]' \
  --region ap-south-1
```

**Set log retention:**
```bash
aws logs put-retention-policy \
  --log-group-name /aws/lambda/monitoring-metrics \
  --retention-in-days 30 \
  --region ap-south-1
```

---

## ✅ STEP 13: Security (Optional but Recommended)

**Add authentication with API Gateway:**
```bash
# This adds an API key requirement
# See LAMBDA_SETUP.md for full API Gateway setup
```

**Restrict Lambda execution:**
```bash
aws lambda add-permission \
  --function-name monitoring-metrics \
  --statement-id AllowAPIGateway \
  --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "No metrics data" | Check ALB/ECS names are correct. Wait 15 mins for metrics. |
| "Permission denied" | Verify IAM role has CloudWatch permissions. |
| "Cost Explorer not found" | Enable Cost Explorer in AWS Console. Use us-east-1 region. |
| "Lambda timeout" | Increase timeout to 60s. Increase memory to 1GB. |
| "CORS error" | Verify CORS is configured in Lambda URL. Check domain matches. |
| "Cannot fetch from frontend" | Check environment variable is set. Verify Lambda URL is accessible. |

---

## Cost Estimation

| Service | Cost |
|---------|------|
| Lambda (1M requests) | $0.20 |
| CloudWatch API calls | $0.01 per 1,000 |
| Cost Explorer | Free (first 1,000) |
| Data transfer | Minimal |
| **Total/month** | ~$0.50 |

---

## Next Steps

1. ✅ Complete all steps above
2. Test the integration with your actual AWS resources
3. Deploy Lambda function
4. Update React frontend with Lambda URL
5. Monitor CloudWatch logs for errors
6. Set up alarms for critical metrics
7. Add authentication layer if needed

---

## Support Resources

- AWS Lambda: https://docs.aws.amazon.com/lambda/
- CloudWatch: https://docs.aws.amazon.com/cloudwatch/
- Cost Explorer: https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/ce-what-is.html
- ECS: https://docs.aws.amazon.com/ecs/
- Application Load Balancer: https://docs.aws.amazon.com/elasticloadbalancing/

---

## Completed Checklist

Print this section when everything is working:

```
✅ IAM Role created: monitoring-lambda-role
✅ Lambda function deployed: monitoring-metrics
✅ Lambda Function URL: https://[YOUR-URL]
✅ Environment variables configured
✅ AWS resources identified (ALB, ECS, Cluster, Service)
✅ Frontend environment variables set
✅ Lambda tested and working
✅ Frontend component receives data
✅ Metrics displaying in React app
✅ Production deployment ready
```
