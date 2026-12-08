import { NaifStatus, NaifStatusExtra, NaifTreeNodeData } from '@akcelik/naif';

/**
 * Plate II's estate (K-81): two datacenters, four clusters, eleven hosts and
 * 48 virtual machines, every value written out — no random number and no
 * clock, so the page drawn on the server is the page the browser keeps.
 */

export type VmState = 'Running' | 'Off' | 'Saved';

export interface InventoryVm {
  id: string;
  name: string;
  os: string;
  state: VmState;
  datacenter: string;
  cluster: string;
  host: string;
  vcpu: number;
  /** CPU and memory demand, percent; none while the VM is not running. */
  cpu: number | null;
  /** Assigned memory, GB. */
  memory: number;
  demand: number | null;
  /** Bytes. */
  provisioned: number;
  used: number;
  /** Backup runs missed in a row; null: the VM has no backup policy. */
  missed: number | null;
  /** Its host has not answered: what is shown is the last known. */
  stale?: boolean;
}

const GiB = 1024 ** 3;
const WS22 = 'Windows Server 2022';
const WS19 = 'Windows Server 2019';
const RHEL = 'RHEL 9.4';

type Row = [
  name: string,
  os: string,
  state: VmState,
  vcpu: number,
  cpu: number | null,
  memory: number,
  demand: number | null,
  provisionedGb: number,
  usedGb: number,
  missed: number | null,
];

/** A host of a cluster, its own state and the VMs it runs. */
interface HostSpec {
  name: string;
  status?: NaifStatus | NaifStatusExtra;
  statusText?: string;
  mode?: 'maintenance';
  unreachable?: boolean;
  vms: Row[];
}

interface ClusterSpec {
  name: string;
  status?: NaifStatus;
  statusText?: string;
  hosts: HostSpec[];
}

const ESTATE: { name: string; clusters: ClusterSpec[] }[] = [
  {
    name: 'DC1',
    clusters: [
      {
        name: 'DC1.Prd.CL.01',
        hosts: [
          {
            name: 'HV-DC1-A01',
            vms: [
              ['CBS-APP-03', WS22, 'Running', 8, 41, 32, 63, 400, 221, 0],
              ['CBS-APP-04', WS22, 'Running', 8, 37, 32, 60, 400, 214, 0],
              ['SQL-PRD-03', WS22, 'Running', 16, 58, 128, 79, 2048, 1502, 0],
              ['RPT-PRD-01', WS22, 'Running', 4, 26, 16, 55, 250, 121, 0],
              ['JUMP-ADM-01', WS22, 'Running', 2, 5, 8, 34, 100, 39, 0],
              ['BATCH-NGT-05', WS22, 'Off', 4, null, 16, null, 300, 172, 0],
            ],
          },
          {
            name: 'HV-DC1-A02',
            status: 'warning',
            statusText: 'Memory 81%',
            vms: [
              ['WEB-PRD-03', WS19, 'Running', 4, 21, 8, 47, 120, 55, 0],
              ['MQ-PRD-03', RHEL, 'Running', 4, 13, 16, 42, 200, 93, 0],
              ['FS-PRD-02', WS22, 'Running', 4, 7, 16, 31, 2048, 1188, 1],
              ['LOG-PRD-02', RHEL, 'Running', 4, 18, 16, 61, 500, 402, 0],
              ['BATCH-NGT-06', WS22, 'Running', 4, 82, 16, 74, 300, 190, 0],
            ],
          },
          { name: 'HV-DC1-A03', mode: 'maintenance', vms: [] },
        ],
      },
      {
        name: 'DC1.TnD.CL.01',
        hosts: [
          {
            name: 'HV-DC1-T01',
            vms: [
              ['APP-TND-014', WS22, 'Running', 4, 9, 16, 33, 120, 47, null],
              ['SQL-TST-01', WS22, 'Running', 8, 6, 32, 28, 500, 171, null],
              ['WEB-TST-01', WS19, 'Saved', 2, null, 8, null, 100, 29, null],
              ['ETL-TST-01', RHEL, 'Running', 4, 24, 16, 51, 200, 84, null],
            ],
          },
          {
            name: 'HV-DC1-T02',
            vms: [
              ['APP-TND-015', WS22, 'Running', 4, 12, 16, 36, 120, 45, null],
              ['RPT-TST-01', WS22, 'Off', 4, null, 16, null, 250, 66, null],
              ['MQ-TST-01', RHEL, 'Running', 2, 4, 8, 30, 100, 33, null],
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'DC2',
    clusters: [
      {
        name: 'DC2.Prd.CL.01',
        status: 'warning',
        statusText: 'Memory 74%',
        hosts: [
          {
            name: 'HV-DC2-N01',
            vms: [
              ['CBS-APP-01', WS22, 'Running', 8, 34, 32, 61, 400, 212, 0],
              ['JUMP-ADM-02', WS22, 'Running', 2, 6, 8, 37, 100, 41, 0],
              ['WEB-PRD-01', WS19, 'Running', 4, 18, 8, 44, 120, 52, 0],
              ['API-PRD-01', RHEL, 'Running', 4, 27, 16, 49, 120, 63, 0],
              ['LOG-PRD-01', RHEL, 'Running', 4, 15, 16, 58, 500, 388, 1],
              ['ETL-PRD-01', RHEL, 'Off', 8, null, 32, null, 300, 146, 0],
            ],
          },
          {
            name: 'HV-DC2-N02',
            vms: [
              ['CBS-APP-02', WS22, 'Running', 8, 29, 32, 58, 400, 205, 0],
              ['RPT-PRD-02', WS22, 'Running', 4, 22, 16, 52, 250, 118, 0],
              ['WEB-DMZ-03', WS19, 'Saved', 2, null, 8, null, 120, 48, 0],
              ['WEB-PRD-02', WS19, 'Running', 4, 16, 8, 41, 120, 50, 0],
              ['API-PRD-02', RHEL, 'Running', 4, 31, 16, 54, 120, 66, 0],
              ['FS-PRD-01', WS22, 'Running', 4, 9, 16, 33, 2048, 1310, 0],
            ],
          },
          {
            name: 'HV-DC2-N03',
            status: 'warning',
            statusText: 'CPU 78%',
            vms: [
              ['SQL-PRD-01', WS22, 'Running', 16, 71, 128, 88, 2048, 1444, 0],
              ['SQL-PRD-02', WS22, 'Running', 16, 64, 128, 76, 2048, 1190, 0],
              ['RPT-PRD-03', WS22, 'Running', 4, 17, 16, 47, 250, 97, 1],
              ['MON-PRD-01', RHEL, 'Running', 4, 12, 16, 45, 200, 88, 0],
              ['CA-PRD-01', WS22, 'Running', 2, 3, 8, 29, 100, 38, 0],
            ],
          },
          {
            name: 'HV-DC2-N04',
            vms: [
              ['MQ-PRD-01', RHEL, 'Running', 4, 12, 16, 41, 200, 96, 2],
              ['BATCH-NGT-07', WS22, 'Off', 4, null, 16, null, 300, 180, 0],
              ['MQ-PRD-02', RHEL, 'Running', 4, 14, 16, 43, 200, 91, 0],
              ['BKP-PRD-01', WS22, 'Running', 8, 46, 32, 72, 1024, 702, 0],
              ['PRX-DMZ-01', RHEL, 'Running', 2, 8, 4, 39, 60, 22, 0],
            ],
          },
        ],
      },
      {
        name: 'DC2.TnD.CL.01',
        status: 'warning',
        statusText: 'Degraded',
        hosts: [
          {
            name: 'HV-DC2-T01',
            vms: [
              ['APP-TND-011', WS22, 'Running', 4, 11, 16, 35, 120, 44, null],
              ['SQL-TST-04', WS22, 'Running', 8, 3, 32, 22, 500, 164, null],
              ['WEB-TST-02', WS19, 'Off', 2, null, 8, null, 100, 31, null],
              ['CBS-TST-01', WS22, 'Running', 8, 19, 32, 46, 400, 133, null],
            ],
          },
          {
            name: 'HV-DC2-T02',
            status: 'critical',
            statusText: 'Unreachable',
            unreachable: true,
            vms: [
              ['APP-TND-012', WS22, 'Running', 4, 14, 16, 38, 120, 46, null],
              ['APP-TND-013', WS22, 'Running', 4, 10, 16, 34, 120, 43, null],
              ['SQL-TST-05', WS22, 'Running', 8, 5, 32, 25, 500, 158, null],
              ['CBS-TST-02', WS22, 'Running', 8, 16, 32, 44, 400, 127, null],
            ],
          },
        ],
      },
    ],
  },
];

/** Every VM of the estate, by datacenter, cluster and host. */
export const FLEET: readonly InventoryVm[] = ESTATE.flatMap((dc) =>
  dc.clusters.flatMap((cl) =>
    cl.hosts.flatMap((h) =>
      h.vms.map(([name, os, state, vcpu, cpu, memory, demand, provisionedGb, usedGb, missed]) => ({
        id: name.toLowerCase(),
        name,
        os,
        state,
        datacenter: dc.name,
        cluster: cl.name,
        host: h.name,
        vcpu,
        cpu,
        memory,
        demand,
        provisioned: provisionedGb * GiB,
        used: usedGb * GiB,
        missed,
        ...(h.unreachable ? { stale: true } : {}),
      })),
    ),
  ),
);

/** The host that does not answer, and since when (fixed: the book's clock). */
export const SILENT_HOST = 'HV-DC2-T02';
export const SILENT_SINCE = new Date(Date.UTC(2026, 11, 8, 11, 20));

const n = new Intl.NumberFormat('en-US');
const vmsIn = (match: (vm: InventoryVm) => boolean) => FLEET.filter(match).length;
const vmsWord = (count: number) => `${n.format(count)} ${count === 1 ? 'VM' : 'VMs'}`;

/** A node of the scope tree; `data` holds what the page header says of it. */
export interface ScopeNode extends NaifTreeNodeData {
  data: ScopeData;
  children?: ScopeNode[];
}

/** What the screen needs of a scope: its rows, its place and its words. */
export interface ScopeData {
  kind: 'datacenter' | 'cluster' | 'host';
  /** The scope's own rows. */
  match: (vm: InventoryVm) => boolean;
  /** The names above it, outermost first. */
  path: string[];
  /** A line about it, under its name. */
  info: string;
  /** Its state in a word, beside its name. */
  state: { status: NaifStatus | NaifStatusExtra; text: string };
  /** Why it holds no VM, when it holds none. */
  empty?: string;
}

/** Datacenter → cluster → host: the navigator's scopes. VMs are the grid's. */
export const SCOPES: readonly ScopeNode[] = ESTATE.map((dc) => {
  const inDc = (vm: InventoryVm) => vm.datacenter === dc.name;
  const hostCount = dc.clusters.reduce((sum, cl) => sum + cl.hosts.length, 0);
  return {
    id: `dc:${dc.name}`,
    kind: 'datacenter',
    label: dc.name,
    count: vmsIn(inDc),
    data: {
      kind: 'datacenter',
      match: inDc,
      path: [],
      info: `${dc.clusters.length} clusters · ${hostCount} hosts · ${vmsWord(vmsIn(inDc))}`,
      state: { status: 'success', text: 'Online' },
    },
    children: dc.clusters.map((cl): ScopeNode => {
      const inCl = (vm: InventoryVm) => vm.cluster === cl.name;
      return {
        id: `cl:${cl.name}`,
        kind: 'cluster',
        label: cl.name,
        count: vmsIn(inCl),
        ...(cl.status ? { status: cl.status, statusText: cl.statusText } : {}),
        data: {
          kind: 'cluster',
          match: inCl,
          path: [dc.name],
          info: `${cl.hosts.length} hosts · ${vmsWord(vmsIn(inCl))} · Windows Server 2025`,
          state: cl.status
            ? { status: cl.status, text: cl.statusText ?? '' }
            : { status: 'success', text: 'Healthy' },
        },
        children: cl.hosts.map((h): ScopeNode => {
          const onHost = (vm: InventoryVm) => vm.host === h.name;
          const count = vmsIn(onHost);
          return {
            id: `host:${h.name}`,
            kind: 'host',
            label: h.name,
            count,
            ...(h.status ? { status: h.status, statusText: h.statusText } : {}),
            ...(h.mode ? { mode: h.mode } : {}),
            ...(h.unreachable ? { reach: 'unreachable' as const } : {}),
            data: {
              kind: 'host',
              match: onHost,
              path: [dc.name, cl.name],
              info: h.mode
                ? 'In maintenance · Windows Server 2025'
                : h.unreachable
                  ? `Not answering · ${vmsWord(count)} last known`
                  : `${vmsWord(count)} · Windows Server 2025`,
              state: h.mode
                ? { status: 'neutral', text: 'Maintenance' }
                : h.status
                  ? { status: h.status, text: h.statusText ?? '' }
                  : { status: 'success', text: 'Up' },
              ...(h.mode
                ? {
                    empty:
                      'The host is in maintenance; its VMs were moved to HV-DC1-A01 and HV-DC1-A02.',
                  }
                : {}),
            },
          };
        }),
      };
    }),
  };
});

/** Every scope by its id, for the header and the trail. */
export const SCOPE_BY_ID: ReadonlyMap<string, ScopeNode> = (() => {
  const map = new Map<string, ScopeNode>();
  const walk = (list: readonly ScopeNode[]) => {
    for (const node of list) {
      map.set(node.id!, node);
      if (node.children) walk(node.children);
    }
  };
  walk(SCOPES);
  return map;
})();

/** The whole estate in one line: the panel's footer and the "all" header. */
export const ESTATE_SUMMARY = {
  datacenters: ESTATE.length,
  clusters: ESTATE.reduce((sum, dc) => sum + dc.clusters.length, 0),
  hosts: ESTATE.reduce((sum, dc) => sum + dc.clusters.reduce((s, cl) => s + cl.hosts.length, 0), 0),
  vms: FLEET.length,
};
