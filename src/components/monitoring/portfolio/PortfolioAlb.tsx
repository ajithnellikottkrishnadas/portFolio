export default function PortfolioAlb() {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
      <h3 className="mb-4 text-xl font-semibold text-white">
        ALB Traffic
      </h3>

      <div className="space-y-3 text-slate-300">
        <p>Requests/min: 120</p>
        <p>Response Time: 180 ms</p>
        <p>Healthy Targets: 2</p>
      </div>
    </div>
  );
}