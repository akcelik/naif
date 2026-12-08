import type {
  NaifChartEvent,
  NaifChartPoint,
  NaifConfirmOptions,
  NaifCrumb,
  NaifDatagridColumn,
  NaifDatagridScope,
  NaifLedgerEntry,
  NaifStatus,
  NaifTabItem,
  NaifTimedSeries,
} from '@akcelik/naif';
import { naifCapacity } from '@akcelik/naif';

/*
 * Plate III's data (K-81): one host, HV-DC2-N03 in DC2.Prd.CL.01, and what
 * runs on it. Every figure is fixed: the times are local moments of the
 * book's day, as the time series and the ledger sections write them, so the
 * page drawn on the server is the page the browser takes over.
 */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const TiB = 1024 ** 4;

/** A local moment of the days around 2 December 2026. */
const at = (month: number, day: number, h: number, m: number, s = 0) =>
  new Date(2026, month - 1, day, h, m, s);

/** The book's "now": 16:40 on 2 December 2026, in the reader's time zone. */
export const NOW = at(12, 2, 16, 40);
/** ETL-PRD-01 and SQL-PRD-01 came over from HV-DC2-N01 in the morning. */
const ETL_IN = at(12, 2, 9, 5, 2).getTime();
const SQL_IN = at(12, 2, 9, 12, 30).getTime();
/** For the second figure: the host's last answer. */
export const LAST_SEEN = at(12, 2, 16, 5);

/** A repeatable wobble in 0..1, so the plate looks the same each time it opens. */
function wobble(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
/** Office hours: 0 at night, 1 at half past noon. */
const office = (h: number) => Math.max(0, Math.sin(((h - 7) / 11) * Math.PI));
const tenth = (v: number) => Math.round(v * 10) / 10;
/** A sample as this file makes them: a moment in ms, a value. */
type Sample = NaifChartPoint & { t: number; v: number };

/**
 * CPU and memory of the host, one sample every five minutes for a day.
 * Memory steps up twice when the two VMs arrive and stays past the
 * guardrail; CPU follows the office hours, with the nightly backup at two.
 * The last samples are what the capacity sheet reads.
 */
function usage(): { cpu: Sample[]; memory: Sample[] } {
  const cpu: Sample[] = [];
  const memory: Sample[] = [];
  const end = NOW.getTime();
  for (let t = end - DAY; t <= end; t += 5 * MIN) {
    const d = new Date(t);
    const h = d.getHours() + d.getMinutes() / 60;
    const i = Math.round(t / MIN);
    const moved = (t >= ETL_IN ? 8.3 : 0) + (t >= SQL_IN ? 16.7 : 0);
    const backup = h >= 1.9 && h < 2.6 ? 11 : 0;
    cpu.push({
      t,
      v: tenth(26 + 34 * office(h) + (wobble(i, 3) - 0.5) * 5 + backup + (t >= SQL_IN ? 5 : 0)),
    });
    memory.push({ t, v: tenth(48.6 + 1.4 * office(h) + (wobble(i, 4) - 0.5) * 0.8 + moved) });
  }
  return { cpu, memory };
}

const USAGE = usage();
export const USAGE_SERIES: NaifTimedSeries[] = [
  { name: 'Memory', points: USAGE.memory },
  { name: 'CPU', points: USAGE.cpu },
];
export const USAGE_EVENTS: NaifChartEvent[] = [
  { t: SQL_IN, label: 'SQL-PRD-01 moved in', status: 'note' },
];

/** The value a series had at the host's last answer. */
const seen = (points: Sample[]) =>
  points.reduce((last, p) => (p.t <= LAST_SEEN.getTime() ? p : last), points[0]).v;
/** For the second figure: after its last answer, only the last values it sent. */
const silent = (points: Sample[]): Sample[] => {
  const last = seen(points);
  return points.map((p) => (p.t > LAST_SEEN.getTime() ? { t: p.t, v: last } : p));
};
export const STALE_SERIES: NaifTimedSeries[] = [
  { name: 'Memory', points: silent(USAGE.memory) },
  { name: 'CPU', points: silent(USAGE.cpu) },
];
export const CPU_SEEN = seen(USAGE.cpu);
export const MEMORY_SEEN = seen(USAGE.memory);

/** In and out on Team 25G, bytes a second, every five minutes for a day. */
export const NETWORK_SERIES: NaifTimedSeries[] = (['In', 'Out'] as const).map((name, k) => ({
  name,
  points: Array.from({ length: 288 }, (_, i) => {
    const t = NOW.getTime() - (287 - i) * 5 * MIN;
    const d = new Date(t);
    const h = d.getHours() + d.getMinutes() / 60;
    const backup = k && h >= 1.9 && h < 2.6 ? 260 : 0;
    const mb = (k ? 38 : 84) * (0.3 + office(h)) + wobble(i, 60 + k) * (k ? 9 : 16) + backup;
    return { t, v: mb * 1024 ** 2 };
  }),
}));

// ── The host ────────────────────────────────────────────────────────────

export const TRAIL: NaifCrumb[] = [
  { label: 'DC2', href: '#makine' },
  { label: 'DC2.Prd.CL.01', href: '#makine' },
];

/** What the capacity sheet reads: the last samples, and the CSVs below. */
export const CPU_NOW = USAGE.cpu[USAGE.cpu.length - 1].v;
export const MEMORY_NOW = USAGE.memory[USAGE.memory.length - 1].v;
export const MEMORY_GB = 768;
export const MEMORY_USED_GB = Math.round((MEMORY_GB * MEMORY_NOW) / 100);
export const LOGICAL = 128;
export const VCPU = 80;
/** The guardrails are policy data (§9): the cluster's, here fixed. */
export const COMPUTE_GUARD = 70;
export const STORAGE_GUARD = 80;

// ── Virtual machines ────────────────────────────────────────────────────

export interface HostVm {
  id: string;
  name: string;
  state: 'Running' | 'Off';
  os: string;
  vcpu: number;
  cpu: number | null;
  memory: number;
  csv: string;
}

const L001 = 'DC2.CSV.Prd.Int.T01.L001';
const L002 = 'DC2.CSV.Prd.Int.T01.L002';
const INFRA = 'DC2.CSV.Prd.Infra';
const WS = 'Windows Server 2022';
const RHEL = 'RHEL 9.4';

const vm = (
  name: string,
  os: string,
  state: HostVm['state'],
  vcpu: number,
  cpu: number | null,
  memory: number,
  csv: string,
): HostVm => ({ id: name.toLowerCase(), name, os, state, vcpu, cpu, memory, csv });

/** Sixteen VMs, fourteen running: 80 vCPU and 560 GB between them. */
export const VMS: HostVm[] = [
  vm('SQL-PRD-01', WS, 'Running', 16, 71, 128, L001),
  vm('SQL-PRD-03', WS, 'Running', 8, 63, 128, L001),
  vm('ETL-PRD-01', WS, 'Running', 8, 76, 64, L001),
  vm('RPT-PRD-02', WS, 'Running', 4, 22, 32, L001),
  vm('CBS-APP-01', WS, 'Running', 8, 34, 32, L002),
  vm('CBS-APP-03', WS, 'Running', 8, 41, 32, L002),
  vm('API-PRD-02', RHEL, 'Running', 4, 27, 32, L002),
  vm('MQ-PRD-01', RHEL, 'Running', 4, 12, 16, L002),
  vm('WEB-PRD-04', WS, 'Running', 4, 18, 16, L002),
  vm('WEB-PRD-05', WS, 'Running', 4, 15, 16, L002),
  vm('BATCH-NGT-09', WS, 'Off', 4, null, 16, L002),
  vm('RPT-PRD-04', WS, 'Off', 4, null, 16, L002),
  vm('DC-INF-02', WS, 'Running', 2, 4, 8, INFRA),
  vm('MON-INF-01', RHEL, 'Running', 4, 9, 16, INFRA),
  vm('BKP-INF-01', WS, 'Running', 4, 11, 32, INFRA),
  vm('JUMP-ADM-03', WS, 'Running', 2, 3, 8, INFRA),
];
export const RUNNING = VMS.filter((v) => v.state === 'Running').length;

/** The five busiest, for the summary. */
export const BUSIEST: HostVm[] = [...VMS]
  .filter((v) => v.cpu !== null)
  .sort((a, b) => (b.cpu ?? 0) - (a.cpu ?? 0))
  .slice(0, 5);

export const BUSY_COLUMNS: NaifDatagridColumn<HostVm>[] = [
  { key: 'name', label: 'Name', strong: true },
  { key: 'vcpu', label: 'vCPU', numeric: true },
  { key: 'cpu', label: 'CPU', meter: true, threshold: COMPUTE_GUARD },
  { key: 'memory', label: 'Memory', numeric: true, unit: 'GB' },
];

export const VM_COLUMNS: NaifDatagridColumn<HostVm>[] = [
  { key: 'name', label: 'Name', strong: true, sortable: true },
  { key: 'state', label: 'State', sortable: true },
  { key: 'os', label: 'Operating system', sortable: true },
  { key: 'vcpu', label: 'vCPU', numeric: true, sortable: true },
  { key: 'cpu', label: 'CPU', meter: true, threshold: COMPUTE_GUARD, sortable: true },
  { key: 'memory', label: 'Memory', numeric: true, unit: 'GB', sortable: true },
  { key: 'csv', label: 'Storage', mono: true, sortable: true },
];

export const VM_SCOPES: NaifDatagridScope<HostVm>[] = [
  { id: 'all', label: 'All', count: VMS.length },
  {
    id: 'running',
    label: 'Running',
    count: RUNNING,
    predicate: (v) => v.state === 'Running',
  },
  {
    id: 'off',
    label: 'Off',
    count: VMS.length - RUNNING,
    predicate: (v) => v.state === 'Off',
  },
];

// ── Storage ─────────────────────────────────────────────────────────────

export interface HostCsv {
  id: string;
  name: string;
  state: string;
  owner: string;
  size: number;
  used: number;
  vms: number;
}

const csv = (name: string, owner: string, sizeTb: number, used: number): HostCsv => ({
  id: name.toLowerCase(),
  name,
  state: 'Online',
  owner,
  size: sizeTb * TiB,
  used,
  vms: VMS.filter((v) => v.csv === name).length,
});

/** The three CSVs its VMs live on; it owns the first. */
export const CSVS: HostCsv[] = [
  csv(L001, 'HV-DC2-N03', 8, 74),
  csv(L002, 'HV-DC2-N01', 8, 51),
  csv(INFRA, 'HV-DC2-N02', 4, 83),
];
const STORAGE_SIZE = CSVS.reduce((sum, c) => sum + c.size, 0);
const STORAGE_USED = CSVS.reduce((sum, c) => sum + (c.size * c.used) / 100, 0);
export const STORAGE_NOW = tenth((STORAGE_USED / STORAGE_SIZE) * 100);
export const STORAGE_USED_TB = tenth(STORAGE_USED / TiB);
export const STORAGE_SIZE_TB = tenth(STORAGE_SIZE / TiB);

export const CSV_COLUMNS: NaifDatagridColumn<HostCsv>[] = [
  { key: 'name', label: 'Volume', mono: true, sortable: true },
  { key: 'state', label: 'State' },
  { key: 'owner', label: 'Owner node', mono: true, sortable: true },
  {
    key: 'size',
    label: 'Size',
    numeric: true,
    sortable: true,
    format: (v) => naifCapacity(v as number),
  },
  { key: 'used', label: 'Used', meter: true, threshold: STORAGE_GUARD, sortable: true },
  { key: 'vms', label: 'VMs of this host', numeric: true, sortable: true },
];

// ── Network ─────────────────────────────────────────────────────────────

export interface HostNic {
  id: string;
  name: string;
  role: string;
  team: string | null;
  link: 'Up' | 'Disconnected';
  speed: number | null;
  mtu: number | null;
}

export const NICS: HostNic[] = [
  {
    id: 's1p1',
    name: 'SLOT1-P1',
    role: 'VM traffic',
    team: 'Team 25G',
    link: 'Up',
    speed: 25,
    mtu: 1500,
  },
  {
    id: 's1p2',
    name: 'SLOT1-P2',
    role: 'VM traffic',
    team: 'Team 25G',
    link: 'Up',
    speed: 25,
    mtu: 1500,
  },
  {
    id: 's2p1',
    name: 'SLOT2-P1',
    role: 'Live migration',
    team: 'LM-10G',
    link: 'Up',
    speed: 10,
    mtu: 9000,
  },
  {
    id: 's2p2',
    name: 'SLOT2-P2',
    role: 'Storage (SMB)',
    team: 'SMB-10G',
    link: 'Up',
    speed: 10,
    mtu: 9000,
  },
  { id: 'nic1', name: 'NIC1', role: 'Management', team: null, link: 'Up', speed: 1, mtu: 1500 },
  {
    id: 'nic2',
    name: 'NIC2',
    role: 'Not used',
    team: null,
    link: 'Disconnected',
    speed: null,
    mtu: null,
  },
];

export const NIC_COLUMNS: NaifDatagridColumn<HostNic>[] = [
  { key: 'name', label: 'Adapter', mono: true },
  { key: 'role', label: 'Role' },
  { key: 'team', label: 'Team', mono: true, emptyText: '—', emptyLabel: 'No team' },
  { key: 'link', label: 'Link' },
  { key: 'speed', label: 'Speed', numeric: true, unit: 'Gb/s', emptyText: '—' },
  { key: 'mtu', label: 'MTU', numeric: true, emptyText: '—' },
];

// ── Events ──────────────────────────────────────────────────────────────

/** Three days of HV-DC2-N03, newest first: a checkpoint running, one failed. */
export const HISTORY: NaifLedgerEntry[] = [
  {
    id: 'ckpt-rpt',
    at: at(12, 2, 16, 31, 40),
    event: 'Create checkpoint',
    object: 'RPT-PRD-02',
    initiator: 'ops-compute',
    state: 'running',
    progress: 40,
    duration: 500_000,
  },
  {
    id: 'ckpt-mon',
    at: at(12, 2, 14, 5, 12),
    event: 'Create checkpoint',
    object: 'MON-INF-01',
    initiator: 'svc-backup',
    state: 'failed',
    detail: 'The guest’s VSS writer did not answer within 60 s.',
    duration: 62_000,
  },
  {
    id: 'lm-sql',
    at: at(12, 2, 9, 12, 30),
    event: 'Live migration',
    object: 'SQL-PRD-01 HV-DC2-N01 → HV-DC2-N03',
    initiator: 'ops-compute',
    state: 'done',
    duration: 220_000,
  },
  {
    id: 'lm-etl',
    at: at(12, 2, 9, 5, 2),
    event: 'Live migration',
    object: 'ETL-PRD-01 HV-DC2-N01 → HV-DC2-N03',
    initiator: 'ops-compute',
    state: 'done',
    duration: 95_000,
  },
  {
    id: 'rescan',
    at: at(12, 2, 2, 10, 0),
    event: 'Storage rescan',
    object: INFRA,
    initiator: 'svc-orchestrator',
    state: 'done',
    duration: 4_100,
  },
  {
    id: 'stop-batch',
    at: at(12, 1, 22, 0, 4),
    event: 'Shut down VM',
    object: 'BATCH-NGT-09',
    initiator: 'scheduler',
    state: 'done',
    duration: 38_000,
  },
  {
    id: 'owner-l001',
    at: at(12, 1, 18, 44, 10),
    event: 'Move CSV ownership',
    object: `${L001} → HV-DC2-N03`,
    initiator: 'cluster',
    state: 'done',
    duration: 2_300,
  },
  {
    id: 'ic-check',
    at: at(12, 1, 11, 20, 0),
    event: 'Integration services check',
    object: '16 VMs',
    initiator: 'policy-engine',
    state: 'done',
    duration: 41_000,
  },
  {
    id: 'start-rpt4',
    at: at(11, 30, 15, 2, 51),
    event: 'Start VM',
    object: 'RPT-PRD-04',
    initiator: 'ops-compute',
    state: 'cancelled',
    detail: 'Cancelled by ops-compute before the VM started.',
    duration: 9_000,
  },
  {
    id: 'cau-scan',
    at: at(11, 30, 3, 0, 0),
    event: 'Update scan',
    object: 'HV-DC2-N03',
    initiator: 'svc-cau',
    state: 'done',
    duration: 372_000,
  },
];

/** What a row of the summary's recent events says of its state. */
export const SAID: Record<NaifLedgerEntry['state'], { status: NaifStatus; words: string }> = {
  running: { status: 'accent', words: 'Running' },
  done: { status: 'success', words: 'Succeeded' },
  failed: { status: 'critical', words: 'Failed' },
  cancelled: { status: 'neutral', words: 'Cancelled' },
};

export const FAILED = HISTORY.filter((e) => e.state === 'failed').length;

export const TABS: NaifTabItem[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'vms', label: 'Virtual machines', count: VMS.length },
  { id: 'storage', label: 'Storage', count: CSVS.length },
  { id: 'network', label: 'Network', count: NICS.length },
  {
    id: 'events',
    label: 'Events',
    count: FAILED,
    countStatus: 'critical',
    countLabel: `${FAILED} failed`,
  },
];

// ── Actions ─────────────────────────────────────────────────────────────

export const PAUSE: NaifConfirmOptions = {
  title: 'Pause HV-DC2-N03 and move its VMs?',
  message: `Its ${RUNNING} running virtual machines move to the other hosts of DC2.Prd.CL.01 by live migration. The host takes no new VMs until it is resumed.`,
  confirmLabel: `Pause and move ${RUNNING} VMs`,
  objects: [{ glyph: 'host', name: 'HV-DC2-N03', context: 'DC2.Prd.CL.01' }],
  description: 'Recorded in the audit log',
};

export const RESTART: NaifConfirmOptions = {
  title: 'Restart HV-DC2-N03?',
  message:
    'The host goes down for about ten minutes. VMs still on it are saved first and resumed after the restart.',
  confirmLabel: 'Restart host',
  tone: 'critical',
  objects: [{ glyph: 'host', name: 'HV-DC2-N03', context: 'DC2.Prd.CL.01' }],
  description: 'Recorded in the audit log',
};
