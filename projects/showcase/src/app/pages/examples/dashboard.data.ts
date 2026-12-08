/*
 * Plate I's data (K-81): one afternoon of two sites, four clusters. Fixed,
 * so the server draws what the browser draws: the book's "now" is 16:40 on
 * 2 December 2026, in the reader's time zone, as on the chart pages. At
 * 14:20 HV-DC2-N03 stopped answering; its VMs failed over to the other three
 * nodes of DC2.Prd.CL.01, whose memory crossed the guardrail at 14:31. The
 * collector of DC1.TnD.CL.01 has not answered since 16:05.
 */
import type {
  NaifBarItem,
  NaifChartEvent,
  NaifChartPoint,
  NaifLedgerEntry,
  NaifStatus,
  NaifStatusExtra,
  NaifTimedSeries,
} from '@akcelik/naif';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** A local moment of 2 December 2026, or of the day before. */
const at = (h: number, m: number, s = 0, day = 2) => new Date(2026, 11, day, h, m, s);

/** The book's "now". */
export const NOW = at(16, 40);
/** HV-DC2-N03 stops answering. */
export const LOST = at(14, 20);
/** The last good read of DC1.TnD.CL.01's collector. */
export const STALE = at(16, 5);

/** A repeatable wobble in 0..1, so the plate looks the same each time it opens. */
function wobble(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
/** Office hours: 0 at night, 1 at half past noon. */
const office = (h: number) => Math.max(0, Math.sin(((h - 7) / 11) * Math.PI));

/** One cluster's memory, a sample every five minutes for a day. */
function memory(name: string, salt: number, level: (h: number, t: number) => number) {
  const points: NaifChartPoint[] = [];
  const now = NOW.getTime();
  for (let t = now - DAY; t <= now; t += 5 * MIN) {
    const d = new Date(t);
    const h = d.getHours() + d.getMinutes() / 60;
    const v = level(h, t) + (wobble(Math.round(t / MIN), salt) - 0.5) * 1.4;
    points.push({ t, v: Math.round(v * 10) / 10 });
  }
  return { name, points };
}

/** The failed-over VMs fill the three nodes left: half of it in seven minutes. */
const failover = (t: number) =>
  t >= LOST.getTime() ? 17 * (1 - Math.exp(-(t - LOST.getTime()) / (10 * MIN))) : 0;

/** Memory of the three clusters still reporting; DC1.TnD.CL.01 is stale and not drawn. */
export const MEMORY: NaifTimedSeries[] = [
  memory('DC1.Prd.CL.01', 1, (h) => 55 + 11 * office(h)),
  memory('DC2.Prd.CL.01', 2, (h, t) => 56 + 8 * office(h) + failover(t)),
  memory('DC2.TnD.CL.01', 3, (h) => 44 + 10 * office(h)),
];

/** The latest sample of a cluster's memory, as its card shows it. */
const latest = (name: string) => {
  const points = MEMORY.find((s) => s.name === name)?.points ?? [];
  return Math.round(points[points.length - 1]?.v ?? 0);
};

export const EVENTS: NaifChartEvent[] = [{ t: LOST.getTime(), label: 'HV-DC2-N03 lost' }];

export interface Cluster {
  name: string;
  site: string;
  status: NaifStatus | NaifStatusExtra;
  statusText: string;
  hosts: number;
  /** Hosts answering, when not all are. */
  up?: number;
  vms: number;
  storage: number;
  cpu: number;
  memory: number;
  /** A line under the meters, when something is wrong. */
  note?: string;
  stale?: boolean;
}

export const CLUSTERS: Cluster[] = [
  {
    name: 'DC1.Prd.CL.01',
    site: 'DC1',
    status: 'success',
    statusText: 'Healthy',
    hosts: 8,
    vms: 214,
    storage: 58,
    cpu: 41,
    memory: latest('DC1.Prd.CL.01'),
  },
  {
    name: 'DC1.TnD.CL.01',
    site: 'DC1',
    status: 'unknown',
    statusText: 'Unknown',
    hosts: 6,
    vms: 162,
    storage: 44,
    cpu: 22,
    memory: 48,
    stale: true,
  },
  {
    name: 'DC2.Prd.CL.01',
    site: 'DC2',
    status: 'critical',
    statusText: 'Degraded',
    hosts: 4,
    up: 3,
    vms: 96,
    storage: 61,
    cpu: 64,
    memory: latest('DC2.Prd.CL.01'),
    note: 'HV-DC2-N03 not responding · N+1 lost',
  },
  {
    name: 'DC2.TnD.CL.01',
    site: 'DC2',
    status: 'success',
    statusText: 'Healthy',
    hosts: 4,
    vms: 75,
    storage: 39,
    cpu: 33,
    memory: latest('DC2.TnD.CL.01'),
  },
];

/** What each reporting cluster holds, in TB and cores, for the estate's sums. */
const SIZE: Record<string, { cores: number; memory: number; storage: number }> = {
  'DC1.Prd.CL.01': { cores: 256, memory: 4, storage: 32 },
  'DC2.Prd.CL.01': { cores: 96, memory: 1.5, storage: 16 },
  'DC2.TnD.CL.01': { cores: 128, memory: 2, storage: 14.5 },
};

/** The estate now, from the clusters that report: used and whole, and the share. */
function estate(of: (c: Cluster) => number, size: (s: (typeof SIZE)[string]) => number) {
  let used = 0;
  let whole = 0;
  for (const c of CLUSTERS) {
    const s = SIZE[c.name];
    if (!s || c.stale) continue;
    used += (size(s) * of(c)) / 100;
    whole += size(s);
  }
  return { used, whole, share: Math.round((used / whole) * 100) };
}

export const CAPACITY = {
  cpu: estate(
    (c) => c.cpu,
    (s) => s.cores,
  ),
  memory: estate(
    (c) => c.memory,
    (s) => s.memory,
  ),
  storage: estate(
    (c) => c.storage,
    (s) => s.storage,
  ),
};

/** The ten busiest VMs' CPU now, %: the failed-over SQL server tops it. */
export const BUSIEST: NaifBarItem[] = [
  { name: 'SQL-PRD-01', value: 91.4 },
  { name: 'CBS-APP-01', value: 78.2 },
  { name: 'RPT-PRD-02', value: 66.5 },
  { name: 'MQ-PRD-01', value: 54 },
  { name: 'CBS-APP-02', value: 47.3 },
  { name: 'BATCH-NGT-07', value: 38.9 },
  { name: 'WEB-PRD-03', value: 31.2 },
  { name: 'WEB-PRD-04', value: 24.6 },
  { name: 'FS-PRD-01', value: 19.8 },
  { name: 'MON-PRD-01', value: 12.3 },
];

export type Severity = 'critical' | 'warning';

export interface Alert {
  id: string;
  severity: Severity;
  what: string;
  object: string;
  since: Date;
}

export const ALERTS: Alert[] = [
  {
    id: 'host',
    severity: 'critical',
    what: 'Host not responding',
    object: 'HV-DC2-N03',
    since: LOST,
  },
  {
    id: 'heartbeat',
    severity: 'critical',
    what: 'Guest heartbeat lost',
    object: 'JUMP-ADM-02',
    since: at(15, 52),
  },
  {
    id: 'memory',
    severity: 'warning',
    what: 'Memory above the 70% guardrail',
    object: 'DC2.Prd.CL.01',
    since: at(14, 31),
  },
  {
    id: 'failover',
    severity: 'warning',
    what: 'Cannot lose another host (N+1)',
    object: 'DC2.Prd.CL.01',
    since: LOST,
  },
  {
    id: 'collector',
    severity: 'warning',
    what: 'Collector not answering',
    object: 'DC1.TnD.CL.01',
    since: STALE,
  },
];

/** The afternoon's work and the night before, newest first. */
export const ACTIVITY: NaifLedgerEntry[] = [
  {
    id: 'rebalance',
    at: at(16, 31, 12),
    event: 'Live migration',
    object: 'CBS-APP-02 → HV-DC2-N02',
    initiator: 'ops-compute',
    state: 'running',
    progress: 64,
    duration: 130_000,
  },
  {
    id: 'collector',
    at: at(16, 5, 40),
    event: 'Collector restart',
    object: 'DC1.TnD.CL.01',
    initiator: 'svc-monitor',
    state: 'failed',
    detail: 'WinRM did not answer within 30 s.',
    duration: 30_000,
  },
  {
    id: 'heartbeat',
    at: at(15, 52, 4),
    event: 'Guest restart',
    object: 'JUMP-ADM-02',
    initiator: 'policy-engine',
    state: 'failed',
    detail: 'The guest did not answer after the restart.',
    duration: 300_000,
  },
  {
    id: 'sql',
    at: at(14, 22, 5),
    event: 'VM failover',
    object: 'SQL-PRD-01 → HV-DC2-N01',
    initiator: 'cluster-service',
    state: 'done',
    duration: 48_000,
  },
  {
    id: 'cbs',
    at: at(14, 21, 47),
    event: 'VM failover',
    object: 'CBS-APP-01 → HV-DC2-N04',
    initiator: 'cluster-service',
    state: 'done',
    duration: 52_000,
  },
  {
    id: 'csv',
    at: at(14, 21, 30),
    event: 'CSV ownership move',
    object: 'DC2.CSV.Prd.Infra → HV-DC2-N01',
    initiator: 'cluster-service',
    state: 'done',
    duration: 1_200,
  },
  {
    id: 'backup',
    at: at(23, 0, 0, 1),
    event: 'Scheduled backup',
    object: 'DC2.Prd.CL.01',
    initiator: 'scheduler',
    state: 'done',
    detail: '96 virtual machines',
    duration: 3_960_000,
  },
];
