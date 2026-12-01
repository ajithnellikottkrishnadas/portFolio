/**
 * Connection to the monitoring backend (AWS Lambda Function URL).
 *
 * The URL below is the only thing to change if the backend moves.
 * It is not a secret: every visitor's browser needs it to fetch the data.
 * Set it to '' to switch the whole dashboard back to sample data.
 */
import type { MetricData } from '../shared/MetricCard';
import type { TimeInterval } from '../hooks/useMonitoring';

export const LAMBDA_ENDPOINT: string =
  import.meta.env.VITE_LAMBDA_ENDPOINT || 'https://ios6czxikkrlsqshzq4bto4di40mblsn.lambda-url.ap-south-1.on.aws/';

export type SiteId = 'portfolio' | 'stocknear';

export interface ClusterInfo {
  name: string;
  region: string;
  service: {
    name: string;
    status: string;
    desired: number;
    running: number;
    pending: number;
    /** Running tasks per availability zone, e.g. { "ap-south-1b": 1 } */
    azs: Record<string, number>;
    scaling: { enabled: boolean; min?: number; max?: number };
    events?: { at: string; message: string }[];
  };
}

export interface SiteResponse {
  site: string;
  range: string;
  generatedAt: string;
  metrics: Record<string, MetricData>;
  cluster: ClusterInfo;
}

export interface AccountResponse {
  certificate: { expiresAt: string; daysLeft: number } | null;
  budget: { estimatedCharges: number; budget: number; remaining: number; percentUsed: number } | null;
}

/** Returns null when no URL is set or the call fails; callers then show sample data. */
async function getJson<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T | null> {
  if (!LAMBDA_ENDPOINT) return null;
  try {
    const res = await fetch(`${LAMBDA_ENDPOINT}?${new URLSearchParams(params)}`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** The backend sends UTC timestamps; charts show them in the visitor's local time. */
function label(iso: string, interval: TimeInterval): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return interval === '7D' || interval === '30D'
    ? d.toLocaleDateString([], { day: 'numeric', month: 'short' })
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export async function fetchSite(site: SiteId, interval: TimeInterval, signal?: AbortSignal): Promise<SiteResponse | null> {
  const data = await getJson<SiteResponse>({ site, range: interval }, signal);
  if (!data?.metrics || !data.cluster?.service) return null;
  const metrics: Record<string, MetricData> = {};
  for (const [key, m] of Object.entries(data.metrics)) {
    metrics[key] = { ...m, dataPoints: m.dataPoints.map((p) => ({ ...p, timestamp: label(p.timestamp, interval) })) };
  }
  return { ...data, metrics };
}

export function fetchAccount(signal?: AbortSignal): Promise<AccountResponse | null> {
  return getJson<AccountResponse>({ site: 'account' }, signal);
}
