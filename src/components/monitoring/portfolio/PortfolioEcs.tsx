export default function PortfolioEcs() {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
      <h3 className="mb-4 text-xl font-semibold text-white">
        ECS Health
      </h3>

      <div className="space-y-3 text-slate-300">
        <p>Running Tasks: 2</p>
        <p>Desired Tasks: 2</p>
        <p>CPU Usage: 42%</p>
        <p>Memory Usage: 58%</p>
      </div>
    </div>
  );
}