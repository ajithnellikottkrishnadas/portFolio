import { TimeInterval } from '../hooks/useMonitoring';

const PRESETS: { id: TimeInterval; label: string }[] = [
  { id: '1H', label: '1H' },
  { id: '2H', label: '2H' },
  { id: '4H', label: '4H' },
  { id: '8H', label: '8H' },
  { id: '24H', label: '24H' },
  { id: '7D', label: '7D' },
  { id: '30D', label: '30D' },
];

export default function TimeRangeSelector({
  selected,
  onSelect,
}: {
  selected: TimeInterval;
  onSelect: (interval: TimeInterval) => void;
}) {
  return (
    <div className="flex gap-2 rounded-full border border-white/10 p-1 bg-white/5">
      {PRESETS.map((preset) => (
        <button
          key={preset.id}
          onClick={() => onSelect(preset.id)}
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
            selected === preset.id
              ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
