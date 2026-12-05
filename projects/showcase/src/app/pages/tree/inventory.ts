import { NaifTreeNodeData } from '@akcelik/naif';

/**
 * A plausible Hyper-V inventory for the book — the reference's (Ağaç menü):
 * two datacenters, 6 clusters, 46 hosts, 1,284 VMs — and the same objects
 * in the four views of spec §18. An object keeps its id in every view, so
 * a view change can reveal the one selected.
 */
export interface InventoryNode extends NaifTreeNodeData {
  /** A line about the object, for the card beside the tree. */
  readonly info?: string;
  children?: InventoryNode[];
}

const ROLES = ['APP', 'WEB', 'SQL', 'RPT', 'MQ', 'FS', 'LOG', 'API', 'ETL', 'BATCH'];
const n = new Intl.NumberFormat('en-US');

interface Vm extends InventoryNode {
  /** Its place in the generated fleet: decides its disks and tags. */
  readonly seq: number;
  readonly cluster: string;
}

/** Everything the views are made of. */
interface Fleet {
  datacenters: InventoryNode[];
  vms: Vm[];
  hosts: { name: string; cluster: string }[];
  /** Per cluster: its volume group and four CSVs. */
  storage: { cluster: string; vg: string; csvs: { name: string; info: string }[] }[];
}

function build(): Fleet {
  const vms: Vm[] = [];
  const hosts: Fleet['hosts'] = [];
  const storage: Fleet['storage'] = [];
  const seq: Record<string, number> = {};
  let made = 0;
  const vm = (name: string, cluster: string, over: Partial<Vm> = {}): Vm => {
    const node: Vm = {
      id: `vm:${name}`,
      kind: 'vm',
      label: name,
      seq: vms.length,
      cluster,
      ...over,
    };
    vms.push(node);
    return node;
  };
  const generated = (env: string, cluster: string): Vm => {
    const i = made++;
    const role = ROLES[(((i + 1) * 2654435761) >>> 0) % ROLES.length];
    const key = role + env;
    seq[key] = (seq[key] ?? 0) + 1;
    const windows = i % 5 !== 3;
    return vm(`${role}-${env}-${String(seq[key]).padStart(3, '0')}`, cluster, {
      power: i % 17 === 9 ? 'off' : undefined,
      info: `${windows ? 'Windows Server 2022' : 'RHEL 9.4'} · ${[2, 4, 4, 8, 16][i % 5]} vCPU · ${[8, 16, 16, 32, 64][i % 5]} GB`,
    });
  };
  const byName = (a: InventoryNode, b: InventoryNode) => a.label.localeCompare(b.label);

  function cluster(
    name: string,
    prefix: string,
    counts: number[],
    env: string,
    index: number,
    over: Partial<InventoryNode> & {
      csvPrefix?: string;
      csvUse?: string[];
      vgInfo?: string;
      named?: Record<string, (cluster: string) => Vm[]>;
      hostOver?: Record<string, Partial<InventoryNode>>;
    } = {},
  ): InventoryNode {
    const { csvPrefix, csvUse, vgInfo, named, hostOver, ...own } = over;
    const nodes = counts.map((count, i) => {
      const host = `${prefix}${String(i + 1).padStart(2, '0')}`;
      hosts.push({ name: host, cluster: name });
      const fixed = named?.[host]?.(name) ?? [];
      const list = [
        ...fixed,
        ...Array.from({ length: count - fixed.length }, () => generated(env, name)),
      ].sort(byName);
      const node: InventoryNode = {
        id: `host:${host}`,
        kind: 'host',
        label: host,
        count: list.length,
        info: `${list.length} VMs · Windows Server 2025`,
        ...(list.length ? { children: list } : {}),
        ...hostOver?.[host],
      };
      return node;
    });
    const total = counts.reduce((a, b) => a + b, 0);
    const [dc, e] = name.split('.');
    const vg = name.replace('.CL.', '.VG.');
    const use = csvUse ?? ['31%', '28%', '35%', '22%'];
    const csvs = [1, 2, 3, 4].map((i) => ({
      name: `${csvPrefix ?? `${dc}.CSV.${e}.T0${index}.L00`}${i}`,
      info: `6.00 TB · ${use[i - 1]} used`,
    }));
    storage.push({ cluster: name, vg, csvs });
    const group = (label: string, count: number, children: InventoryNode[]): InventoryNode => ({
      id: `grp:${name}:${label}`,
      kind: 'group',
      label,
      count,
      children,
    });
    return {
      id: `cl:${name}`,
      kind: 'cluster',
      label: name,
      count: total,
      info: `${counts.length} hosts · ${n.format(total)} VMs · Windows Server 2025`,
      ...own,
      children: [
        group('Nodes', counts.length, nodes),
        group('Storage', 1, [
          {
            id: `vg:${vg}`,
            kind: 'vg',
            label: vg,
            info: `4 CSVs · ${vgInfo ?? '24.0 TB'}`,
            children: csvs.map((c) => ({
              id: `csv:${c.name}`,
              kind: 'csv',
              label: c.name,
              info: c.info,
            })),
          },
        ]),
        group(
          'Networks',
          3,
          [
            ['VS-Prod', 'External switch · SET team'],
            ['VS-Mgmt', 'Management OS'],
            ['VS-LiveMigration', 'Live migration'],
          ].map(([sw, info]) => ({ id: `net:${name}:${sw}`, kind: 'vswitch', label: sw, info })),
        ),
      ],
    };
  }

  const split = (total: number, count: number) =>
    Array.from(
      { length: count },
      (_, i) => Math.floor(total / count) + (i < total % count ? 1 : 0),
    );

  const named: Record<string, (cluster: string) => Vm[]> = {
    'HV-DC2-N01': (c) => [
      vm('CBS-APP-01', c, { info: 'Windows Server 2022 · 8 vCPU · 32 GB' }),
      vm('JUMP-ADM-02', c, { info: 'Windows Server 2022 · 2 vCPU · 8 GB' }),
    ],
    'HV-DC2-N02': (c) => [
      vm('CBS-APP-02', c, { info: 'Windows Server 2022 · 8 vCPU · 32 GB' }),
      vm('RPT-PRD-02', c, { info: 'Windows Server 2022 · 4 vCPU · 16 GB' }),
      vm('WEB-DMZ-03', c, { info: 'Windows Server 2019 · 2 vCPU · 8 GB · saved' }),
    ],
    'HV-DC2-N03': (c) => [
      vm('SQL-PRD-01', c, {
        status: 'warning',
        statusText: 'CPU 71%',
        info: 'Windows Server 2022 · 16 vCPU · 128 GB',
      }),
    ],
    'HV-DC2-N04': (c) => [
      vm('MQ-PRD-01', c, {
        status: 'warning',
        statusText: 'Drift · 2',
        info: 'RHEL 9.4 · 4 vCPU · 16 GB',
      }),
      vm('BATCH-NGT-07', c, {
        power: 'off',
        status: 'warning',
        statusText: 'Off · drift 1',
        info: 'Windows Server 2022 · 4 vCPU · 16 GB',
      }),
    ],
  };

  const dc1 = [
    cluster('DC1.Prd.CL.01', 'HV-DC1-A', split(214, 8), 'PRD', 1),
    cluster('DC1.Prd.CL.02', 'HV-DC1-B', split(197, 8), 'PRD', 2),
    cluster('DC1.TnD.CL.01', 'HV-DC1-T', split(162, 6), 'TND', 3),
  ];
  const dc2 = [
    cluster('DC2.Prd.CL.01', 'HV-DC2-A', split(231, 8), 'PRD', 1, {
      status: 'warning',
      statusText: 'Memory 74%',
    }),
    cluster('DC2.Prd.CL.02', 'HV-DC2-B', split(205, 8), 'PRD', 2),
    cluster('DC2.TnD.CL.01', 'HV-DC2-N', [39, 39, 39, 40, 0, 39, 39, 40], 'TND', 3, {
      status: 'critical',
      statusText: 'Degraded',
      csvPrefix: 'DC2.CSV.Prd.Int.T01.L00',
      csvUse: ['2.4%', '1%', '0.7%', '0.4%'],
      vgInfo: '1.1% used · 23.7 TB free',
      named,
      hostOver: {
        'HV-DC2-N05': {
          status: 'critical',
          statusText: 'Unreachable',
          info: 'Unreachable since 14:20 · VMs failed over',
        },
      },
    }),
  ];
  const datacenters: InventoryNode[] = [
    {
      id: 'dc:DC1',
      kind: 'datacenter',
      label: 'DC1',
      count: 573,
      info: '3 clusters · 22 hosts · 573 VMs',
      children: dc1,
    },
    {
      id: 'dc:DC2',
      kind: 'datacenter',
      label: 'DC2',
      count: 711,
      info: '3 clusters · 24 hosts · 711 VMs',
      children: dc2,
    },
  ];
  return { datacenters, vms, hosts, storage };
}

const FLEET = build();

/** Hosts & clusters: Datacenter → Cluster → Nodes / Storage / Networks → host, VM. */
export const HOSTS_AND_CLUSTERS: readonly InventoryNode[] = FLEET.datacenters;

/** The VMs, by id: the same objects in every view. */
export const VM_COUNT = FLEET.vms.length;

/** Where the reference opens: DC2's test cluster, its nodes and storage. */
export const HOSTS_OPEN: ReadonlySet<string> = new Set([
  'dc:DC2',
  'cl:DC2.TnD.CL.01',
  'grp:DC2.TnD.CL.01:Nodes',
  'grp:DC2.TnD.CL.01:Storage',
  'vg:DC2.TnD.VG.01',
]);

/** Workloads: tag or folder → VM, template; the untagged in their folder. */
export const WORKLOADS: readonly InventoryNode[] = (() => {
  const tags = new Map<string, InventoryNode[]>();
  const untagged: InventoryNode[] = [];
  for (const vm of FLEET.vms) {
    if (vm.seq % 31 === 7) {
      untagged.push(vm);
      continue;
    }
    const tag = vm.label.startsWith('CBS-')
      ? 'app:cbs'
      : `app:${vm.label.split('-')[0].toLowerCase()}`;
    tags.set(tag, [...(tags.get(tag) ?? []), vm]);
  }
  tags
    .get('app:cbs')
    ?.push({ id: 'tpl:CBS-APP-TPL', kind: 'tpl', label: 'CBS-APP-TPL', meta: 'template' });
  const byName = (a: InventoryNode, b: InventoryNode) => a.label.localeCompare(b.label);
  return [
    ...[...tags.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([tag, list]) => ({
        id: `tag:${tag}`,
        kind: 'tag',
        label: tag,
        count: list.length,
        children: list.sort(byName),
      })),
    {
      id: 'folder:untagged',
      kind: 'folder',
      label: 'Untagged',
      count: untagged.length,
      children: untagged.sort(byName),
    },
  ];
})();

/** Storage: volume group → CSV → VHDX and AVHDX (checkpoints, their own glyph). */
export const STORAGE: readonly InventoryNode[] = FLEET.storage.map(({ cluster, vg, csvs }) => {
  const disks: InventoryNode[][] = csvs.map(() => []);
  for (const vm of FLEET.vms.filter((v) => v.cluster === cluster)) {
    const at = vm.seq % csvs.length;
    disks[at].push({ id: `vhdx:${vm.label}_os`, kind: 'vhdx', label: `${vm.label}_os.vhdx` });
    if (vm.seq % 3 === 0)
      disks[(at + 1) % csvs.length].push({
        id: `vhdx:${vm.label}_data`,
        kind: 'vhdx',
        label: `${vm.label}_data.vhdx`,
      });
    if (vm.seq % 19 === 4 || vm.label === 'SQL-PRD-01')
      disks[at].push({
        id: `ckpt:${vm.label}_C1`,
        kind: 'ckpt',
        label: `${vm.label}_C1.avhdx`,
        meta: 'checkpoint',
      });
  }
  return {
    id: `vg:${vg}`,
    kind: 'vg',
    label: vg,
    count: csvs.length,
    children: csvs.map((c, i) => ({
      id: `csv:${c.name}`,
      kind: 'csv',
      label: c.name,
      info: c.info,
      count: disks[i].length,
      children: disks[i].sort((a, b) => a.label.localeCompare(b.label)),
    })),
  };
});

/** Networks: virtual switch → VM network adapter, the VLAN on the right in mono. */
export const NETWORKS: readonly InventoryNode[] = (() => {
  const vlan = (vm: Vm) => 100 + (vm.seq % 12) * 10;
  const prod = FLEET.vms.map((vm) => ({
    id: `nic:${vm.label}`,
    kind: 'nic',
    label: vm.label,
    meta: `VLAN ${vlan(vm)}`,
    power: vm.power,
  }));
  const host = (vlanId: number, tag: string) =>
    FLEET.hosts.map((h) => ({
      id: `nic:${h.name}:${tag}`,
      kind: 'nic',
      label: h.name,
      meta: `VLAN ${vlanId}`,
    }));
  const sw = (name: string, children: InventoryNode[]): InventoryNode => ({
    id: `vs:${name}`,
    kind: 'vswitch',
    label: name,
    count: children.length,
    children: children.sort((a, b) => a.label.localeCompare(b.label)),
  });
  return [
    sw('VS-Prod', prod),
    sw('VS-Mgmt', host(10, 'mgmt')),
    sw('VS-LiveMigration', host(20, 'lm')),
  ];
})();

/** The number of nodes of a kind in a tree, for a footer. */
export function countOf(nodes: readonly NaifTreeNodeData[], kind: string): number {
  let count = 0;
  const walk = (list: readonly NaifTreeNodeData[]) => {
    for (const node of list) {
      if (node.kind === kind) count++;
      if (node.children) walk(node.children);
    }
  };
  walk(nodes);
  return count;
}
