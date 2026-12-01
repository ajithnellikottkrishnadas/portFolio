
export type RefreshRate = 5 | 10 | 30 | 60;

interface RefreshRateSelectorProps {
  selected: RefreshRate;
  onSelect: (rate: RefreshRate) => void;
}

const REFRESH_RATES: { rate: RefreshRate; label: string; description: string; cost: string }[] = [
  { rate: 5, label: '5s', description: 'Real-time (highest cost)', cost: '~$6/mo' },
  { rate: 10, label: '10s', description: 'Near real-time', cost: '~$3/mo' },
  { rate: 30, label: '30s', description: 'Balanced', cost: '~$1/mo' },
  { rate: 60, label: '60s', description: 'Standard (lowest cost)', cost: '~$0.50/mo' },
];

export default function RefreshRateSelector({ selected, onSelect }: RefreshRateSelectorProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium text-white/60 uppercase">Refresh:</span>
      <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
        {REFRESH_RATES.map((item) => (
          <button
            key={item.rate}
            onClick={() => onSelect(item.rate)}
            className="relative group"
            title={item.description}
          >
            <div
              className={`rounded-full px-2.5 py-1.5 text-xs font-medium transition-all ${
                selected === item.rate
                  ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </div>

            {/* Tooltip on hover */}
            <div className="invisible absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-xs text-white opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              <div className="font-medium">{item.description}</div>
              <div className="text-white/60">{item.cost}</div>
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
