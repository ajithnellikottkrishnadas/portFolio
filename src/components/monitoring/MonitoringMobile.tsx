import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMonitoring } from './hooks/useMonitoring';
import { useAccountData, useSiteData } from './hooks/useLiveData';
import LiveBadge from './shared/LiveBadge';
import type { SiteResponse } from './services/monitoringApi';
import {
    AWS_ACCOUNT_DATA,
    PORTFOLIO_CPU,
    PORTFOLIO_LATENCY,
    PORTFOLIO_MEMORY,
    PORTFOLIO_NAT,
    PORTFOLIO_TRAFFIC,
} from './services/dataFetching';

type MetricKey = 'cpu' | 'memory' | 'nat' | 'traffic' | 'latency';
interface Point { value: number; time?: string; timestamp?: string }
type Series = { dataPoints: Point[] } | null | undefined;

interface Panel {
    live: boolean;
    running: number;
    desired: number;
    series: Partial<Record<MetricKey, Series>>;
}

/* Scaling policy: min 1, max 4 tasks, target tracking on CPU. */
const MIN_TASKS = 1;
const MAX_TASKS = 4;
const CLUSTER_NAME = 'ANP-IN-ECS01';
const SERVICE_NAME = 'ANP-IN-SVC01';
const REGION = 'ap-south-1';

interface MetricDef {
    key: MetricKey;
    title: string;
    unit: string;
    color: string;
    caption: string;
}

const CAPACITY: MetricDef[] = [
    {
        key: 'cpu',
        title: 'CPU utilization',
        unit: '%',
        color: '#22c55e',
        caption: 'Average CPU usage across the 4 running tasks in ANP-IN-SVC01',
    },
    {
        key: 'memory',
        title: 'Memory utilization',
        unit: '%',
        color: '#a855f7',
        caption: 'Average memory usage across the 4 running tasks',
    },
    {
        key: 'nat',
        title: 'NAT gateway',
        unit: 'MB',
        color: '#06b6d4',
        caption: 'Outbound traffic from the private subnets to the internet',
    },
];

const TRAFFIC: MetricDef[] = [
    {
        key: 'traffic',
        title: 'Requests',
        unit: 'Count',
        color: '#38bdf8',
        caption: 'HTTP requests received by the Application Load Balancer, per chart point',
    },
    {
        key: 'latency',
        title: 'Latency',
        unit: 'ms',
        color: '#f59e0b',
        caption: 'Average time the application takes to answer the load balancer (milliseconds)',
    },
];

const SAMPLE: Panel = {
    live: false,
    running: 4,
    desired: 4,
    series: {
        cpu: PORTFOLIO_CPU,
        memory: PORTFOLIO_MEMORY,
        nat: PORTFOLIO_NAT,
        traffic: PORTFOLIO_TRAFFIC,
        latency: PORTFOLIO_LATENCY,
    },
};

function fromLive(d: SiteResponse): Panel {
    return {
        live: true,
        running: d.cluster.service.running,
        desired: d.cluster.service.desired,
        // Metric keys must match the Lambda response. Adjust here if a key is named differently.
        series: d.metrics as unknown as Partial<Record<MetricKey, Series>>,
    };
}

const values = (s: Series): number[] => (s?.dataPoints ?? []).map((p) => p.value);

function stats(v: number[]) {
    if (v.length === 0) return { latest: 0, min: 0, max: 0, avg: 0 };
    const sum = v.reduce((a, b) => a + b, 0);
    return {
        latest: v[v.length - 1],
        min: Math.min(...v),
        max: Math.max(...v),
        avg: sum / v.length,
    };
}

const num = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- Section header, same as the web view ---------- */

function SectionHeader({
    title,
    meta,
    open,
    onToggle,
}: {
    title: string;
    meta: string;
    open: boolean;
    onToggle: () => void;
}) {
    return (
        <div className="mt-10 flex items-end justify-between border-b border-white/10 pb-2">
            <div className="flex items-baseline gap-2">
                <h3 className="text-sm font-bold uppercase tracking-widest text-white">{title}</h3>
                <span className="text-xs text-white/50">{meta}</span>
            </div>
            <button type="button" onClick={onToggle} aria-expanded={open} className="text-xs text-white/50 hover:text-white">
                {open ? 'Hide' : 'Show'}
            </button>
        </div>
    );
}

/* ---------- ECS cluster details ---------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <p className="text-[11px] text-white/50">{label}</p>
            <div className="mt-0.5 font-mono text-sm text-white">{children}</div>
        </div>
    );
}

function ClusterDetails({ panel }: { panel: Panel }) {
    const { running, desired } = panel;
    const scaledUp = running > MIN_TASKS;
    const az1a = Math.ceil(running / 2);
    const az1b = Math.floor(running / 2);

    return (
        <article className="mt-4 space-y-5 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Cluster</p>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                    <Field label="Name">{CLUSTER_NAME}</Field>
                    <Field label="Region">{REGION}</Field>
                    <Field label="Status">
                        <span className={running > 0 ? 'text-emerald-400' : 'text-amber-400'}>
                            {running > 0 ? 'Active' : 'Inactive'}
                        </span>
                    </Field>
                </div>
            </div>

            <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Service</p>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                    <Field label="Name">{SERVICE_NAME}</Field>
                    <Field label="Tasks">
                        <span className={running >= desired ? 'text-emerald-400' : 'text-amber-400'}>
                            {running}/{desired} Running
                        </span>
                    </Field>
                    <div className="col-span-2">
                        <Field label="Auto scaling">
                            <span className="text-amber-300">
                                min {MIN_TASKS} / max {MAX_TASKS}
                                {scaledUp ? ' (scaled up)' : ''}
                            </span>
                        </Field>
                    </div>
                    <Field label="AZ 1a">{az1a} tasks</Field>
                    <Field label="AZ 1b">{az1b} tasks</Field>
                </div>
            </div>
        </article>
    );
}

/* ---------- Metric card with chart, same content as the web view ---------- */

function MetricCard({ def, series }: { def: MetricDef; series: Series }) {
    const points = series?.dataPoints ?? [];
    const v = values(series);
    const s = stats(v);
    const chartData = points.map((p, i) => ({
        t: p.time ?? p.timestamp ?? String(i),
        value: p.value,
    }));

    return (
        <article className="rounded-2xl border border-white/10 bg-[#0d1220] p-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-white/70">{def.title}</p>
                    <p className="mt-1 text-2xl font-bold text-white">
                        {num(s.latest)} <span className="text-base font-semibold">{def.unit}</span>
                    </p>
                </div>
                <dl className="space-y-0.5 text-right text-xs text-white/60">
                    <div>Min: {num(s.min)}</div>
                    <div>Max: {num(s.max)}</div>
                    <div>Avg: {num(s.avg)}</div>
                </dl>
            </div>

            <div className="mt-3 h-44 w-full">
                {chartData.length > 1 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                            <defs>
                                <linearGradient id={`grad-${def.key}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={def.color} stopOpacity={0.35} />
                                    <stop offset="100%" stopColor={def.color} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="t" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={24} />
                            <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
                            <Tooltip
                                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }}
                                labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                                formatter={(value) => [
                                    `${Number(value ?? 0).toFixed(1)}%`,
                                    'CPU',
                                ]}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke={def.color}
                                strokeWidth={2}
                                fill={`url(#grad-${def.key})`}
                                isAnimationActive={false}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                ) : (
                    <p className="pt-16 text-center text-xs text-white/50">No data points in this range yet.</p>
                )}
            </div>

            <p className="mt-3 text-xs text-white/50">{def.caption}</p>
        </article>
    );
}

/* ---------- Page ---------- */

export default function MonitoringMobile() {
    const { interval, timeRangeLabel } = useMonitoring();
    const portfolio = useSiteData('portfolio', interval);
    const stocknear = useSiteData('stocknear', interval);
    const account = useAccountData();

    const [open, setOpen] = useState({ cluster: true, capacity: true, traffic: true });
    const toggle = (k: keyof typeof open) => setOpen((o) => ({ ...o, [k]: !o[k] }));

    const panel = portfolio ? fromLive(portfolio) : SAMPLE;
    const daysLeft = account?.certificate?.daysLeft ?? AWS_ACCOUNT_DATA.daysLeft;
    const budget = account?.budget ?? AWS_ACCOUNT_DATA;
    const certTone = daysLeft < 30 ? 'text-rose-400' : daysLeft < 60 ? 'text-amber-400' : 'text-emerald-400';
    const budgetTone = budget.percentUsed > 80 ? 'text-rose-400' : budget.percentUsed > 60 ? 'text-amber-400' : 'text-emerald-400';

    return (
        <div>
            <div className="flex items-center gap-3">
                <LiveBadge live={panel.live} />
                <span className="text-xs text-white/50">{timeRangeLabel}</span>
            </div>

            <SectionHeader title="ECS Cluster" meta="Deployment" open={open.cluster} onToggle={() => toggle('cluster')} />
            {open.cluster && <ClusterDetails panel={panel} />}

            <SectionHeader title="Capacity" meta={`${CAPACITY.length} metrics`} open={open.capacity} onToggle={() => toggle('capacity')} />
            {open.capacity && (
                <div className="mt-4 space-y-4">
                    {CAPACITY.map((def) => (
                        <MetricCard key={def.key} def={def} series={panel.series[def.key]} />
                    ))}
                </div>
            )}

            <SectionHeader title="Traffic" meta={`${TRAFFIC.length} metrics`} open={open.traffic} onToggle={() => toggle('traffic')} />
            {open.traffic && (
                <div className="mt-4 space-y-4">
                    {TRAFFIC.map((def) => (
                        <MetricCard key={def.key} def={def} series={panel.series[def.key]} />
                    ))}
                </div>
            )}

            <div className="mt-10 space-y-4">
                {stocknear ? (
                    <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-[11px] uppercase tracking-widest text-white/50">StockNear</p>
                        <p className="mt-1 text-sm text-white">Live monitoring enabled</p>
                    </article>
                ) : (
                    <article className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-4">
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold text-white">StockNear</h3>
                            <span className="rounded-full border border-amber-400/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                                In development
                            </span>
                        </div>
                        <p className="mt-2 text-sm text-white/60">Monitoring will appear here once the project is deployed.</p>
                    </article>
                )}

                <article className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div>
                        <p className="text-[11px] uppercase tracking-wide text-white/50">Certificate</p>
                        <p className={`mt-1 text-lg font-bold ${certTone}`}>{daysLeft} days</p>
                        <p className="text-[11px] text-white/50">until renewal</p>
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-wide text-white/50">Budget</p>
                        <p className={`mt-1 text-lg font-bold ${budgetTone}`}>{budget.percentUsed.toFixed(0)}%</p>
                        <p className="text-[11px] text-white/50">
                            ${budget.estimatedCharges} of ${budget.budget}
                        </p>
                    </div>
                </article>
            </div>
        </div>
    );
}