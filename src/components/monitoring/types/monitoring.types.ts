/* ===== Time & Range Types ===== */
export type TimeInterval = '1H' | '2H' | '4H' | '8H' | '24H' | '7D' | '30D';
export type MetricType = 'CPU' | 'Memory' | 'Requests' | 'Errors' | 'Latency' | 'ErrorRate';

export interface TimeRange {
  interval: TimeInterval;
  startTime: Date;
  endTime: Date;
  period: number; // seconds - for CloudWatch aggregation
}

/* ===== CloudWatch Metrics ===== */
export interface MetricDataPoint {
  timestamp: string; // ISO string or HH:MM format
  value: number;
  unit?: string;
}

export interface MetricData {
  metricName: string;
  metricType: MetricType;
  unit: string;
  dataPoints: MetricDataPoint[];
  stats?: {
    min: number;
    max: number;
    avg: number;
    sum: number;
  };
}

export interface CloudWatchMetricQuery {
  namespace: string;
  metricName: string;
  dimensions: Record<string, string>;
  startTime: string;
  endTime: string;
  period: number;
  statistics: ('Sum' | 'Average' | 'Maximum' | 'Minimum' | 'SampleCount')[];
}

export interface CloudWatchResponse {
  success: boolean;
  metrics: MetricData[];
  timestamp: string;
  error?: string;
}

/* ===== Service Monitoring ===== */
export interface PortfolioMetrics {
  traffic: MetricData;
  latency: MetricData;
  errorRate: MetricData;
  cpu: MetricData;
  memory: MetricData;
  healthyHosts: MetricData;
  unhealthyHosts: MetricData;
}

export interface StockNearMetrics {
  requests: MetricData;
  errors: MetricData;
  latency: MetricData;
  cpu: MetricData;
  memory: MetricData;
  taskCount: MetricData;
}

export interface AWSAccountMetrics {
  estimatedCharges: number;
  dailyCharges: MetricData[];
  serviceBreakdown: Record<string, number>;
  budget: number;
  remaining: number;
  percentUsed: number;
}

export interface MonitoringState {
  portfolio: PortfolioMetrics | null;
  stockNear: StockNearMetrics | null;
  awsAccount: AWSAccountMetrics | null;
  loading: boolean;
  error: string | null;
  lastUpdated: string;
}
