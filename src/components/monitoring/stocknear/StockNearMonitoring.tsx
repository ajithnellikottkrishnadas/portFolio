import { useState } from 'react';
import TimeRangeSelector from '../shared/TimeRangeSelector';
import MetricCard, { MetricData } from '../shared/MetricCard';
import { useMonitoring } from '../hooks/useMonitoring';
import { STOCKNEAR_TRAFFIC, STOCKNEAR_LATENCY, STOCKNEAR_CPU, STOCKNEAR_MEMORY, STOCKNEAR_ERRORS, STOCKNEAR_HEALTHY } from '../services/dataFetching';

export default function StockNearMonitoring() {
  const { interval, setInterval } = useMonitoring();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const metrics: Record<string, MetricData> = {
    traffic: STOCKNEAR_TRAFFIC,
    latency: STOCKNEAR_LATENCY,
    cpu: STOCKNEAR_CPU,
    memory: STOCKNEAR_MEMORY,
    errors: STOCKNEAR_ERRORS,
    healthy: STOCKNEAR_HEALTHY,
  };

  const toggleCollapse = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">StockNear</h2>
          <p className="font-mono text-xs text-white/60 mt-1">api.stocknear.com</p>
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

          {!collapsed['cluster'] && (
            <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-3">
              {/* Cluster Info */}
              <div>
                <p className="text-xs text-white/60 uppercase tracking-wide mb-2">Cluster</p>
                <div className="grid gap-2 sm:grid-cols-3 text-sm">
                  <div>
                    <span className="text-white/60">Name:</span>
                    <p className="font-mono text-white">SN-ECS01</p>
                  </div>
                  <div>
                    <span className="text-white/60">Region:</span>
                    <p className="font-mono text-white">ap-south-1</p>
                  </div>
                  <div>
                    <span className="text-white/60">Status:</span>
                    <p className="font-semibold text-emerald-400">Active</p>
                  </div>
                </div>
              </div>

              {/* Service Info */}
              <div>
                <p className="text-xs text-white/60 uppercase tracking-wide mb-2">Service</p>
                <div className="grid gap-2 sm:grid-cols-4 text-sm">
                  <div>
                    <span className="text-white/60">Name:</span>
                    <p className="font-mono text-white">SN-SVC01</p>
                  </div>
                  <div>
                    <span className="text-white/60">Tasks:</span>
                    <p className="font-semibold text-emerald-400">2/2 Running</p>
                  </div>
                  <div>
                    <span className="text-white/60">AZ 1a:</span>
                    <p className="font-mono text-white">1 task</p>
                  </div>
                  <div>
                    <span className="text-white/60">AZ 1b:</span>
                    <p className="font-mono text-white">1 task</p>
                  </div>
                </div>
              </div>
            </div>
          )}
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
                  <MetricCard metric={metrics.cpu} title="CPU Utilization" color="#10b981" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">Average CPU usage across all 2 running tasks in SN-SVC01</p>
                </div>
                <div>
                  <MetricCard metric={metrics.memory} title="Memory Utilization" color="#8b5cf6" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">Total memory used by all 2 running tasks combined</p>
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
                  <MetricCard metric={metrics.traffic} title="Requests" color="#38bdf8" chartType="area" />
                  <p className="text-xs text-white/50 mt-2">Total API requests received per minute</p>
                </div>
                <div>
                  <MetricCard metric={metrics.latency} title="Latency" color="#f59e0b" chartType="line" />
                  <p className="text-xs text-white/50 mt-2">Average response time from API to clients (milliseconds)</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
