# Lambda Implementation Guide

## Quick Start: Building Your Backend Lambda Functions

This guide provides step-by-step instructions to implement the Lambda functions for your monitoring backend.

---

## Prerequisites

- AWS Account with ap-south-1 region access
- Node.js 18+ installed locally
- AWS CLI configured with appropriate credentials
- GitHub repository connected for CI/CD

---

## Lambda Function 1: Metrics Handler

**Purpose:** Fetch and cache AWS CloudWatch metrics

### Project Structure

```
lambda/metrics-handler/
├── index.js          # Main handler
├── package.json      # Dependencies
├── utils/
│   ├── cloudwatch.js # CloudWatch client
│   └── dynamodb.js   # DynamoDB client
└── tests/
    └── handler.test.js
```

### Implementation

#### `package.json`

```json
{
  "name": "metrics-handler",
  "version": "1.0.0",
  "runtime": "nodejs18.x",
  "dependencies": {
    "@aws-sdk/client-cloudwatch": "^3.400.0",
    "@aws-sdk/client-dynamodb": "^3.400.0",
    "@aws-sdk/util-dynamodb": "^3.400.0"
  },
  "devDependencies": {
    "jest": "^29.0.0"
  },
  "scripts": {
    "test": "jest",
    "build": "zip -r function.zip . -x 'tests/*' '.git/*' 'node_modules/aws-sdk/*'"
  }
}
```

#### `utils/cloudwatch.js`

```javascript
import { CloudWatchClient, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';

const cloudwatch = new CloudWatchClient({ region: 'ap-south-1' });

export async function getMetrics(params) {
  try {
    const command = new GetMetricStatisticsCommand(params);
    const response = await cloudwatch.send(command);
    return response;
  } catch (error) {
    console.error('CloudWatch error:', error);
    throw error;
  }
}

export async function getPortfolioMetrics(timeRange = 300) {
  // Fetch metrics for Portfolio service
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - timeRange * 1000);

  const metricsToFetch = [
    { MetricName: 'RequestCount', Statistic: 'Sum' },
    { MetricName: 'TargetResponseTime', Statistic: 'Average' },
    { MetricName: 'CPUUtilization', Statistic: 'Average' },
    { MetricName: 'MemoryUtilization', Statistic: 'Average' },
    { MetricName: 'HTTPCode_Target_5XX_Count', Statistic: 'Sum' },
    { MetricName: 'HealthyHostCount', Statistic: 'Average' },
  ];

  const results = {};

  for (const metric of metricsToFetch) {
    try {
      const response = await getMetrics({
        Namespace: 'AWS/ApplicationELB',
        MetricName: metric.MetricName,
        Statistic: metric.Statistic,
        StartTime: startTime,
        EndTime: endTime,
        Period: 60,
        Dimensions: [
          {
            Name: 'LoadBalancer',
            Value: 'app/portfolio-alb/0123456789abcdef' // Replace with your ALB name
          },
          {
            Name: 'TargetGroup',
            Value: 'targetgroup/portfolio-tg/0123456789abcdef' // Replace with your TG name
          }
        ]
      });

      results[metric.MetricName] = response.Datapoints;
    } catch (error) {
      console.error(`Error fetching ${metric.MetricName}:`, error);
      results[metric.MetricName] = [];
    }
  }

  return results;
}

export async function getStockNearMetrics(timeRange = 300) {
  // Similar to Portfolio but for StockNear service
  // Update Dimensions with StockNear ALB and Target Group names
  return getPortfolioMetrics(timeRange);
}
```

#### `utils/dynamodb.js`

```javascript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';

const dynamodb = new DynamoDBClient({ region: 'ap-south-1' });
const docClient = DynamoDBDocumentClient.from(dynamodb);

const CACHE_TTL = 300; // 5 minutes in seconds
const TABLE_NAME = process.env.DYNAMODB_TABLE || 'monitoring-metrics-cache';

export async function getCachedMetrics(cacheKey) {
  try {
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: { pk: cacheKey }
    });

    const response = await docClient.send(command);
    
    if (!response.Item) {
      return null;
    }

    // Check if cache is expired
    if (response.Item.expiresAt < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return response.Item.data;
  } catch (error) {
    console.error('DynamoDB GET error:', error);
    return null; // Return null to allow fallback to live data
  }
}

export async function cacheMetrics(cacheKey, data) {
  try {
    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        pk: cacheKey,
        data: data,
        expiresAt: Math.floor(Date.now() / 1000) + CACHE_TTL,
        createdAt: new Date().toISOString()
      }
    });

    await docClient.send(command);
  } catch (error) {
    console.error('DynamoDB PUT error:', error);
    // Don't throw - caching failure shouldn't break the response
  }
}
```

#### `index.js`

```javascript
import { getPortfolioMetrics, getStockNearMetrics } from './utils/cloudwatch.js';
import { getCachedMetrics, cacheMetrics } from './utils/dynamodb.js';

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    // Extract query parameters
    const service = event.queryStringParameters?.service || 'portfolio';
    const timeRange = parseInt(event.queryStringParameters?.timeRange || '300');
    const bypassCache = event.queryStringParameters?.bypassCache === 'true';

    // Generate cache key
    const cacheKey = `metrics:${service}:${timeRange}`;

    // Try to get from cache first
    if (!bypassCache) {
      const cachedData = await getCachedMetrics(cacheKey);
      if (cachedData) {
        console.log('Returning cached data');
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-Cache': 'HIT',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            source: 'cache',
            data: cachedData,
            timestamp: new Date().toISOString()
          })
        };
      }
    }

    // Fetch fresh metrics
    console.log(`Fetching fresh metrics for ${service}`);
    let metrics;

    if (service === 'stocknear') {
      metrics = await getStockNearMetrics(timeRange);
    } else {
      metrics = await getPortfolioMetrics(timeRange);
    }

    // Cache the results
    await cacheMetrics(cacheKey, metrics);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Cache': 'MISS',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        source: 'live',
        data: metrics,
        timestamp: new Date().toISOString()
      })
    };
  } catch (error) {
    console.error('Handler error:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Failed to fetch metrics',
        message: error.message
      })
    };
  }
};
```

### Deployment

```bash
# Install dependencies
npm install

# Build the package
npm run build

# Create Lambda function
aws lambda create-function \
  --function-name metrics-handler \
  --runtime nodejs18.x \
  --role arn:aws:iam::YOUR-ACCOUNT-ID:role/lambda-execution-role \
  --handler index.handler \
  --zip-file fileb://function.zip \
  --environment "Variables={DYNAMODB_TABLE=monitoring-metrics-cache}" \
  --timeout 30 \
  --memory-size 256 \
  --region ap-south-1

# Or update existing function
aws lambda update-function-code \
  --function-name metrics-handler \
  --zip-file fileb://function.zip \
  --region ap-south-1
```

---

## Lambda Function 2: Data Processor

**Purpose:** Process and aggregate metrics data, store in RDS

### Project Structure

```
lambda/data-processor/
├── index.js          # Main handler
├── package.json      # Dependencies
├── utils/
│   ├── rds.js        # RDS client
│   └── transform.js  # Data transformation
└── tests/
    └── handler.test.js
```

#### `index.js`

```javascript
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const connection = await pool.getConnection();

  try {
    const service = event.detail?.service || 'portfolio';
    const metrics = event.detail?.metrics || {};
    const timestamp = new Date();

    // Store metrics in database
    const query = `
      INSERT INTO metrics_history (service, metric_name, metric_value, metric_unit, timestamp)
      VALUES (?, ?, ?, ?, ?)
    `;

    for (const [metricName, dataPoints] of Object.entries(metrics)) {
      if (Array.isArray(dataPoints) && dataPoints.length > 0) {
        for (const point of dataPoints) {
          await connection.execute(query, [
            service,
            metricName,
            point.Average || point.Sum || 0,
            'units',
            timestamp
          ]);
        }
      }
    }

    // Calculate and store aggregated metrics
    const aggregateQuery = `
      INSERT INTO metrics_aggregated (service, avg_latency, error_rate, timestamp)
      SELECT ?, AVG(metric_value), COUNT(*), NOW()
      FROM metrics_history
      WHERE service = ? AND timestamp > DATE_SUB(NOW(), INTERVAL 1 HOUR)
    `;

    await connection.execute(aggregateQuery, [service, service]);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Metrics processed successfully',
        service: service,
        recordsProcessed: Object.keys(metrics).length
      })
    };
  } catch (error) {
    console.error('Error processing metrics:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to process metrics',
        message: error.message
      })
    };
  } finally {
    await connection.end();
  }
};
```

---

## API Gateway Setup

### Create REST API

```bash
# Create API
aws apigateway create-rest-api \
  --name "portfolio-monitoring-api" \
  --description "Backend API for monitoring dashboard" \
  --region ap-south-1

# Save the API ID
API_ID="YOUR_API_ID"

# Create /metrics resource
RESOURCES=$(aws apigateway get-resources --rest-api-id $API_ID --region ap-south-1)
ROOT_ID=$(echo $RESOURCES | jq -r '.items[0].id')

METRICS_RESOURCE=$(aws apigateway create-resource \
  --rest-api-id $API_ID \
  --parent-id $ROOT_ID \
  --path-part metrics \
  --region ap-south-1)
METRICS_ID=$(echo $METRICS_RESOURCE | jq -r '.id')

# Create GET method
aws apigateway put-method \
  --rest-api-id $API_ID \
  --resource-id $METRICS_ID \
  --http-method GET \
  --authorization-type NONE \
  --region ap-south-1

# Integrate with Lambda
aws apigateway put-integration \
  --rest-api-id $API_ID \
  --resource-id $METRICS_ID \
  --http-method GET \
  --type AWS_PROXY \
  --integration-http-method POST \
  --uri arn:aws:apigateway:ap-south-1:lambda:path/2015-03-31/functions/arn:aws:lambda:ap-south-1:YOUR-ACCOUNT-ID:function:metrics-handler/invocations \
  --region ap-south-1

# Deploy API
aws apigateway create-deployment \
  --rest-api-id $API_ID \
  --stage-name prod \
  --region ap-south-1
```

---

## DynamoDB Table Setup

```bash
# Create table
aws dynamodb create-table \
  --table-name monitoring-metrics-cache \
  --attribute-definitions AttributeName=pk,AttributeType=S \
  --key-schema AttributeName=pk,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --ttl-specification Enabled=true,AttributeName=expiresAt \
  --region ap-south-1

# Wait for table to be created
aws dynamodb wait table-exists --table-name monitoring-metrics-cache --region ap-south-1
```

---

## RDS Database Setup

```bash
# Create Aurora database
aws rds create-db-cluster \
  --db-cluster-identifier portfolio-monitoring \
  --engine aurora-mysql \
  --master-username admin \
  --master-user-password YOUR_SECURE_PASSWORD \
  --database-name monitoring_db \
  --db-subnet-group-name default \
  --region ap-south-1

# Create database schema
# Run this SQL after RDS is created:

CREATE TABLE metrics_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(50) NOT NULL,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DECIMAL(10, 2),
  metric_unit VARCHAR(20),
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_service (service),
  INDEX idx_timestamp (timestamp)
);

CREATE TABLE metrics_aggregated (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(50) NOT NULL,
  avg_latency DECIMAL(10, 2),
  error_rate DECIMAL(5, 2),
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_service_time (service, timestamp)
);
```

---

## IAM Roles & Policies

### Lambda Execution Role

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
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:Query"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:YOUR-ACCOUNT-ID:table/monitoring-metrics-cache"
    },
    {
      "Effect": "Allow",
      "Action": [
        "rds:DescribeDBInstances",
        "rds-db:connect"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:ap-south-1:YOUR-ACCOUNT-ID:log-group:/aws/lambda/*"
    }
  ]
}
```

---

## Frontend Integration

Update your React dashboard to call the new API:

```javascript
// Before: Calling CloudWatch directly
// const metrics = await cloudwatch.getMetricStatistics(...).promise();

// After: Calling Lambda API
export async function fetchMetrics(service, timeRange = 300) {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL}/metrics?service=${service}&timeRange=${timeRange}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.REACT_APP_API_KEY}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusCode}`);
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Failed to fetch metrics:', error);
    // Fall back to cached/sample data
    return getDefaultMetrics();
  }
}
```

---

## Testing Lambda Functions Locally

```bash
# Install SAM CLI
pip install aws-sam-cli

# Create SAM template (template.yaml)
sam build
sam local start-api

# Test locally
curl http://localhost:3000/metrics?service=portfolio
```

---

## Monitoring Lambda Performance

```bash
# View Lambda logs
aws logs tail /aws/lambda/metrics-handler --follow --region ap-south-1

# Get function metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=metrics-handler \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-01T23:59:59Z \
  --period 3600 \
  --statistics Average,Maximum \
  --region ap-south-1
```

---

## Troubleshooting

### Lambda timeout
- Increase timeout in function configuration (default 30s)
- Optimize code for faster execution
- Use provisioned concurrency for predictable latency

### High costs
- Adjust DynamoDB billing mode
- Optimize Lambda memory allocation
- Implement caching strategies

### Database connection errors
- Ensure Lambda is in same VPC as RDS
- Check security group rules
- Verify database credentials

---

## Next Steps

1. Deploy both Lambda functions
2. Create API Gateway endpoints
3. Test API responses
4. Update frontend to use API
5. Monitor performance with CloudWatch
6. Optimize based on metrics
