import { useState } from 'react';
import TimeRangeSelector from '../shared/TimeRangeSelector';
import MetricCard, { MetricData } from '../shared/MetricCard';
import ClusterPanel from '../shared/ClusterPanel';
import LiveBadge from '../shared/LiveBadge';
import { useMonitoring } from '../hooks/useMonitoring';
import { useSiteData } from '../hooks/useLiveData';

const EMPTY_METRIC: MetricData = {
  metricName: '',
  metricType: '',
  unit: '',
  dataPoints: [],
  stats: { min: 0, max: 0, avg: 0, sum: 0 },
};

/** What will appear here once the project is deployed. */
const PLANNED = ['ECS cluster and tasks', 'CPU and memory', 'Requests and latency'];

export default function StockNearMonitoring() {
  const { interval, setInterval } = useMonitoring();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  // Stays null until stocknear is switched on in ENABLED_SITES (services/monitoringApi.ts).
  const live = useSiteData('stocknear', interval);

  const toggleCollapse = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!live) {
    return (
      <section className="space-y-6">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold text-white">StockNear</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              In development
            </span>
          </div>
          <p className="font-mono text-xs text-white/60 mt-1">Second project</p>
        </div>

        <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-8 text-center">
          <p className="text-lg font-semibold text-white">Project in building stage</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/60">
            The infrastructure for this project is still being built. Its live monitoring will appear here once it is deployed.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {PLANNED.map((item) => (
              <li key={item} className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/50">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const metric = (key: string): MetricData => live.metrics[key] ?? EMPTY_METRIC;
  const cluster = live.cluster;
  const running = cluster.service.running;
  const taskWord = running === 1 ? 'task' : 'tasks';

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold text-white">StockNear</h2>
            <LiveBadge live />
          </div>
          <p className="font-mono text-xs text-white/60 mt-1">Second project</p>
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
              <span className="text-xs text-white/60">2 metrics</span>
            </span>
            <span className="text-xs text-white/60">{collapsed['capacity'] ? 'Show' : 'Hide'}</span>
          </button>
          {!collapsed['capacity'] && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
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
                  <p className="text-xs text-white/50 mt-2">Requests received, per chart point</p>
                </div>
                <div>
                  <MetricCard metric={metric('latency')} title="Latency" color="#f59e0b" chartType="line" />
                  <p className="text-xs text-white/50 mt-2">Average response time (milliseconds)</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
