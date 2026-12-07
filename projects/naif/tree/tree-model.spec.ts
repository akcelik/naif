import {
  NaifTreeNodeData,
  naifTreeGuides,
  naifTreeIndex,
  naifTreePath,
  naifTreeRows,
  naifTreeWindow,
} from './tree-model';

/** The reference's cluster, cut down: DC2 › DC2.TnD.CL.01 › Nodes / Storage / Networks. */
const N = (
  id: string,
  kind: string,
  over: Partial<NaifTreeNodeData> = {},
  children?: NaifTreeNodeData[],
): NaifTreeNodeData => ({ id, kind, label: id, ...over, ...(children ? { children } : {}) });

const TREE: NaifTreeNodeData[] = [
  N('DC1', 'datacenter', { count: 573 }, [N('DC1.Prd.CL.01', 'cluster')]),
  N('DC2', 'datacenter', {}, [
    N('DC2.Prd.CL.01', 'cluster', { status: 'warning', statusText: 'Memory 74%' }),
    N('DC2.TnD.CL.01', 'cluster', { status: 'critical', statusText: 'Degraded' }, [
      N('Nodes', 'group', { count: 3 }, [
        N('HV-DC2-N02', 'host', { count: 2 }, [
          N('CBS-APP-02', 'vm'),
          N('WEB-DMZ-03', 'vm', { power: 'off' }),
        ]),
        N('HV-DC2-N03', 'host', {}, [N('SQL-PRD-01', 'vm', { status: 'warning' })]),
        N('HV-DC2-N05', 'host', { status: 'critical' }),
      ]),
      N('Storage', 'group', {}, [
        N('DC2.TnD.VG.01', 'vg', {}, [
          N('DC2.CSV.Prd.Int.T01.L001', 'csv'),
          N('DC2.CSV.Prd.Int.T01.L002', 'csv'),
        ]),
      ]),
      N('Networks', 'group', {}, [N('VS-Prod', 'vswitch')]),
    ]),
  ]),
];

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe('naifTreeIndex', () => {
  const index = naifTreeIndex(TREE);

  it('knows every node, its parent and its depth', () => {
    expect(index.entries.size).toBe(18);
    expect(index.entries.get('SQL-PRD-01')?.parent, 'a VM sits under its host').toBe('HV-DC2-N03');
    expect(index.entries.get('SQL-PRD-01')?.depth).toBe(4);
    expect(index.entries.get('DC1')?.parent).toBeNull();
  });

  it('rolls unknown up too, below watch and critical: never healthy (K-23)', () => {
    const blind = naifTreeIndex([
      N('CL', 'cluster', {}, [
        N('H1', 'host', { status: 'unknown' }),
        N('H2', 'host', { status: 'unknown' }),
      ]),
      N('CL2', 'cluster', {}, [
        N('H3', 'host', { status: 'unknown' }),
        N('H4', 'host', { status: 'warning' }),
      ]),
    ]);
    expect(blind.entries.get('CL')?.worst, 'nothing known below').toBe(1);
    expect(blind.entries.get('CL2')?.worst, 'watch beats unknown').toBe(2);
  });

  it('lower-cases each name once, when the data arrives (spec §14, mandatory)', () => {
    expect(index.entries.get('CBS-APP-02')?.lower).toBe('cbs-app-02');
  });

  it('rolls the worst state below each node up to it: critical over watch (mandatory)', () => {
    expect(index.entries.get('HV-DC2-N03')?.worst, 'a watch VM below').toBe(2);
    expect(index.entries.get('Nodes')?.worst, 'a critical host beats a watch VM').toBe(3);
    expect(index.entries.get('DC2')?.worst).toBe(3);
    expect(index.entries.get('HV-DC2-N05')?.worst, 'its own state is not "below"').toBe(0);
    expect(index.entries.get('DC1')?.worst).toBe(0);
    expect(index.entries.get('Storage')?.worst).toBe(0);
  });

  it('counts what is in trouble and what is not known below each node', () => {
    expect(index.entries.get('HV-DC2-N03')?.issues, 'a watch VM below').toBe(1);
    expect(index.entries.get('Nodes')?.issues, 'the watch VM and the critical host').toBe(2);
    expect(index.entries.get('DC2')?.issues, 'its own critical cluster too').toBe(4);
    expect(index.entries.get('HV-DC2-N05')?.issues, 'its own state is not "below"').toBe(0);
    expect(index.entries.get('DC1')?.issues).toBe(0);
    const counted = naifTreeIndex([
      N('CL', 'cluster', {}, [
        N('H1', 'host', { status: 'unknown' }, [N('V1', 'vm', { status: 'unknown' })]),
        N('H2', 'host', { rollup: { warning: 1, unknown: 3 } }, [
          N('V2', 'vm', { status: 'warning' }),
        ]),
        N('H3', 'host', { hasChildren: true, rollup: { critical: 2, warning: 1 } }),
      ]),
    ]);
    const at = (id: string) => counted.entries.get(id)!;
    expect(at('H2').issues, 'a rollup and the children tell of the same objects').toBe(1);
    expect(at('H2').unknowns, 'the larger of the two').toBe(3);
    expect(at('H3').issues, 'watch and critical together').toBe(3);
    expect(at('CL').issues, 'H2’s and H3’s').toBe(4);
    expect(at('CL').unknowns, 'H1, V1 and H2’s three').toBe(5);
  });

  it('draws a repeated id once and says so', () => {
    const twice = naifTreeIndex([N('a', 'vm'), N('a', 'vm', { label: 'again' })]);
    expect(twice.duplicates).toEqual(['a']);
    expect(ids(naifTreeRows(twice, new Set()))).toEqual(['a']);
  });

  describe('a node without an id (K-73)', () => {
    /** Two hosts, each with a "Templates" folder and nothing to tell the folders apart. */
    const SITE = (): NaifTreeNodeData[] => [
      {
        label: 'DC1',
        children: [
          { label: 'HV-01', children: [{ label: 'Templates', children: [{ label: 'win' }] }] },
          { label: 'HV-02', children: [{ label: 'Templates', children: [{ label: 'linux' }] }] },
          { id: 'x', label: 'Templates' },
        ],
      },
    ];
    const S = '\u001f';

    it('goes by its label while no other node does', () => {
      const index = naifTreeIndex(SITE());
      const [dc] = index.roots;
      expect(index.keys.get(dc)).toBe('DC1');
      expect(index.keys.get(dc.children![0])).toBe('HV-01');
      expect(index.keys.get(dc.children![0].children![0].children![0])).toBe('win');
    });

    it('goes by its path where its label repeats: every holder drawn, none lost', () => {
      const index = naifTreeIndex(SITE());
      const [dc] = index.roots;
      const first = dc.children![0].children![0];
      const second = dc.children![1].children![0];
      expect(index.keys.get(first)).toBe(`HV-01${S}Templates`);
      expect(index.keys.get(second)).toBe(`HV-02${S}Templates`);
      expect(index.keys.get(dc.children![2]), 'an id stays its key').toBe('x');
      expect(index.duplicates, 'nothing is a duplicate').toEqual([]);
      const open = new Set(['DC1', 'HV-01', 'HV-02', `HV-01${S}Templates`, `HV-02${S}Templates`]);
      expect(naifTreeRows(index, open).map((r) => r.node.label)).toEqual([
        'DC1',
        'HV-01',
        'Templates',
        'win',
        'HV-02',
        'Templates',
        'linux',
        'Templates',
      ]);
    });

    it('tells apart one parent’s children of the same name by their place', () => {
      const index = naifTreeIndex([{ label: 'A', children: [{ label: 'x' }, { label: 'x' }] }]);
      const [a] = index.roots;
      expect(index.keys.get(a.children![0])).toBe(`A${S}x`);
      expect(index.keys.get(a.children![1])).toBe(`A${S}x\u001e2`);
      expect(naifTreeRows(index, new Set(['A'])).length).toBe(3);
    });

    it('keeps the key across new objects of the same shape: a live update loses nothing', () => {
      const before = naifTreeIndex(SITE());
      const after = naifTreeIndex(SITE());
      expect([...after.entries.keys()]).toEqual([...before.entries.keys()]);
    });

    it('finds its path by that key', () => {
      expect(naifTreePath(SITE(), `HV-02${S}Templates`)?.map((n) => n.label)).toEqual([
        'DC1',
        'HV-02',
        'Templates',
      ]);
    });
  });
});

describe('naifTreeGuides — the §14 algorithm', () => {
  it('draws nothing on a root', () => {
    expect(naifTreeGuides(0, [], true)).toEqual([]);
  });

  it('ends with a tee for a child that has siblings after it, an elbow for the last', () => {
    expect(naifTreeGuides(1, [true], false)).toEqual(['tee']);
    expect(naifTreeGuides(1, [true], true)).toEqual(['elbow']);
  });

  it('runs a vertical line under every ancestor that has a sibling after it, else leaves the column empty', () => {
    // guides[k]: the ancestor at depth k has a sibling after it.
    expect(naifTreeGuides(4, [false, true, false, true], false)).toEqual([
      'vertical',
      'empty',
      'vertical',
      'tee',
    ]);
    expect(
      naifTreeGuides(3, [true, false, false], true),
      'guides[0] is the root: no column',
    ).toEqual(['empty', 'empty', 'elbow']);
  });
});

describe('naifTreeRows', () => {
  const index = naifTreeIndex(TREE);

  it('shows the roots, and the children of the open nodes only', () => {
    expect(ids(naifTreeRows(index, new Set()))).toEqual(['DC1', 'DC2']);
    expect(ids(naifTreeRows(index, new Set(['DC2'])))).toEqual([
      'DC1',
      'DC2',
      'DC2.Prd.CL.01',
      'DC2.TnD.CL.01',
    ]);
  });

  it('gives each row its level, its place among its siblings and its joining lines', () => {
    const rows = naifTreeRows(index, new Set(['DC2', 'DC2.TnD.CL.01', 'Storage', 'DC2.TnD.VG.01']));
    const csv = rows.find((r) => r.id === 'DC2.CSV.Prd.Int.T01.L002')!;
    expect(csv.depth).toBe(4);
    expect([csv.posInSet, csv.setSize]).toEqual([2, 2]);
    expect(csv.last).toBe(true);
    // DC2 is the last root, the cluster the last of DC2's, Storage has
    // Networks after it, the VG is Storage's only child.
    expect(csv.guides).toEqual([false, false, true, false]);
    // Column k carries guides[k + 1]: the cluster's line runs on to Networks.
    expect(csv.cols).toEqual(['empty', 'vertical', 'empty', 'elbow']);
    expect(csv.branch, 'a leaf: its turn runs 24 px').toBe(false);
    const storage = rows.find((r) => r.id === 'Storage')!;
    expect(storage.cols).toEqual(['empty', 'tee']);
    expect(storage.open).toBe(true);
    expect(rows.map((r) => r.index)).toEqual(rows.map((_, i) => i));
  });

  it('carries the rollup for the ring of a closed branch', () => {
    const rows = naifTreeRows(index, new Set(['DC2', 'DC2.TnD.CL.01']));
    expect(rows.find((r) => r.id === 'Nodes')?.worst).toBe(3);
    expect(rows.find((r) => r.id === 'Nodes')?.open).toBe(false);
  });

  describe('with a filter', () => {
    it('shows the matches and their ancestors, case-insensitively, the ancestors held open', () => {
      const rows = naifTreeRows(index, new Set(), '  app ');
      expect(ids(rows)).toEqual(['DC2', 'DC2.TnD.CL.01', 'Nodes', 'HV-DC2-N02', 'CBS-APP-02']);
      expect(
        rows.slice(0, 4).every((r) => r.open && r.forced),
        'the way to a match is open and cannot be closed',
      ).toBe(true);
      expect(rows[4].match, 'the matched part, for the <mark>').toEqual([4, 7]);
      expect(rows[0].match, 'an ancestor that does not match has no mark').toBeNull();
    });

    it('counts siblings and draws lines among the visible ones only', () => {
      const rows = naifTreeRows(index, new Set(), 'app');
      const vm = rows.find((r) => r.id === 'CBS-APP-02')!;
      expect([vm.posInSet, vm.setSize]).toEqual([1, 1]);
      expect(vm.cols, 'the only match is the last of its siblings').toEqual([
        'empty',
        'empty',
        'empty',
        'elbow',
      ]);
    });

    it('leaves a match whose children do not match closed', () => {
      const rows = naifTreeRows(index, new Set(['DC2', 'HV-DC2-N03']), 'n03');
      const host = rows.find((r) => r.id === 'HV-DC2-N03')!;
      expect(host.open, 'the filter, not expanded, decides').toBe(false);
      expect(host.forced).toBe(false);
      expect(ids(rows)).not.toContain('SQL-PRD-01');
    });

    it('finds nothing', () => {
      expect(naifTreeRows(index, new Set(), 'zzz')).toEqual([]);
    });
  });

  it('stays quick at the reference size: 1,284 VMs on 46 hosts', () => {
    const big: NaifTreeNodeData[] = Array.from({ length: 6 }, (_, c) =>
      N(`CL${c}`, 'cluster', {}, [
        N(
          `CL${c}-nodes`,
          'group',
          {},
          Array.from({ length: 8 }, (_, h) =>
            N(
              `H${c}-${h}`,
              'host',
              {},
              Array.from({ length: 27 }, (_, v) => N(`VM-${c}-${h}-${v}`, 'vm')),
            ),
          ),
        ),
      ]),
    );
    const t0 = performance.now();
    const all = naifTreeIndex(big);
    const open = new Set(
      [...all.entries.values()].filter((e) => e.node.children).map((e) => e.node.id!),
    );
    const rows = naifTreeRows(all, open);
    const filtered = naifTreeRows(all, open, 'vm-3-');
    const ms = performance.now() - t0;
    expect(rows.length).toBe(6 + 6 + 48 + 1296);
    expect(filtered.length).toBe(1 + 1 + 8 + 8 * 27);
    expect(ms, 'index, expand all and filter, together').toBeLessThan(250);
  });
});

describe('naifTreeWindow', () => {
  it('draws the rows in view and the overscan around them', () => {
    expect(naifTreeWindow(0, 600, 1000, 30, 8)).toEqual({ start: 0, end: 28 });
    expect(naifTreeWindow(3000, 600, 1000, 30, 8)).toEqual({ start: 92, end: 128 });
  });

  it('keeps to the rows there are', () => {
    expect(naifTreeWindow(29_400, 600, 1000, 30, 8)).toEqual({ start: 972, end: 1000 });
    expect(naifTreeWindow(-4, 100, 3, 30, 8)).toEqual({ start: 0, end: 3 });
    expect(naifTreeWindow(0, 600, 0, 30)).toEqual({ start: 0, end: 0 });
  });
});

describe('naifTreePath', () => {
  it('gives the node and every node above it, root first', () => {
    expect(naifTreePath(TREE, 'SQL-PRD-01')?.map((n) => n.id)).toEqual([
      'DC2',
      'DC2.TnD.CL.01',
      'Nodes',
      'HV-DC2-N03',
      'SQL-PRD-01',
    ]);
    expect(naifTreePath(TREE, 'nowhere')).toBeNull();
  });
});
