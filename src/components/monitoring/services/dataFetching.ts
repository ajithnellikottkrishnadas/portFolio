/**
 * Data Fetching Service
 *
 * This file contains all dummy/mock data for the monitoring dashboard.
 * Later, when you deploy Lambda and add the endpoint URL, this will
 * automatically fetch real data from AWS CloudWatch.
 *
 * No code changes needed - just paste your Lambda URL in the dashboard!
 */

export interface MetricDataPoint {
  timestamp: string;
  value: number;
}

export interface MetricData {
  metricName: string;
  metricType: string;
  unit: string;
  dataPoints: MetricDataPoint[];
  stats: { min: number; max: number; avg: number; sum: number };
}

// ==================== PORTFOLIO DUMMY DATA ====================

export const PORTFOLIO_TRAFFIC: MetricData = {
  metricName: 'RequestCount',
  metricType: 'Requests',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 400 },
    { timestamp: '11:00', value: 650 },
    { timestamp: '12:00', value: 900 },
    { timestamp: '13:00', value: 1250 },
    { timestamp: '14:00', value: 1100 },
    { timestamp: '15:00', value: 1400 },
  ],
  stats: { min: 400, max: 1400, avg: 950, sum: 5700 },
};

export const PORTFOLIO_LATENCY: MetricData = {
  metricName: 'TargetResponseTime',
  metricType: 'Latency',
  unit: 'ms',
  dataPoints: [
    { timestamp: '10:00', value: 120 },
    { timestamp: '11:00', value: 145 },
    { timestamp: '12:00', value: 165 },
    { timestamp: '13:00', value: 190 },
    { timestamp: '14:00', value: 155 },
    { timestamp: '15:00', value: 140 },
  ],
  stats: { min: 120, max: 190, avg: 152.5, sum: 915 },
};

export const PORTFOLIO_CPU: MetricData = {
  metricName: 'CPUUtilization',
  metricType: 'CPU',
  unit: '%',
  dataPoints: [
    { timestamp: '10:00', value: 20 },
    { timestamp: '11:00', value: 30 },
    { timestamp: '12:00', value: 35 },
    { timestamp: '13:00', value: 50 },
    { timestamp: '14:00', value: 42 },
    { timestamp: '15:00', value: 28 },
  ],
  stats: { min: 20, max: 50, avg: 34.17, sum: 205 },
};

export const PORTFOLIO_MEMORY: MetricData = {
  metricName: 'MemoryUtilization',
  metricType: 'Memory',
  unit: '%',
  dataPoints: [
    { timestamp: '10:00', value: 35 },
    { timestamp: '11:00', value: 45 },
    { timestamp: '12:00', value: 52 },
    { timestamp: '13:00', value: 55 },
    { timestamp: '14:00', value: 58 },
    { timestamp: '15:00', value: 48 },
  ],
  stats: { min: 35, max: 58, avg: 48.83, sum: 293 },
};

export const PORTFOLIO_ERRORS: MetricData = {
  metricName: 'HTTPCode_Target_5XX_Count',
  metricType: 'Errors',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 0 },
    { timestamp: '11:00', value: 2 },
    { timestamp: '12:00', value: 1 },
    { timestamp: '13:00', value: 3 },
    { timestamp: '14:00', value: 1 },
    { timestamp: '15:00', value: 0 },
  ],
  stats: { min: 0, max: 3, avg: 1.17, sum: 7 },
};

export const PORTFOLIO_HEALTHY: MetricData = {
  metricName: 'HealthyHostCount',
  metricType: 'Healthy Hosts',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 4 },
    { timestamp: '11:00', value: 4 },
    { timestamp: '12:00', value: 4 },
    { timestamp: '13:00', value: 3 },
    { timestamp: '14:00', value: 4 },
    { timestamp: '15:00', value: 4 },
  ],
  stats: { min: 3, max: 4, avg: 3.83, sum: 23 },
};

export const PORTFOLIO_NAT: MetricData = {
  metricName: 'NAT Gateway',
  metricType: 'Network',
  unit: 'MB',
  dataPoints: [
    { timestamp: '10:00', value: 150 },
    { timestamp: '11:00', value: 220 },
    { timestamp: '12:00', value: 450 },
    { timestamp: '13:00', value: 650 },
    { timestamp: '14:00', value: 580 },
    { timestamp: '15:00', value: 420 },
  ],
  stats: { min: 150, max: 650, avg: 410, sum: 2470 },
};

// ==================== STOCKNEAR DUMMY DATA ====================

export const STOCKNEAR_TRAFFIC: MetricData = {
  metricName: 'RequestCount',
  metricType: 'Requests',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 250 },
    { timestamp: '11:00', value: 480 },
    { timestamp: '12:00', value: 650 },
    { timestamp: '13:00', value: 920 },
    { timestamp: '14:00', value: 850 },
    { timestamp: '15:00', value: 1050 },
  ],
  stats: { min: 250, max: 1050, avg: 700, sum: 4200 },
};

export const STOCKNEAR_LATENCY: MetricData = {
  metricName: 'TargetResponseTime',
  metricType: 'Latency',
  unit: 'ms',
  dataPoints: [
    { timestamp: '10:00', value: 95 },
    { timestamp: '11:00', value: 120 },
    { timestamp: '12:00', value: 140 },
    { timestamp: '13:00', value: 160 },
    { timestamp: '14:00', value: 135 },
    { timestamp: '15:00', value: 115 },
  ],
  stats: { min: 95, max: 160, avg: 127.5, sum: 765 },
};

export const STOCKNEAR_CPU: MetricData = {
  metricName: 'CPUUtilization',
  metricType: 'CPU',
  unit: '%',
  dataPoints: [
    { timestamp: '10:00', value: 15 },
    { timestamp: '11:00', value: 25 },
    { timestamp: '12:00', value: 30 },
    { timestamp: '13:00', value: 45 },
    { timestamp: '14:00', value: 38 },
    { timestamp: '15:00', value: 22 },
  ],
  stats: { min: 15, max: 45, avg: 29.17, sum: 175 },
};

export const STOCKNEAR_MEMORY: MetricData = {
  metricName: 'MemoryUtilization',
  metricType: 'Memory',
  unit: '%',
  dataPoints: [
    { timestamp: '10:00', value: 28 },
    { timestamp: '11:00', value: 38 },
    { timestamp: '12:00', value: 45 },
    { timestamp: '13:00', value: 50 },
    { timestamp: '14:00', value: 48 },
    { timestamp: '15:00', value: 40 },
  ],
  stats: { min: 28, max: 50, avg: 41.5, sum: 249 },
};

export const STOCKNEAR_ERRORS: MetricData = {
  metricName: 'HTTPCode_Target_5XX_Count',
  metricType: 'Errors',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 0 },
    { timestamp: '11:00', value: 1 },
    { timestamp: '12:00', value: 0 },
    { timestamp: '13:00', value: 2 },
    { timestamp: '14:00', value: 0 },
    { timestamp: '15:00', value: 0 },
  ],
  stats: { min: 0, max: 2, avg: 0.5, sum: 3 },
};

export const STOCKNEAR_HEALTHY: MetricData = {
  metricName: 'HealthyHostCount',
  metricType: 'Healthy Hosts',
  unit: 'Count',
  dataPoints: [
    { timestamp: '10:00', value: 2 },
    { timestamp: '11:00', value: 2 },
    { timestamp: '12:00', value: 2 },
    { timestamp: '13:00', value: 2 },
    { timestamp: '14:00', value: 2 },
    { timestamp: '15:00', value: 2 },
  ],
  stats: { min: 2, max: 2, avg: 2, sum: 12 },
};

// ==================== AWS ACCOUNT DUMMY DATA ====================

export const AWS_ACCOUNT_DATA = {
  daysLeft: 60,
  estimatedCharges: 34,
  budget: 100,
  remaining: 66,
  percentUsed: 34,
  serviceBreakdown: {
    'Amazon EC2': 12,
    'AWS Lambda': 8,
    'Amazon ECS': 10,
    'Amazon RDS': 2,
    'AWS CloudWatch': 2,
  },
};

// ==================== DATA FETCHING FUNCTION ====================

/**
 * Fetch monitoring data
 * Currently returns dummy data
 * When you add Lambda endpoint, it will fetch real data from CloudWatch
 *
 * @param service - 'portfolio' or 'stocknear'
 * @param lambdaUrl - Optional Lambda endpoint URL
 * @returns Promise with metric data
 */
export async function fetchMonitoringData(
  service: 'portfolio' | 'stocknear',
  lambdaUrl?: string
): Promise<{ [key: string]: MetricData }> {
  // If Lambda URL is provided, fetch from it (future enhancement)
  if (lambdaUrl) {
    try {
      const response = await fetch(`${lambdaUrl}?service=${service}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Lambda fetch failed, using dummy data:', error);
      // Fall back to dummy data
    }
  }

  // Return dummy data
  if (service === 'portfolio') {
    return {
      traffic: PORTFOLIO_TRAFFIC,
      latency: PORTFOLIO_LATENCY,
      cpu: PORTFOLIO_CPU,
      memory: PORTFOLIO_MEMORY,
      errors: PORTFOLIO_ERRORS,
      healthy: PORTFOLIO_HEALTHY,
      nat: PORTFOLIO_NAT,
    };
  } else {
    return {
      traffic: STOCKNEAR_TRAFFIC,
      latency: STOCKNEAR_LATENCY,
      cpu: STOCKNEAR_CPU,
      memory: STOCKNEAR_MEMORY,
      errors: STOCKNEAR_ERRORS,
      healthy: STOCKNEAR_HEALTHY,
    };
  }
}

/**
 * Fetch AWS Account data
 * Currently returns dummy data
 * When you add Lambda endpoint, it will fetch real billing data
 */
export async function fetchAWSAccountData(lambdaUrl?: string) {
  // If Lambda URL provided, fetch from it (future enhancement)
  if (lambdaUrl) {
    try {
      const response = await fetch(`${lambdaUrl}/billing`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Lambda billing fetch failed, using dummy data:', error);
      // Fall back to dummy data
    }
  }

  // Return dummy data
  return AWS_ACCOUNT_DATA;
}

/**
 * INSTRUCTIONS FOR ADDING LAMBDA:
 *
 * 1. Deploy your Lambda function
 * 2. Get the Lambda Function URL
 * 3. Paste it in the Dashboard's Lambda Configuration card
 * 4. The dashboard will automatically use real data
 *
 * Example Lambda URL:
 * https://abc123def456.lambda-url.ap-south-1.on.aws
 *
 * That's it! No code changes needed.
 */
