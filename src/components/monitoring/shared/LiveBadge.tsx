/** Tells the visitor whether the numbers come from AWS or are placeholders. */
export default function LiveBadge({ live }: { live: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        live ? 'border-emerald-400/30 text-emerald-300' : 'border-white/15 text-white/50'
      }`}
      title={live ? 'Live data from AWS CloudWatch, refreshed every minute' : 'Placeholder numbers, not real measurements'}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-emerald-400' : 'bg-white/40'}`} />
      {live ? 'Live' : 'Sample data'}
    </span>
  );
}
