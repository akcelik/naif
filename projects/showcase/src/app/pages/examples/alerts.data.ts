/**
 * The alerts of plate IV (K-81): an afternoon in DC2 after a node went down,
 * and what was still open from the days before. Example data, fixed: the
 * times are wall-clock strings against a fixed "now", so the page drawn on
 * the server is the page the browser draws.
 */

/** How bad an alert is: the three words of the console. */
export type AlertSeverity = 'critical' | 'watch' | 'info';

/** What raised it — the filter's sources. */
export type AlertSource = 'cluster' | 'host' | 'vm' | 'storage' | 'backup';

export interface ConsoleAlert {
  id: string;
  severity: AlertSeverity;
  /** What is wrong, in a few words. */
  title: string;
  /** The object it is about. */
  object: string;
  source: AlertSource;
  /** Where the object stands: its cluster, its host or its datacenter. */
  place: string;
  /** The rule that raised it. */
  rule: string;
  /** Wall-clock times, `YYYY-MM-DDTHH:mm`, in the user's zone. */
  firstSeen: string;
  lastSeen: string;
  /** How many times the rule fired. */
  count: number;
  /** What happened, what it affects, what can be done. */
  what: string;
  /** The lines that raised it. */
  evidence: string;
  /** Who acknowledged it, and when. */
  acked?: { by: string; at: string };
}

/** The console's "now". */
export const NOW = '2026-12-04T14:32';

const lines = (...xs: string[]) => xs.join('\n');

export const ALERTS: readonly ConsoleAlert[] = [
  {
    id: 'AL-3107',
    severity: 'critical',
    title: 'Node not responding',
    object: 'HV-DC2-N03',
    source: 'host',
    place: 'DC2.Prd.CL.01',
    rule: 'cluster.node.heartbeat',
    firstSeen: '2026-12-04T14:20',
    lastSeen: '2026-12-04T14:31',
    count: 12,
    what: 'HV-DC2-N03 stopped answering the cluster heartbeat at 14:20 and left the active membership. Its nine VMs restarted on HV-DC2-N01 and N02 within five minutes. Check the node’s power and management network before it rejoins.',
    evidence: lines(
      '14:19:58 INFO  heartbeat from HV-DC2-N03: 1.1 ms',
      '14:20:03 WARN  heartbeat from HV-DC2-N03 missed (1 of 5)',
      '14:20:08 WARN  heartbeat from HV-DC2-N03 missed (3 of 5)',
      '14:20:13 ERROR HV-DC2-N03 left the active membership',
      '14:20:14 INFO  9 roles move to HV-DC2-N01, HV-DC2-N02',
      '14:31:02 ERROR HV-DC2-N03 still silent on ICMP and WinRM',
    ),
  },
  {
    id: 'AL-3108',
    severity: 'critical',
    title: 'N+1 capacity lost',
    object: 'DC2.Prd.CL.01',
    source: 'cluster',
    place: 'DC2',
    rule: 'cluster.capacity.n1',
    firstSeen: '2026-12-04T14:21',
    lastSeen: '2026-12-04T14:31',
    count: 11,
    what: 'With HV-DC2-N03 down the cluster runs on three nodes at 81% of their memory. If one more node fails, 14 VMs cannot restart anywhere. Bring HV-DC2-N03 back, or stop the batch VMs until it returns.',
    evidence: lines(
      '14:21:00 INFO  DC2.Prd.CL.01: 3 of 4 nodes up',
      '14:21:00 ERROR one more failure needs 118% of the memory left',
      '14:21:00 ERROR 14 VMs would not restart',
      '14:31:00 ERROR DC2.Prd.CL.01: 3 of 4 nodes up, memory 81%',
    ),
  },
  {
    id: 'AL-3104',
    severity: 'critical',
    title: 'Volume free space below 5%',
    object: 'DC2.CSV.Prd.Infra',
    source: 'storage',
    place: 'DC2.Prd.CL.01',
    rule: 'csv.free.percent',
    firstSeen: '2026-12-04T13:05',
    lastSeen: '2026-12-04T14:30',
    count: 18,
    what: 'DC2.CSV.Prd.Infra has 3.9% free: 59.9 GB of 1.50 TB. Below 2% new checkpoints fail and dynamic disks stop growing; 12 VMs keep their disks here. Merge old checkpoints or move a disk to another volume.',
    evidence: lines(
      '13:05:00 WARN  free 4.9% (75.3 GB), below 5%',
      '13:40:00 WARN  free 4.5% (69.1 GB)',
      '14:10:00 ERROR free 4.1% (63.0 GB), falling 11 GB an hour',
      '14:30:00 ERROR free 3.9% (59.9 GB), 2% in about 2 h 40 min',
    ),
  },
  {
    id: 'AL-3098',
    severity: 'critical',
    title: 'Backup failed twice',
    object: 'SQL-PRD-01',
    source: 'backup',
    place: 'HV-DC2-N01',
    rule: 'backup.job.failed',
    firstSeen: '2026-12-04T02:10',
    lastSeen: '2026-12-04T04:10',
    count: 2,
    what: 'The nightly backup of SQL-PRD-01 failed at 02:10 and its retry at 04:10: the SQL Server VSS writer did not answer in 600 s. The last good restore point is from Dec 3, 02:14; the next run is at 02:00 tonight.',
    evidence: lines(
      '02:00:04 INFO  nightly-sql: SQL-PRD-01 started',
      '02:10:05 ERROR VSS writer SqlServerWriter timed out (600 s)',
      '02:10:06 ERROR nightly-sql: failed, retry at 04:00',
      '04:00:03 INFO  nightly-sql: retry 1 started',
      '04:10:04 ERROR VSS writer SqlServerWriter timed out (600 s)',
      '04:10:05 ERROR nightly-sql: failed, no retries left',
    ),
    acked: { by: 'ops-backup', at: '2026-12-04T08:05' },
  },
  {
    id: 'AL-3110',
    severity: 'watch',
    title: 'Host CPU above 85%',
    object: 'HV-DC2-N01',
    source: 'host',
    place: 'DC2.Prd.CL.01',
    rule: 'host.cpu.percent',
    firstSeen: '2026-12-04T14:24',
    lastSeen: '2026-12-04T14:31',
    count: 7,
    what: 'HV-DC2-N01 took four of the VMs that left HV-DC2-N03 and has run above 85% CPU since 14:24. Its guests may answer more slowly; the load eases when HV-DC2-N03 returns.',
    evidence: lines(
      '14:22:00 INFO  CPU 58%',
      '14:24:00 WARN  CPU 87%, above 85%; 4 VMs added',
      '14:28:00 WARN  CPU 91%',
      '14:31:00 WARN  CPU 88%',
    ),
  },
  {
    id: 'AL-3109',
    severity: 'watch',
    title: 'Redirected I/O',
    object: 'DC2.CSV.Prd.Infra',
    source: 'storage',
    place: 'DC2.Prd.CL.01',
    rule: 'csv.io.redirected',
    firstSeen: '2026-12-04T14:22',
    lastSeen: '2026-12-04T14:30',
    count: 9,
    what: 'HV-DC2-N02 reaches DC2.CSV.Prd.Infra over the network through the coordinator node, not by its own storage path. The volume is online; disk I/O of the VMs on HV-DC2-N02 is slower until the path returns.',
    evidence: lines(
      '14:21:48 INFO  coordinator moved to HV-DC2-N01',
      '14:22:10 WARN  HV-DC2-N02: redirected access (block)',
      '14:26:10 WARN  HV-DC2-N02: storage path 2 of 2 down',
      '14:30:10 WARN  HV-DC2-N02: still redirected',
    ),
  },
  {
    id: 'AL-3106',
    severity: 'watch',
    title: 'Guest memory above 90%',
    object: 'MQ-PRD-01',
    source: 'vm',
    place: 'HV-DC2-N02',
    rule: 'vm.memory.demand',
    firstSeen: '2026-12-04T13:58',
    lastSeen: '2026-12-04T14:28',
    count: 4,
    what: 'MQ-PRD-01 has asked for more than 90% of its 32 GB for half an hour, and dynamic memory is at its maximum. Its queues may slow down; raise the maximum at its next restart.',
    evidence: lines(
      '13:58:00 WARN  demand 29.4 GB of 32 GB (92%)',
      '14:08:00 WARN  demand 29.9 GB (93%)',
      '14:18:00 WARN  demand 30.1 GB (94%)',
      '14:28:00 WARN  demand 29.7 GB (93%)',
    ),
  },
  {
    id: 'AL-3100',
    severity: 'watch',
    title: 'Clock drift above 2 s',
    object: 'BATCH-NGT-07',
    source: 'vm',
    place: 'HV-DC2-N04',
    rule: 'vm.time.drift',
    firstSeen: '2026-12-04T06:12',
    lastSeen: '2026-12-04T14:12',
    count: 9,
    what: 'The clock of BATCH-NGT-07 runs 2.6 s ahead of its host. The nightly jobs it starts may sort out of order in the logs; turn the guest’s time sync back on.',
    evidence: lines(
      '06:12:00 WARN  clock +2.1 s against HV-DC2-N04',
      '10:12:00 WARN  clock +2.4 s',
      '14:12:00 WARN  clock +2.6 s; time sync off in the guest',
    ),
  },
  {
    id: 'AL-3103',
    severity: 'watch',
    title: 'Disk latency above 40 ms',
    object: 'CBS-APP-01',
    source: 'vm',
    place: 'HV-DC2-N02',
    rule: 'vm.disk.latency',
    firstSeen: '2026-12-04T12:40',
    lastSeen: '2026-12-04T14:05',
    count: 6,
    what: 'Reads on the data disk of CBS-APP-01 took up to 55 ms, against 40 ms. The disk sits on DC2.CSV.Prd.Infra, which is nearly full; the two may have one cause.',
    evidence: lines(
      '12:40:00 WARN  disk 1 reads 43 ms, above 40 ms',
      '13:15:00 WARN  disk 1 reads 55 ms',
      '13:50:00 WARN  disk 1 reads 47 ms',
      '14:05:00 WARN  disk 1 reads 41 ms',
      '14:20:00 INFO  disk 1 reads 28 ms',
    ),
  },
  {
    id: 'AL-3094',
    severity: 'watch',
    title: 'Checkpoint older than 30 days',
    object: 'JUMP-ADM-02',
    source: 'vm',
    place: 'HV-DC2-N04',
    rule: 'vm.checkpoint.age',
    firstSeen: '2026-12-01T09:00',
    lastSeen: '2026-12-04T09:00',
    count: 4,
    what: 'JUMP-ADM-02 keeps a checkpoint from Nov 1. Its differencing disk has grown to 41.0 GB and every write goes through it. Merge it once the admins no longer need it.',
    evidence: lines(
      'Dec 01 09:00 WARN  before-patch: 30 days, 38.2 GB',
      'Dec 02 09:00 WARN  before-patch: 31 days, 39.1 GB',
      'Dec 03 09:00 WARN  before-patch: 32 days, 40.2 GB',
      'Dec 04 09:00 WARN  before-patch: 33 days, 41.0 GB',
    ),
    acked: { by: 'ops-platform', at: '2026-12-01T10:12' },
  },
  {
    id: 'AL-3111',
    severity: 'info',
    title: 'VMs restarted after a node failure',
    object: 'DC2.Prd.CL.01',
    source: 'cluster',
    place: 'DC2',
    rule: 'cluster.role.failover',
    firstSeen: '2026-12-04T14:20',
    lastSeen: '2026-12-04T14:24',
    count: 9,
    what: 'Nine VMs of HV-DC2-N03 restarted on HV-DC2-N01 and N02 in 4 min 27 s. They run, but not where their placement prefers; they move back when HV-DC2-N03 returns.',
    evidence: lines(
      '14:20:14 INFO  failover: 9 roles leave HV-DC2-N03',
      '14:21:30 INFO  CBS-APP-01 online on HV-DC2-N02',
      '14:22:05 INFO  4 VMs online on HV-DC2-N01',
      '14:23:10 INFO  3 VMs online on HV-DC2-N02',
      '14:24:41 INFO  RPT-PRD-02 online on HV-DC2-N02; done',
    ),
  },
  {
    id: 'AL-3112',
    severity: 'info',
    title: 'Restarted on another node',
    object: 'RPT-PRD-02',
    source: 'vm',
    place: 'HV-DC2-N02',
    rule: 'vm.restarted',
    firstSeen: '2026-12-04T14:24',
    lastSeen: '2026-12-04T14:24',
    count: 1,
    what: 'RPT-PRD-02 was off for 4 min 27 s and came back on HV-DC2-N02. The reports it was writing at 14:20 start again from the beginning.',
    evidence: lines(
      '14:20:13 WARN  RPT-PRD-02 lost with HV-DC2-N03',
      '14:23:58 INFO  RPT-PRD-02 starting on HV-DC2-N02',
      '14:24:41 INFO  RPT-PRD-02 online; heartbeat OK',
    ),
  },
  {
    id: 'AL-3097',
    severity: 'info',
    title: 'Update waiting for a restart',
    object: 'HV-DC2-N04',
    source: 'host',
    place: 'DC2.Prd.CL.01',
    rule: 'host.update.pending',
    firstSeen: '2026-12-03T18:00',
    lastSeen: '2026-12-04T06:00',
    count: 2,
    what: 'The December cumulative update is installed on HV-DC2-N04 and waits for a restart. Drain the node in the next maintenance window; the other three nodes already run it.',
    evidence: lines(
      'Dec 03 18:00 INFO  2026-12 cumulative update installed',
      'Dec 03 18:00 INFO  restart pending',
      'Dec 04 06:00 INFO  restart still pending',
    ),
    acked: { by: 'ops-platform', at: '2026-12-04T08:40' },
  },
  {
    id: 'AL-3093',
    severity: 'info',
    title: 'Certificate expires in 28 days',
    object: 'HV-DC2-N02',
    source: 'host',
    place: 'DC2.Prd.CL.01',
    rule: 'host.cert.expiry',
    firstSeen: '2026-12-04T00:00',
    lastSeen: '2026-12-04T00:00',
    count: 1,
    what: 'The management certificate of HV-DC2-N02 expires on Jan 1, 2027. After that the console cannot reach the node; renew it before then.',
    evidence: lines(
      '00:00:00 INFO  certificate CN=HV-DC2-N02 checked',
      '00:00:00 INFO  expires 2027-01-01, in 28 days',
    ),
  },
  {
    id: 'AL-3095',
    severity: 'info',
    title: 'Validation passed with warnings',
    object: 'DC1.Prd.CL.01',
    source: 'cluster',
    place: 'DC1',
    rule: 'cluster.validation',
    firstSeen: '2026-12-03T22:00',
    lastSeen: '2026-12-03T22:11',
    count: 1,
    what: 'The weekly validation of DC1.Prd.CL.01 passed with two warnings: one network has a single path on two nodes, and one node runs an older storage driver. Nothing is down; the report lists both.',
    evidence: lines(
      'Dec 03 22:00 INFO  validation started: 4 nodes, 6 tests',
      'Dec 03 22:07 WARN  Live Migration network: one path on 2 nodes',
      'Dec 03 22:09 WARN  storage driver 10.0.2 on one node, 10.0.4 on 3',
      'Dec 03 22:11 INFO  validation passed, 2 warnings',
    ),
    acked: { by: 'ops-platform', at: '2026-12-04T08:41' },
  },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Minutes since an epoch, read from the wall-clock string alone: no zone. */
function minutes(at: string): number {
  const [y, mo, d, h, mi] = at.split(/[-T:]/).map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) / 60_000;
}

/** "14:20" today, "Dec 3, 22:00" another day. */
export function when(at: string): string {
  const clock = at.slice(11, 16);
  if (at.slice(0, 10) === NOW.slice(0, 10)) return clock;
  return `${day(at)}, ${clock}`;
}

/** "Dec 3". */
export function day(at: string): string {
  return `${MONTHS[Number(at.slice(5, 7)) - 1]} ${Number(at.slice(8, 10))}`;
}

/** "14:20" today, "Dec 3" another day: a list's meta. */
export function short(at: string): string {
  return at.slice(0, 10) === NOW.slice(0, 10) ? at.slice(11, 16) : day(at);
}

/** "12 min ago", "8 h ago", "3 days ago": always with the time beside it. */
export function ago(at: string): string {
  const m = minutes(NOW) - minutes(at);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
  const d = Math.floor(m / (24 * 60));
  return d === 1 ? '1 day ago' : `${d} days ago`;
}

/** NOW and some minutes on, as a wall-clock string. */
export function later(by: number): string {
  const t = new Date((minutes(NOW) + by) * 60_000);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}T${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`;
}
