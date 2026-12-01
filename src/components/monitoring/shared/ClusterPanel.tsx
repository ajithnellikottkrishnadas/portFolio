import type { ClusterInfo } from '../services/monitoringApi';

/** Cluster and service details. Receives live data from the backend, or a sample object. */
export default function ClusterPanel({ cluster }: { cluster: ClusterInfo }) {
  const { service } = cluster;
  const allRunning = service.running >= service.desired && service.desired > 0;
  const { scaling } = service;
  const scaledUp = scaling.enabled && scaling.min !== undefined && service.desired > scaling.min;
  const azs = Object.entries(service.azs).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-3">
      <div>
        <p className="text-xs text-white/60 uppercase tracking-wide mb-2">Cluster</p>
        <div className="grid gap-2 sm:grid-cols-3 text-sm">
          <div>
            <span className="text-white/60">Name:</span>
            <p className="font-mono text-white">{cluster.name}</p>
          </div>
          <div>
            <span className="text-white/60">Region:</span>
            <p className="font-mono text-white">{cluster.region}</p>
          </div>
          <div>
            <span className="text-white/60">Status:</span>
            <p className={`font-semibold ${service.status === 'ACTIVE' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {service.status === 'ACTIVE' ? 'Active' : service.status}
            </p>
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs text-white/60 uppercase tracking-wide mb-2">Service</p>
        <div className="grid gap-2 sm:grid-cols-4 text-sm">
          <div>
            <span className="text-white/60">Name:</span>
            <p className="font-mono text-white">{service.name}</p>
          </div>
          <div>
            <span className="text-white/60">Tasks:</span>
            <p className={`font-semibold ${allRunning ? 'text-emerald-400' : 'text-amber-400'}`}>
              {service.running}/{service.desired} Running
              {service.pending > 0 && `, ${service.pending} starting`}
            </p>
          </div>
          <div>
            <span className="text-white/60">Auto scaling:</span>
            {scaling.enabled ? (
              <p className={`font-mono ${scaledUp ? 'text-amber-400' : 'text-white'}`}>
                min {scaling.min} / max {scaling.max}
                {scaledUp && ' (scaled up)'}
              </p>
            ) : (
              <p className="font-mono text-white/60">Off</p>
            )}
          </div>
          {azs.map(([az, count]) => (
            <div key={az}>
              <span className="text-white/60">AZ {az.replace(/^.*-/, '')}:</span>
              <p className="font-mono text-white">
                {count} {count === 1 ? 'task' : 'tasks'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
