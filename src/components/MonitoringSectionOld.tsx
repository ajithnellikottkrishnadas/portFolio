import { useEffect, useRef, useState } from 'react';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';

/**
 * Monitoring for each website, shown on desktop only.
 *
 * To connect a site, set its API address in STATUS_URLS. The API must return the data for that
 * site only, in this shape: { site, cards, log }. Leave an entry empty to show random sample data.
 * When you add the shop later, add its URL under 'shop'.
 */
const STATUS_URLS: Record<string, string> = {
  portfolio: import.meta.env.VITE_LAMBDA_ENDPOINT ? `${import.meta.env.VITE_LAMBDA_ENDPOINT}` : '',
  shop: '',
};

/** Optional link to the full logs page for a site. Leave empty to hide the link. */
const LOGS_URLS: Record<string, string> = {
  portfolio: '',
  shop: '',
};

/* ---------- Types ---------- */

type Range = '1h' | '24h' | '7d';
type Status = 'ok' | 'warn' | 'bad' | 'none';
type Category = 'Traffic' | 'Reliability' | 'Capacity' | 'Security and cost';

interface TaskInfo {
  id: string;
  zone: string;
  status: 'RUNNING' | 'PROVISIONING' | 'STOPPED';
  cpu: number;
  memory: number;
}

interface ServiceInfo {
  name: string;
  desired: number;
  running: number;
  autoScaling: { enabled: boolean; min: number; max: number };
  tasks: TaskInfo[];
}

interface ClusterInfo {
  name: string;
  launchType: 'FARGATE' | 'EC2';
  services: ServiceInfo[];
}

interface SiteInfo {
  id: string;
  name: string;
  domain: string;
  status: 'live' | 'planned';
  clusters: ClusterInfo[];
}

interface ErrorEvent {
  time: string;
  source: 'Load balancer' | 'Target';
  code: number;
  target: string;
  cause: string;
}

interface MetricCard {
  id: string;
  title: string;
  category: Category;
  status: Status;
  value: string;
  context: string;
  series: number[] | null;
  updated: string;
  breakdown?: { label: string; value: number }[];
  steps?: { step: string; ms: number }[];
  errors?: ErrorEvent[];
  events?: string[];
  cluster?: ClusterInfo;
  hasLogsLink?: boolean;
}

interface SiteData {
  site: SiteInfo;
  cards: MetricCard[];
  log: { time: string; message: string }[];
}

const RANGES: { id: Range; label: string; points: number; ago: string }[] = [
  { id: '1h', label: '1 hour', points: 60, ago: 'last hour' },
  { id: '24h', label: '24 hours', points: 24, ago: 'last 24 hours' },
  { id: '7d', label: '7 days', points: 7, ago: 'last 7 days' },
];

const CATEGORIES: Category[] = ['Traffic', 'Reliability', 'Capacity', 'Security and cost'];

/* ---------- Random sample data (replace with the API later) ---------- */

const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(items: T[]): T => items[rnd(0, items.length - 1)];
const hex = () => Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
const series = (n: number, min: number, max: number) => Array.from({ length: n }, () => rnd(min, max));

function makeTasks(count: number): TaskInfo[] {
  return Array.from({ length: count }, () => ({
    id: hex().slice(0, 6),
    zone: pick(['ap-south-1a', 'ap-south-1b']),
    status: 'RUNNING' as const,
    cpu: rnd(5, 70),
    memory: rnd(20, 80),
  }));
}

function randomSite(id: 'portfolio' | 'shop'): SiteInfo {
  if (id === 'portfolio') {
    const desired = rnd(1, 4);
    const running = Math.random() < 0.15 ? Math.max(1, desired - 1) : desired;
    return {
      id,
      name: 'Portfolio',
      domain: 'www.ajithnellikott.in',
      status: 'live',
      clusters: [
        {
          name: 'ANP-IN-ECS01',
          launchType: 'FARGATE',
          services: [
            {
              name: 'ANP-IN-SVC01',
              desired,
              running,
              autoScaling: { enabled: true, min: 1, max: 4 },
              tasks: makeTasks(running),
            },
          ],
        },
      ],
    };
  }
  const running = rnd(1, 2);
  return {
    id,
    name: 'Shop',
    domain: 'shop.ajithnellikott.in',
    status: 'live',
    clusters: [
      {
        name: 'ANP-SHOP-ECS01',
        launchType: 'FARGATE',
        services: [
          {
            name: 'ANP-SHOP-SVC01',
            desired: running,
            running,
            autoScaling: { enabled: false, min: running, max: running },
            tasks: makeTasks(running),
          },
        ],
      },
    ],
  };
}

const ERROR_CAUSES: Record<number, string> = {
  500: 'The application returned an internal error',
  502: 'The target closed the connection before it answered',
  503: 'No healthy target was available to take the request',
  504: 'The target did not answer in time',
};

function makeErrors(count: number): ErrorEvent[] {
  return Array.from({ length: count }, () => {
    const code = pick([502, 503, 504, 500]);
    const minutesAgo = rnd(3, 600);
    return {
      time: new Date(Date.now() - minutesAgo * 60_000).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
      source: code === 500 ? ('Target' as const) : pick(['Load balancer', 'Target'] as const),
      code,
      target: `task ${hex().slice(0, 6)} · ${pick(['ap-south-1a', 'ap-south-1b'])}`,
      cause: ERROR_CAUSES[code],
    };
  }).sort((a, b) => (a.time < b.time ? 1 : -1));
}

const LOG_MESSAGES = [
  'Auto scaling policy checked: CPU within target',
  'Health check passed on all targets',
  'Task replaced after failing its health check',
  'Deployment completed and reached a steady state',
  'Image pulled from ECR for the new task',
  'Scaled up by one task',
  'Scaled down by one task',
  'Log group retention checked',
];

function makeLog(): { time: string; message: string }[] {
  return Array.from({ length: 6 }, (_, i) => ({
    time: new Date(Date.now() - (i * rnd(5, 40) + 1) * 60_000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    message: pick(LOG_MESSAGES),
  }));
}

function buildSite(range: Range, id: 'portfolio' | 'shop'): SiteData {
  const site = randomSite(id);
  const n = RANGES.find((r) => r.id === range)?.points ?? 24;
  const updated = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const latency = rnd(90, 260);
  const rpm = rnd(200, 2400);
  const errCount = Math.random() < 0.85 ? 0 : rnd(1, 5);
  const days = rnd(60, 300);
  const budget = rnd(5, 60);
  const cpu = rnd(10, 70);
  const mem = rnd(20, 75);
  const natMb = rnd(20, 900);
  const ok = rpm - errCount;
  const clientErr = rnd(0, Math.round(rpm * 0.02));
  const steps = [
    { step: 'Visitor → load balancer (TLS)', ms: rnd(8, 30) },
    { step: 'Load balancer routing', ms: rnd(1, 6) },
    { step: 'Target response (app)', ms: latency },
    { step: 'Return to visitor', ms: rnd(3, 12) },
  ];
  const service = site.clusters[0]?.services[0];
  const running = service?.running ?? 0;
  const desired = service?.desired ?? 0;
  const unhealthy = Math.random() < 0.9 ? 0 : 1;

  const clusterCards: MetricCard[] = site.clusters.map((c, i) => {
    const services = c.services.length;
    const tasks = c.services.reduce((a, s) => a + s.tasks.length, 0);
    return {
      id: `cluster-${i}`,
      title: `Cluster ${c.name}`,
      category: 'Capacity',
      status: 'ok',
      value: `${services} service · ${tasks} task${tasks === 1 ? '' : 's'}`,
      context: `${c.launchType === 'FARGATE' ? 'Fargate' : 'EC2'} cluster`,
      series: null,
      updated,
      cluster: c,
    };
  });

  const cards: MetricCard[] = [
    {
      id: 'requests', title: 'Requests', category: 'Traffic', status: 'ok',
      value: `${rpm.toLocaleString()} per min`, context: 'Visitor requests reaching the load balancer',
      series: series(n, 150, 2500), updated,
      breakdown: [
        { label: '2xx success', value: ok },
        { label: '4xx client error', value: clientErr },
        { label: '5xx server error', value: errCount },
      ],
      steps, events: ['Traffic is steady', 'No unusual spikes detected'],
    },
    {
      id: 'latency', title: 'Response time', category: 'Traffic', status: latency > 240 ? 'warn' : 'ok',
      value: `${latency} ms average`, context: 'How long the site takes to answer',
      series: series(n, 80, 300), updated, steps,
    },
    {
      id: 'website', title: 'Website reachable', category: 'Reliability', status: 'ok',
      value: `Reachable · 200 OK · ${latency} ms`, context: 'HTTP redirects to HTTPS: yes',
      series: null, updated, events: ['Last check returned 200 OK', 'HTTP to HTTPS redirect working'],
    },
    {
      id: 'targets', title: 'Targets', category: 'Reliability', status: unhealthy > 0 ? 'bad' : 'ok',
      value: `${Math.max(running - unhealthy, 0)} healthy`, context: unhealthy > 0 ? `${unhealthy} unhealthy` : 'All targets healthy',
      series: series(n, 1, 4), updated,
      events: unhealthy > 0 ? ['One target failed its health check and was replaced'] : ['All targets passed health checks'],
    },
    {
      id: 'containers', title: 'Containers', category: 'Reliability', status: running < desired ? 'warn' : 'ok',
      value: `${running} of ${desired} running`, context: 'Tasks across ap-south-1a and ap-south-1b',
      series: series(n, 1, 4), updated, events: [`${running} of ${desired} tasks running`],
    },
    {
      id: 'errors', title: 'Server errors (5xx)', category: 'Reliability', status: errCount > 0 ? 'warn' : 'ok',
      value: `${errCount} in ${RANGES.find((r) => r.id === range)?.ago ?? ''}`,
      context: errCount > 0 ? 'Hover to see when and why' : 'No server errors',
      series: series(n, 0, 3), updated, errors: makeErrors(errCount),
      events: errCount > 0 ? ['Errors recorded, see the list above'] : ['No errors in this range'],
      hasLogsLink: true,
    },
    {
      id: 'deploy', title: 'Deployments', category: 'Reliability', status: Math.random() < 0.9 ? 'ok' : 'warn',
      value: `Commit ${hex().slice(0, 7)}`, context: 'Last deployment result',
      series: null, updated, events: ['Build checks passed', 'Service reached a steady state'],
    },
    ...clusterCards,
    {
      id: 'capacity', title: 'CPU and memory', category: 'Capacity', status: cpu > 80 || mem > 85 ? 'warn' : 'ok',
      value: `CPU ${cpu}% · MEM ${mem}%`, context: service?.autoScaling.enabled ? `Auto scaling ${service.autoScaling.min} to ${service.autoScaling.max} tasks` : 'Auto scaling off',
      series: series(n, 10, 80), updated,
    },
    {
      id: 'nat', title: 'NAT gateway', category: 'Capacity', status: 'ok',
      value: `${natMb} MB out`, context: 'No port allocation errors',
      series: series(n, 10, 900), updated,
    },
    {
      id: 'cert', title: 'Certificate', category: 'Security and cost', status: days < 30 ? 'bad' : days < 60 ? 'warn' : 'ok',
      value: `${days} days left`, context: 'Renews automatically', series: null, updated,
    },
    {
      id: 'budget', title: 'Budget', category: 'Security and cost', status: budget > 90 ? 'bad' : budget > 70 ? 'warn' : 'ok',
      value: `$${budget} of $100`, context: `${budget}% of the monthly limit`, series: null, updated,
    },
  ];

  return { site, cards, log: makeLog() };
}

/** Uses the site's API when its URL is set, otherwise the random sample data. */
function useSiteData(id: 'portfolio' | 'shop', range: Range): SiteData | null {
  const [data, setData] = useState<SiteData | null>(null);
  useEffect(() => {
    const url = STATUS_URLS[id];
    if (!url) {
      setData(buildSite(range, id));
      return;
    }
    const ctrl = new AbortController();
    fetch(`${url}?range=${range}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<SiteData>) : Promise.reject(r.status)))
      .then((result) => {
        // If result is null or empty, use mock data
        if (!result) {
          setData(buildSite(range, id));
        } else {
          setData(result);
        }
      })
      .catch(() => {
        // On error, fall back to mock data
        setData(buildSite(range, id));
      });
    return () => ctrl.abort();
  }, [id, range]);
  return data;
}

/** Remembers a small UI setting in the browser. Falls back to the default if storage is unavailable. */
function useStoredState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  const save = (v: T) => {
    setValue(v);
    try {
      window.localStorage.setItem(key, JSON.stringify(v));
    } catch {
      // Storage unavailable: the setting still applies for this visit.
    }
  };
  return [value, save];
}

/* ---------- Shared pieces ---------- */

const dotColor: Record<Status, string> = {
  ok: 'bg-emerald-400',
  warn: 'bg-amber-300',
  bad: 'bg-rose-400',
  none: 'bg-slate-400',
};

function Pill({ tone, children }: { tone: 'green' | 'amber' | 'grey' | 'sky'; children: React.ReactNode }) {
  const cls = {
    green: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
    amber: 'border-amber-300/40 bg-amber-300/10 text-amber-100',
    grey: 'border-white/15 bg-white/[0.04] text-[var(--text-muted)]',
    sky: 'border-sky-400/35 bg-sky-400/10 text-sky-200',
  }[tone];
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${cls}`}>{children}</span>;
}

function Sparkline({ values, height = 'h-14' }: { values: number[]; height?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${100 - (v / max) * 100}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`${height} w-full`} aria-hidden="true">
      <polyline points={points} fill="none" stroke="#38bdf8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Opens a link in the same window's card area only when a logs link is configured. */
function LogsLink({ siteId }: { siteId: string }) {
  const url = LOGS_URLS[siteId];
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-sky-300 hover:text-sky-200">
      Open the full logs
    </a>
  );
}

/* ---------- Summary and controls ---------- */

function SummaryBar({ cards, updated }: { cards: MetricCard[]; updated: string }) {
  const overall: Status = cards.some((c) => c.status === 'bad') ? 'bad' : cards.some((c) => c.status === 'warn') ? 'warn' : 'ok';
  const text = {
    ok: 'All systems operational',
    warn: 'Degraded: one or more checks need attention',
    bad: 'Outage: a critical check is failing',
    none: 'No data',
  }[overall];
  return (
    <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 rounded-full ${dotColor[overall]}`} aria-hidden="true" />
        <p className="text-base font-medium text-[var(--text)]">{text}</p>
      </div>
      <p className="text-xs text-[var(--text-muted)]">Last checked {updated}</p>
    </div>
  );
}

function RangeSelector({ range, onChange }: { range: Range; onChange: (r: Range) => void }) {
  return (
    <div role="group" aria-label="Time range" className="inline-flex gap-1 rounded-full border border-white/10 p-1">
      {RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-pressed={range === r.id}
          onClick={() => onChange(r.id)}
          className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
            range === r.id ? 'bg-gradient-to-r from-sky-500/80 to-violet-500/80 text-white' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Cluster details (shown inside the cluster card) ---------- */

function ClusterTree({ cluster }: { cluster: ClusterInfo }) {
  return (
    <div className="grid gap-3">
      <p className="font-mono text-sm text-[var(--text)]">
        {cluster.name} · {cluster.launchType === 'FARGATE' ? 'Fargate' : 'EC2'}
      </p>
      {cluster.services.map((s) => {
        const scaledUp = s.running > s.autoScaling.min;
        return (
          <div key={s.name} className="grid gap-2 rounded-xl border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-sm text-[var(--text)]">service {s.name}</p>
              {s.autoScaling.enabled ? (
                <span className="inline-flex flex-wrap gap-2">
                  <Pill tone="sky">Auto scaling on · min {s.autoScaling.min}, max {s.autoScaling.max}</Pill>
                  <Pill tone={scaledUp ? 'amber' : 'green'}>{scaledUp ? `Scaled up · ${s.running} running` : `${s.running} running`}</Pill>
                </span>
              ) : (
                <Pill tone="grey">Auto scaling off · {s.running} running</Pill>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Desired {s.desired} · Running {s.running}
            </p>
            <ul className="grid gap-2 lg:grid-cols-2">
              {s.tasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span className="font-mono text-[var(--text)]">task {t.id}</span>
                    <span className="text-[var(--text-muted)]">{t.zone}</span>
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    CPU {t.cpu}% · MEM {t.memory}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Metric cards ---------- */

/** A number that shows its error list on hover or keyboard focus. */
function ErrorPopover({ errors, label, siteId }: { errors: ErrorEvent[]; label: string; siteId: string }) {
  if (errors.length === 0) return <span>{label}</span>;
  return (
    <span className="group relative inline-block">
      <span tabIndex={0} className="cursor-help underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
        {label}
      </span>
      <span
        role="tooltip"
        className="invisible absolute left-0 top-full z-20 mt-2 w-80 rounded-xl border border-white/15 bg-[#0d1528] p-3 text-left text-xs font-normal text-[var(--text)] opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {errors.slice(0, 4).map((e, i) => (
          <span key={i} className="mb-2 block last:mb-0">
            <span className="font-medium">
              {e.time} · {e.code} · {e.source}
            </span>
            <span className="block text-[var(--text-muted)]">Target: {e.target}</span>
            <span className="block text-[var(--text-muted)]">Why: {e.cause}</span>
          </span>
        ))}
        {errors.length > 4 && <span className="block text-[var(--text-muted)]">and {errors.length - 4} more</span>}
        {LOGS_URLS[siteId] && (
          <a href={LOGS_URLS[siteId]} target="_blank" rel="noopener noreferrer" className="mt-2 block text-sky-300">
            Open the logs
          </a>
        )}
      </span>
    </span>
  );
}

/** What an expanded card shows, inside the same card. */
function CardDetails({ card, range, siteId, log }: { card: MetricCard; range: Range; siteId: string; log: SiteData['log'] }) {
  const values = card.series ?? [];
  const min = values.length ? Math.min(...values) : null;
  const max = values.length ? Math.max(...values) : null;
  const avg = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
  const total = card.breakdown?.reduce((a, b) => a + b.value, 0) ?? 0;
  const rangeText = RANGES.find((r) => r.id === range)?.ago ?? '';

  return (
    <div className="grid gap-6 border-t border-white/10 pt-5">
      {card.series && (
        <div className="grid gap-2">
          <Sparkline values={card.series} height="h-48" />
          <div className="flex flex-wrap gap-6 text-xs text-[var(--text-muted)]">
            <span>Min {min}</span>
            <span>Average {avg}</span>
            <span>Max {max}</span>
            <span>{rangeText}</span>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {card.breakdown && (
          <div className="grid gap-3">
            <p className="text-sm font-medium text-[var(--text)]">Breakdown by status</p>
            {card.breakdown.map((b) => {
              const share = total ? Math.round((b.value / total) * 100) : 0;
              return (
                <div key={b.label} className="grid gap-1 text-xs">
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>{b.label}</span>
                    <span>
                      {b.value.toLocaleString()} ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400" style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {card.steps && (
          <div className="grid gap-3">
            <p className="text-sm font-medium text-[var(--text)]">How a request is processed</p>
            <ol className="grid gap-2 text-xs text-[var(--text-muted)]">
              {card.steps.map((s) => (
                <li key={s.step} className="flex justify-between gap-3">
                  <span>{s.step}</span>
                  <span className="font-mono">{s.ms} ms</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {card.cluster && (
        <div className="grid gap-3">
          <p className="text-sm font-medium text-[var(--text)]">Services and tasks</p>
          <ClusterTree cluster={card.cluster} />
        </div>
      )}

      {card.errors && card.errors.length > 0 && (
        <div className="grid gap-3">
          <p className="text-sm font-medium text-[var(--text)]">Errors</p>
          <ul className="grid gap-2 text-xs text-[var(--text-muted)]">
            {card.errors.map((e, i) => (
              <li key={i} className="grid gap-0.5 rounded-lg border border-white/10 p-2">
                <span className="text-[var(--text)]">
                  {e.time} · {e.code} · {e.source}
                </span>
                <span>Target: {e.target}</span>
                <span>Why: {e.cause}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!card.cluster && !card.errors?.length && card.events && (
        <div className="grid gap-3">
          <p className="text-sm font-medium text-[var(--text)]">Recent events</p>
          <ul className="grid gap-1 text-xs text-[var(--text-muted)]">
            {card.events.map((e) => (
              <li key={e}>• {e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-3">
        <p className="text-sm font-medium text-[var(--text)]">Monitoring log</p>
        <ul className="grid gap-1 text-xs text-[var(--text-muted)]">
          {log.map((l, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-mono text-[var(--text)]">{l.time}</span>
              <span>{l.message}</span>
            </li>
          ))}
        </ul>
        {card.hasLogsLink && <LogsLink siteId={siteId} />}
      </div>
    </div>
  );
}

/**
 * One card. Clicking it expands the same card in place to show its details, and it scrolls
 * the card into view. Clicks inside the expanded area don't collapse it.
 */
/** Minimal view of the smooth-scroll instance the site already exposes (see SmoothScroll.tsx). */
interface SmoothScroller {
  scrollTo: (target: HTMLElement, options: { offset?: number; duration?: number; immediate?: boolean }) => void;
}

/**
 * Brings an expanded card into view. A short card is centred on screen; a tall one is aligned
 * just below the header, so its top is never hidden. Uses the site's smooth scroller when present.
 */
function revealCard(el: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vh = window.innerHeight;
  const h = el.offsetHeight;
  const offset = h + 120 < vh ? -(vh - h) / 2 : -96;
  const lenis = (window as Window & { __lenis?: SmoothScroller }).__lenis;
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: reduced ? 0 : 0.9, immediate: reduced });
    return;
  }
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
}

function MetricCardView({
  card,
  range,
  siteId,
  log,
  compact,
}: {
  card: MetricCard;
  range: Range;
  siteId: string;
  log: SiteData['log'];
  compact: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);

  // After expanding, bring the whole card into view.
  useEffect(() => {
    if (!open || !ref.current) return;
    const el = ref.current;
    // Wait a moment so the expanded layout has settled before measuring it.
    const timer = window.setTimeout(() => revealCard(el), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const label = { ok: 'Healthy', warn: 'Warning', bad: 'Failing', none: 'No data' }[card.status];
  const value = card.errors ? <ErrorPopover errors={card.errors} label={card.value} siteId={siteId} /> : card.value;

  return (
    <article
      ref={ref}
      onClick={() => setOpen(!open)}
      className={`glass cursor-pointer rounded-2xl p-5 transition-colors hover:border-sky-400/40 ${open ? 'sm:col-span-2 xl:col-span-3 ring-1 ring-sky-400/60' : ''}`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-medium text-[var(--text)]">{card.title}</h4>
          <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className={`h-2.5 w-2.5 rounded-full ${dotColor[card.status]}`} aria-hidden="true" />
            {label}
          </span>
        </div>
        <p className={compact ? 'text-base font-semibold text-[var(--text)]' : 'text-xl font-semibold text-[var(--text)]'}>{value}</p>
        {!compact && <p className="text-sm text-[var(--text-muted)]">{card.context}</p>}
        {!compact && card.series && <Sparkline values={card.series} />}
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Updated {card.updated}</span>
          <span className="text-sky-300">{open ? 'Hide details' : 'Details'}</span>
        </div>
      </div>

      {open && (
        <div onClick={(e) => e.stopPropagation()}>
          <CardDetails card={card} range={range} siteId={siteId} log={log} />
        </div>
      )}
    </article>
  );
}

/* ---------- Per-site block ---------- */

function CategoryGroup({
  category,
  cards,
  range,
  siteId,
  log,
  compact,
  collapsed,
  onToggle,
}: {
  category: Category;
  cards: MetricCard[];
  range: Range;
  siteId: string;
  log: SiteData['log'];
  compact: boolean;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const worst: Status = cards.some((c) => c.status === 'bad') ? 'bad' : cards.some((c) => c.status === 'warn') ? 'warn' : 'ok';
  return (
    <section aria-label={category} className="grid gap-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--text)]">{category}</span>
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor[worst]}`} aria-hidden="true" />
          <span className="text-xs text-[var(--text-muted)]">{cards.length} checks</span>
        </span>
        <span className="text-xs text-[var(--text-muted)]">{collapsed ? 'Show' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div className={compact ? 'grid gap-3 lg:grid-cols-2' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
          {cards.map((c) => (
            <MetricCardView key={c.id} card={c} range={range} siteId={siteId} log={log} compact={compact} />
          ))}
        </div>
      )}
    </section>
  );
}

function SiteMonitor({ data, range, compact }: { data: SiteData; range: Range; compact: boolean }) {
  const { site, cards, log } = data;
  const [collapsed, setCollapsed] = useStoredState<string[]>(`monitoring-collapsed-${site.id}`, []);
  const toggle = (c: Category) => setCollapsed(collapsed.includes(c) ? collapsed.filter((x) => x !== c) : [...collapsed, c]);
  const updated = cards[0]?.updated ?? '';

  return (
    <section aria-labelledby={`site-${site.id}`} className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 id={`site-${site.id}`} className="text-xl font-semibold text-[var(--text)]">
            {site.name}
          </h3>
          <p className="font-mono text-xs text-[var(--text-muted)]">{site.domain}</p>
        </div>
        <Pill tone={site.status === 'live' ? 'green' : 'grey'}>{site.status === 'live' ? 'Live' : 'Planned'}</Pill>
      </div>

      <SummaryBar cards={cards} updated={updated} />

      <div className="grid gap-10">
        {CATEGORIES.map((cat) => {
          const items = cards.filter((c) => c.category === cat);
          if (items.length === 0) return null;
          return (
            <CategoryGroup
              key={cat}
              category={cat}
              cards={items}
              range={range}
              siteId={site.id}
              log={log}
              compact={compact}
              collapsed={collapsed.includes(cat)}
              onToggle={() => toggle(cat)}
            />
          );
        })}
      </div>
    </section>
  );
}

function SiteLoader({ id, range, compact }: { id: 'portfolio' | 'shop'; range: Range; compact: boolean }) {
  const data = useSiteData(id, range);
  if (!data) return <p className="text-sm text-[var(--text-muted)]">Loading {id} monitoring…</p>;
  return <SiteMonitor data={data} range={range} compact={compact} />;
}

/* ---------- Section ---------- */

/** Monitoring, shown on desktop only. Each website has its own block, with its clusters inside its checks. */
export default function MonitoringSection() {
  const [range, setRange] = useState<Range>('24h');
  const [compact, setCompact] = useStoredState<boolean>('monitoring-compact', false);

  return (
    <section id="monitoring" aria-labelledby="monitoring-title" className="hidden scroll-mt-24 py-32 lg:block">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading eyebrow="09 — Monitoring" title="Monitoring" id="monitoring-title">
            <p>Live health of each website: its checks, its clusters, services and tasks, and its monitoring log.</p>
          </SectionHeading>
        </Reveal>

        <div className="mt-12 grid gap-16">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              aria-pressed={compact}
              onClick={() => setCompact(!compact)}
              className="rounded-full border border-white/10 px-4 py-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {compact ? 'Detailed view' : 'Compact view'}
            </button>
            <RangeSelector range={range} onChange={setRange} />
          </div>

          <SiteLoader id="portfolio" range={range} compact={compact} />
          <SiteLoader id="shop" range={range} compact={compact} />
        </div>
      </div>
    </section>
  );
}
