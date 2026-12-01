import { AWS_ACCOUNT_DATA } from '../services/dataFetching';
import { useAccountData } from '../hooks/useLiveData';
import LiveBadge from '../shared/LiveBadge';

export default function AwsOverview() {
  const live = useAccountData();
  // Each card uses the live value when the backend returned it, otherwise the sample value.
  const daysLeft = live?.certificate?.daysLeft ?? AWS_ACCOUNT_DATA.daysLeft;
  const { estimatedCharges, budget, remaining, percentUsed } = live?.budget ?? AWS_ACCOUNT_DATA;

  const certStatus = daysLeft < 30 ? 'bad' : daysLeft < 60 ? 'warn' : 'ok';
  const certStatusColor = { ok: 'text-emerald-400', warn: 'text-amber-400', bad: 'text-rose-400' }[certStatus];
  const usageColor = percentUsed > 80 ? 'text-rose-400' : percentUsed > 60 ? 'text-amber-400' : 'text-emerald-400';

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-3xl font-bold text-white">AWS Account Overview</h2>
        <LiveBadge live={live?.certificate != null || live?.budget != null} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Certificate Card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-5">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Certificate</h3>
            <span className={`text-xs font-semibold px-2 py-1 rounded ${certStatusColor}`}>
              {certStatus.toUpperCase()}
            </span>
          </div>
          <div className="space-y-2">
            <div className="text-xl font-bold text-white">{daysLeft} days</div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  certStatus === 'bad'
                    ? 'bg-gradient-to-r from-rose-500 to-rose-400'
                    : certStatus === 'warn'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                      : 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                }`}
                style={{ width: `${Math.min((daysLeft / 365) * 100, 100)}%` }}
              />
            </div>
            <p className="text-xs text-white/60">
              Expires:{' '}
              {(live?.certificate
                ? new Date(live.certificate.expiresAt)
                : new Date(Date.now() + daysLeft * 24 * 60 * 60000)
              ).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Budget Card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-5">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Budget</h3>
            <span className={`text-xs font-semibold ${usageColor}`}>{percentUsed.toFixed(0)}%</span>
          </div>
          <div className="space-y-2">
            <div className="text-xl font-bold text-white">${estimatedCharges}/${budget}</div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  percentUsed > 80
                    ? 'bg-gradient-to-r from-rose-500 to-rose-400'
                    : percentUsed > 60
                      ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                      : 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                }`}
                style={{ width: `${Math.min(percentUsed, 100)}%` }}
              />
            </div>
            <p className="text-xs text-white/60">Remaining: ${remaining.toFixed(2)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
