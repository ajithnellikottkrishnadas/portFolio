export default function PortfolioHealth() {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
      <h3 className="mb-4 text-xl font-semibold text-white">
        Application Health
      </h3>

      <div className="space-y-3 text-slate-300">
        <p>Status: UP</p>
        <p>API: Healthy</p>
        <p>Database: Connected</p>
      </div>
    </div>
  );
}