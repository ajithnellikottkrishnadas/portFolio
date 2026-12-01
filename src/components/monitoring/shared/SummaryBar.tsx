
interface StatusSummary {
  label: string;
  value: string;
  status: 'ok' | 'warn' | 'bad';
  icon?: string;
}

interface SummaryBarProps {
  title?: string;
  summaries: StatusSummary[];
  lastUpdated?: string;
  loading?: boolean;
}

const statusColors = {
  ok: 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300',
  warn: 'bg-amber-400/10 border-amber-400/30 text-amber-300',
  bad: 'bg-rose-400/10 border-rose-400/30 text-rose-300',
};

const statusDots = {
  ok: 'bg-emerald-400',
  warn: 'bg-amber-400',
  bad: 'bg-rose-400',
};

export default function SummaryBar({ title, summaries, lastUpdated, loading }: SummaryBarProps) {
  const overall = summaries.some((s) => s.status === 'bad')
    ? 'bad'
    : summaries.some((s) => s.status === 'warn')
      ? 'warn'
      : 'ok';

  return (
    <div className={`rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 ${loading ? 'opacity-60' : ''}`}>
      <div className="space-y-4">
        {title && (
          <div className="flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full ${statusDots[overall]}`} />
            <h3 className="text-lg font-semibold text-white">{title}</h3>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {summaries.map((summary, idx) => (
            <div
              key={idx}
              className={`rounded-lg border p-3 ${statusColors[summary.status]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs opacity-80">{summary.label}</p>
                  <p className="text-sm font-semibold truncate">{summary.value}</p>
                </div>
                {summary.icon && <span className="text-lg flex-shrink-0">{summary.icon}</span>}
              </div>
            </div>
          ))}
        </div>

        {lastUpdated && (
          <p className="text-xs text-white/50">Last updated: {lastUpdated}</p>
        )}
      </div>
    </div>
  );
}
