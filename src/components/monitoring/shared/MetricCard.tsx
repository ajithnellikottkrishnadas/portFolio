import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export interface MetricData {
  metricName: string;
  metricType: string;
  unit: string;
  dataPoints: { timestamp: string; value: number }[];
  stats: { min: number; max: number; avg: number; sum: number };
}

interface MetricCardProps {
  metric: MetricData;
  title: string;
  color?: string;
  chartType?: 'line' | 'area';
}

export default function MetricCard({
  metric,
  title,
  color = '#38bdf8',
  chartType = 'area',
}: MetricCardProps) {
  const { dataPoints, unit, stats } = metric;
  const chartData = dataPoints.map((dp) => ({ time: dp.timestamp, value: dp.value }));
  const lastValue = dataPoints[dataPoints.length - 1]?.value || 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-white/80 uppercase tracking-wide">{title}</h3>
          <p className="text-2xl font-bold text-white mt-1">
            {lastValue.toFixed(2)} {unit}
          </p>
        </div>
        <div className="text-xs text-white/60 text-right space-y-1">
          <div>Min: {stats.min.toFixed(2)}</div>
          <div>Max: {stats.max.toFixed(2)}</div>
          <div>Avg: {stats.avg.toFixed(2)}</div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="h-56 -mx-6 -mb-6">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={`gradient-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="time" stroke="rgba(255,255,255,0.3)" style={{ fontSize: '12px' }} />
                <YAxis stroke="rgba(255,255,255,0.3)" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="value" stroke={color} fillOpacity={1} fill={`url(#gradient-${title})`} strokeWidth={2} />
              </AreaChart>
            ) : (
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="time" stroke="rgba(255,255,255,0.3)" style={{ fontSize: '12px' }} />
                <YAxis stroke="rgba(255,255,255,0.3)" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Line type="monotone" dataKey="value" stroke={color} dot={false} strokeWidth={2} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
