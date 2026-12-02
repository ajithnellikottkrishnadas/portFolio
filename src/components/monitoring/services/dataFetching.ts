/**
 * Sample data for the monitoring dashboard.
 *
 * These values are shown as a fallback: while the live backend is loading, when
 * it cannot be reached, and on localhost (where the Lambda refuses cross-origin
 * calls). The real data comes from the AWS Lambda backend via services/monitoringApi.ts.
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

// ==================== PORTFOLIO SAMPLE DATA ====================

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

// ==================== AWS ACCOUNT SAMPLE DATA ====================

export const AWS_ACCOUNT_DATA = {
  daysLeft: 60,
  estimatedCharges: 34,
  budget: 100,
  remaining: 66,
  percentUsed: 34,
};
