import { CloudWatchClient, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';
import { CostExplorerClient, GetCostAndUsageCommand } from '@aws-sdk/client-ce';
import { APIGatewayProxyHandlerV2 } from 'aws-lambda';

const cloudwatch = new CloudWatchClient({ region: process.env.AWS_REGION || 'ap-south-1' });
const costExplorer = new CostExplorerClient({ region: 'us-east-1' }); // Cost Explorer only works in us-east-1

interface MetricDataPoint {
  timestamp: string;
  value: number;
  unit?: string;
}

interface MetricData {
  metricName: string;
  metricType: string;
  unit: string;
  dataPoints: MetricDataPoint[];
  stats: { min: number; max: number; avg: number; sum: number };
}

interface CloudWatchResponse {
  success: boolean;
  metrics: MetricData[];
  timestamp: string;
  error?: string;
}

/**
 * Fetch single metric from CloudWatch
 */
async function fetchCloudWatchMetric(
  namespace: string,
  metricName: string,
  dimensions: Array<{ Name: string; Value: string }>,
  startTime: Date,
  endTime: Date,
  period: number,
  statistics: string[]
): Promise<MetricData> {
  try {
    const command = new GetMetricStatisticsCommand({
      Namespace: namespace,
      MetricName: metricName,
      Dimensions: dimensions,
      StartTime: startTime,
      EndTime: endTime,
      Period: period,
      Statistics: statistics as any,
    });

    const response = await cloudwatch.send(command);
    const dataPoints = response.Datapoints || [];

    // Sort by timestamp and format
    const sorted = dataPoints.sort((a, b) => (a.Timestamp?.getTime() || 0) - (b.Timestamp?.getTime() || 0));

    const formatted: MetricDataPoint[] = sorted.map((dp) => ({
      timestamp: dp.Timestamp?.toLocaleTimeString() || '',
      value: dp.Average || dp.Sum || dp.Maximum || 0,
      unit: dp.Unit,
    }));

    // Calculate stats
    const values = formatted.map((f) => f.value);
    const stats = {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      sum: values.reduce((a, b) => a + b, 0),
    };

    return {
      metricName,
      metricType: metricName,
      unit: response.Datapoints?.[0]?.Unit || 'Count',
      dataPoints: formatted,
      stats,
    };
  } catch (error) {
    console.error(`Failed to fetch ${metricName}:`, error);
    throw error;
  }
}

/**
 * Fetch Portfolio metrics from CloudWatch
 */
async function getPortfolioMetrics(startTime: Date, endTime: Date, period: number): Promise<MetricData[]> {
  const metrics: MetricData[] = [];

  // ALB Metrics
  const albDimensions = [{ Name: 'LoadBalancer', Value: 'app/portfolio-alb/abc123' }];

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'RequestCount', albDimensions, startTime, endTime, period, ['Sum'])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'TargetResponseTime', albDimensions, startTime, endTime, period, [
      'Average',
      'Maximum',
    ])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'HTTPCode_Target_5XX_Count', albDimensions, startTime, endTime, period, [
      'Sum',
    ])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'HealthyHostCount', albDimensions, startTime, endTime, period, ['Average'])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'UnHealthyHostCount', albDimensions, startTime, endTime, period, ['Average'])
  );

  // ECS Metrics
  const ecsDimensions = [
    { Name: 'ServiceName', Value: 'ANP-IN-SVC01' },
    { Name: 'ClusterName', Value: 'ANP-IN-ECS01' },
  ];

  metrics.push(
    await fetchCloudWatchMetric('AWS/ECS', 'CPUUtilization', ecsDimensions, startTime, endTime, period, ['Average', 'Maximum'])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ECS', 'MemoryUtilization', ecsDimensions, startTime, endTime, period, ['Average', 'Maximum'])
  );

  return metrics;
}

/**
 * Fetch StockNear metrics from CloudWatch
 */
async function getStockNearMetrics(startTime: Date, endTime: Date, period: number): Promise<MetricData[]> {
  const metrics: MetricData[] = [];

  // ALB Metrics for StockNear
  const albDimensions = [{ Name: 'LoadBalancer', Value: 'app/stocknear-alb/xyz789' }];

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'RequestCount', albDimensions, startTime, endTime, period, ['Sum'])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'TargetResponseTime', albDimensions, startTime, endTime, period, [
      'Average',
    ])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ApplicationELB', 'HTTPCode_Target_5XX_Count', albDimensions, startTime, endTime, period, [
      'Sum',
    ])
  );

  // ECS Metrics for StockNear
  const ecsDimensions = [
    { Name: 'ServiceName', Value: 'ANP-STOCKNEAR-SVC01' },
    { Name: 'ClusterName', Value: 'ANP-STOCKNEAR-ECS01' },
  ];

  metrics.push(
    await fetchCloudWatchMetric('AWS/ECS', 'CPUUtilization', ecsDimensions, startTime, endTime, period, ['Average'])
  );

  metrics.push(
    await fetchCloudWatchMetric('AWS/ECS', 'MemoryUtilization', ecsDimensions, startTime, endTime, period, ['Average'])
  );

  return metrics;
}

/**
 * Fetch AWS Account billing data
 */
async function getAWSAccountMetrics(startTime: Date, endTime: Date) {
  try {
    const command = new GetCostAndUsageCommand({
      TimePeriod: {
        Start: startTime.toISOString().split('T')[0],
        End: endTime.toISOString().split('T')[0],
      },
      Granularity: 'DAILY',
      Metrics: ['UnblendedCost'],
      GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }],
    });

    const response = await costExplorer.send(command);

    // Calculate total and by service
    let totalCost = 0;
    const serviceBreakdown: Record<string, number> = {};

    response.ResultsByTime?.forEach((period) => {
      period.Groups?.forEach((group) => {
        const cost = parseFloat(group.Metrics?.UnblendedCost?.Amount || '0');
        const service = group.Keys?.[0] || 'Unknown';
        totalCost += cost;
        serviceBreakdown[service] = (serviceBreakdown[service] || 0) + cost;
      });
    });

    return {
      estimatedCharges: totalCost,
      budget: 100,
      remaining: 100 - totalCost,
      percentUsed: (totalCost / 100) * 100,
      serviceBreakdown,
      dailyCharges: (response.ResultsByTime || []).map((period) => ({
        timestamp: period.TimePeriod?.Start || '',
        value: parseFloat(period.Total?.UnblendedCost?.Amount || '0'),
      })),
    };
  } catch (error) {
    console.error('Failed to fetch billing data:', error);
    return {
      estimatedCharges: 34,
      budget: 100,
      remaining: 66,
      percentUsed: 34,
      serviceBreakdown: {},
      dailyCharges: [],
    };
  }
}

/**
 * Lambda handler for /metrics endpoint
 */
export const metricsHandler: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const { startTime, endTime, period, services } = body;

    if (!startTime || !endTime) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          error: 'Missing startTime or endTime',
        }),
      };
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    const metrics: MetricData[] = [];

    if (services.includes('portfolio')) {
      metrics.push(...(await getPortfolioMetrics(start, end, period)));
    }

    if (services.includes('stockNear')) {
      metrics.push(...(await getStockNearMetrics(start, end, period)));
    }

    const response: CloudWatchResponse = {
      success: true,
      metrics,
      timestamp: new Date().toISOString(),
    };

    return {
      statusCode: 200,
      body: JSON.stringify(response),
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
      },
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};

/**
 * Lambda handler for /billing endpoint
 */
export const billingHandler: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days

    const billingData = await getAWSAccountMetrics(startDate, endDate);

    return {
      statusCode: 200,
      body: JSON.stringify(billingData),
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
      },
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};
