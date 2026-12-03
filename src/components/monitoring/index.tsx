import AwsOverview from './account/AwsOverview';
import PortfolioMonitoring from './portfolio/PortfolioMonitoring';
import StockNearMonitoring from './stocknear/StockNearMonitoring';
import MonitoringMobile from './MonitoringMobile';

export default function MonitoringDashboard() {
  return (
    <section id="monitoring" aria-labelledby="monitoring-title" className="scroll-mt-24 py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <div className="text-sm font-semibold uppercase tracking-widest text-sky-400">09 — Monitoring</div>
          <h2 id="monitoring-title" className="text-4xl font-bold text-white mt-2">Monitoring</h2>
          <p className="text-white/60 mt-4">Live health of each website: its checks, its clusters, services and tasks, and its monitoring log.</p>
        </div>

        {/* Phones and small tablets: compact summary. */}
        <div className="mt-10 lg:hidden">
          <MonitoringMobile />
        </div>

        {/* Desktop: full charts. */}
        <div className="hidden mt-16 space-y-24 lg:block">
          <AwsOverview />
          <PortfolioMonitoring />
          <StockNearMonitoring />
        </div>
      </div>
    </section>
  );
}