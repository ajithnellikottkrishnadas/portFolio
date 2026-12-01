import { CloudWatchResponse, PortfolioMetrics, StockNearMetrics, AWSAccountMetrics } from '../types/monitoring.types';

// Use import.meta.env for Vite instead of process.env
const LAMBDA_ENDPOINT = import.meta.env.VITE_LAMBDA_ENDPOINT || '';

// Mock data for development (when Lambda isn't available)
const MOCK_METRICS: CloudWatchResponse = {
  success: true,
  metrics: [
    {
      metricName: 'RequestCount',
      metricType: 'Requests',
      unit: 'Count',
      dataPoints: Array.from({ length: 12 }, (_, i) => ({
        timestamp: new Date(Date.now() - (11 - i) * 5 * 60000).toLocaleTimeString(),
        value: 400 + Math.random() * 1000,
      })),
      stats: { min: 400, max: 1400, avg: 850, sum: 10200 },
    },
    {
      metricName: 'CPUUtilization',
      metricType: 'CPU',
      unit: '%',
      dataPoints: Array.from({ length: 12 }, (_, i) => ({
        timestamp: new Date(Date.now() - (11 - i) * 5 * 60000).toLocaleTimeString(),
        value: 20 + Math.random() * 60,
      })),
      stats: { min: 20, max: 80, avg: 50, sum: 600 },
    },
    {
      metricName: 'MemoryUtilization',
      metricType: 'Memory',
      unit: '%',
      dataPoints: Array.from({ length: 12 }, (_, i) => ({
        timestamp: new Date(Date.now() - (11 - i) * 5 * 60000).toLocaleTimeString(),
        value: 35 + Math.random() * 50,
      })),
      stats: { min: 35, max: 85, avg: 60, sum: 720 },
    },
  ],
  timestamp: new Date().toISOString(),
};

export interface MetricsRequest {
  startTime: string;
  endTime: string;
  period: number;
  services: ('portfolio' | 'stockNear' | 'awsAccount')[];
}

/**
 * Fetch all monitoring metrics from Lambda backend
 * Falls back to mock data for development
 */
export async function fetchMetrics(request: MetricsRequest): Promise<CloudWatchResponse> {
  // If no Lambda endpoint configured, use mock data for development
  if (!LAMBDA_ENDPOINT) {
    console.log('Using mock data for development. Set VITE_LAMBDA_ENDPOINT to use real data.');
    // Return mock data with slight randomness
    return {
      ...MOCK_METRICS,
      timestamp: new Date().toISOString(),
    };
  }

  try {
    const response = await fetch(`${LAMBDA_ENDPOINT}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_LAMBDA_AUTH_TOKEN || ''}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Lambda error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch from Lambda:', error);
    console.log('Falling back to mock data. Set VITE_LAMBDA_ENDPOINT to use real data.');
    // Return mock data as fallback
    return {
      ...MOCK_METRICS,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Fetch Portfolio-specific metrics
 */
export async function getPortfolioMetrics(startTime: string, endTime: string, period: number): Promise<PortfolioMetrics> {
  const response = await fetchMetrics({
    startTime,
    endTime,
    period,
    services: ['portfolio'],
  });

  if (!response.success) throw new Error(response.error);
  return response.metrics as any;
}

/**
 * Fetch StockNear-specific metrics
 */
export async function getStockNearMetrics(startTime: string, endTime: string, period: number): Promise<StockNearMetrics> {
  const response = await fetchMetrics({
    startTime,
    endTime,
    period,
    services: ['stockNear'],
  });

  if (!response.success) throw new Error(response.error);
  return response.metrics as any;
}

/**
 * Fetch AWS Account cost and billing metrics
 */
export async function getAWSAccountMetrics(): Promise<AWSAccountMetrics> {
  // Mock billing data for development
  const mockBillingData: AWSAccountMetrics = {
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
    dailyCharges: [],
  };

  // If no Lambda endpoint configured, return mock data
  if (!LAMBDA_ENDPOINT) {
    console.log('⚠️ Using mock billing data for development.');
    return mockBillingData;
  }

  try {
    const response = await fetch(`${LAMBDA_ENDPOINT}/billing`, {
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_LAMBDA_AUTH_TOKEN || ''}`,
      },
    });

    if (!response.ok) throw new Error(`Failed to fetch billing: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch AWS account metrics:', error);
    // Return mock data as fallback
    return mockBillingData;
  }
}