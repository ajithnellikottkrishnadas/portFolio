import AwsOverview from './account/AwsOverview';
import PortfolioMonitoring from './portfolio/PortfolioMonitoring';
import StockNearMonitoring from './stocknear/StockNearMonitoring';

export default function MonitoringDashboard() {
  return (
    <section id="monitoring" aria-labelledby="monitoring-title" className="hidden scroll-mt-24 py-32 lg:block">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <div className="text-sm font-semibold uppercase tracking-widest text-sky-400">09 — Monitoring</div>
          <h2 className="text-4xl font-bold text-white mt-2">Monitoring</h2>
          <p className="text-white/60 mt-4">Live health of each website: its checks, its clusters, services and tasks, and its monitoring log.</p>
        </div>

        <div className="mt-16 space-y-24">
          <AwsOverview />
          <PortfolioMonitoring />
          <StockNearMonitoring />
        </div>
      </div>
    </section>
  );
}
