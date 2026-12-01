import { useState } from 'react';
import TimeRangeSelector from '../shared/TimeRangeSelector';
import MetricCard, { MetricData } from '../shared/MetricCard';
import ClusterPanel from '../shared/ClusterPanel';
import LiveBadge from '../shared/LiveBadge';
import { useMonitoring } from '../hooks/useMonitoring';
import { useSiteData } from '../hooks/useLiveData';
import type { ClusterInfo } from '../services/monitoringApi';
import { PORTFOLIO_TRAFFIC, PORTFOLIO_LATENCY, PORTFOLIO_CPU, PORTFOLIO_MEMORY, PORTFOLIO_ERRORS, PORTFOLIO_HEALTHY, PORTFOLIO_NAT } from '../services/dataFetching';

/** Shown until the backend answers, or if it cannot be reached. */
const SAMPLE_METRICS: Record<string, MetricData> = {
  traffic: PORTFOLIO_TRAFFIC,
  latency: PORTFOLIO_LATENCY,
  cpu: PORTFOLIO_CPU,
  memory: PORTFOLIO_MEMORY,
  errors: PORTFOLIO_ERRORS,
  healthy: PORTFOLIO_HEALTHY,
  nat: PORTFOLIO_NAT,
};

const SAMPLE_CLUSTER: ClusterInfo = {
  name: 'ANP-IN-ECS01',
  region: 'ap-south-1',
  service: {
    name: 'ANP-IN-SVC01',
    status: 'ACTIVE',
    desired: 4,
    running: 4,
    pending: 0,
    azs: { 'ap-south-1a': 2, 'ap-south-1b': 2 },
    scaling: { enabled: true, min: 1, max: 4 },
  },
};

const EMPTY_METRIC: MetricData = {
  metricName: '',
  metricType: '',
  unit: '',
  dataPoints: [],
  stats: { min: 0, max: 0, avg: 0, sum: 0 },
};

export default function PortfolioMonitoring() {
  const { interval, setInterval } = useMonitoring();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const live = useSiteData('portfolio', interval);

  const source = live ? live.metrics : SAMPLE_METRICS;
  const metric = (key: string): MetricData => source[key] ?? EMPTY_METRIC;
  const cluster = live ? live.cluster : SAMPLE_CLUSTER;
  const running = cluster.service.running;
  const taskWord = running === 1 ? 'task' : 'tasks';

  const toggleCollapse = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold text-white">Portfolio</h2>
            <LiveBadge live={live !== null} />
          </div>
          <p className="font-mono text-xs text-white/60 mt-1">www.ajithnellikott.in</p>
        </div>
        <TimeRangeSelector selected={interval} onSelect={setInterval} />
      </div>

      <div className="space-y-6">
        {/* ECS CLUSTER - COMPACT OVERVIEW */}
        <div className="space-y-3">
          <button
            onClick={() => toggleCollapse('cluster')}
            className="w-full flex items-center justify-between gap-3 border-b border-white/10 pb-2 hover:text-sky-300 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="text-sm font-semibold uppercase tracking-widest text-white">ECS Cluster</span>
              <span className="text-xs text-white/60">Deployment</span>
            </span>
            <span className="text-xs text-white/60">{collapsed['cluster'] ? 'Show' : 'Hide'}</span>
          </button>

          {!collapsed['cluster'] && <ClusterPanel cluster={cluster} />}
        </div>

        {/* CAPACITY */}
        <div className="space-y-3">
          <button
            onClick={() => toggleCollapse('capacity')}
            className="w-full flex items-center justify-between gap-3 border-b border-white/10 pb-2 hover:text-sky-300 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="text-sm font-semibold uppercase tracking-widest text-white">Capacity</span>
              <span className="text-xs text-white/60">3 metrics</span>
            </span>
            <span className="text-xs text-white/60">{collapsed['capacity'] ? 'Show' : 'Hide'}</span>
          </button>
          {!collapsed['capacity'] && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <MetricCard metric={metric('cpu')} title="CPU Utilization" color="#10b981" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">
                    Average CPU usage across the {running} running {taskWord} in {cluster.service.name}
                  </p>
                </div>
                <div>
                  <MetricCard metric={metric('memory')} title="Memory Utilization" color="#8b5cf6" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">
                    Average memory usage across the {running} running {taskWord}
                  </p>
                </div>
                <div>
                  <MetricCard metric={metric('nat')} title="NAT Gateway" color="#06b6d4" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">Outbound traffic from the private subnets to the internet</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* TRAFFIC */}
        <div className="space-y-3">
          <button
            onClick={() => toggleCollapse('traffic')}
            className="w-full flex items-center justify-between gap-3 border-b border-white/10 pb-2 hover:text-sky-300 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="text-sm font-semibold uppercase tracking-widest text-white">Traffic</span>
              <span className="text-xs text-white/60">2 metrics</span>
            </span>
            <span className="text-xs text-white/60">{collapsed['traffic'] ? 'Show' : 'Hide'}</span>
          </button>
          {!collapsed['traffic'] && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <MetricCard metric={metric('traffic')} title="Requests" color="#38bdf8" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">HTTP requests received by the Application Load Balancer, per chart point</p>
                </div>
                <div>
                  <MetricCard metric={metric('latency')} title="Latency" color="#f59e0b" chartType="line" />
                  <p className="text-xs text-white/50 mt-2">Average time the application takes to answer the load balancer (milliseconds)</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
