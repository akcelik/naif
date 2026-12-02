import {
  NaifStateComparison,
  NaifStateLayers,
  naifStateCompare,
  naifStateEquals,
  naifStateSummary,
} from './state-compare-model';

const layers = <V>(desired: V, configured: V, observed: V, stale = false): NaifStateLayers<V> => ({
  desired,
  configured,
  observed,
  stale,
});

describe('naifStateEquals', () => {
  it('holds numbers, strings and booleans strictly', () => {
    expect(naifStateEquals(4, 4)).toBe(true);
    expect(naifStateEquals(4, 5)).toBe(false);
    expect(naifStateEquals(0, -0), '0 and -0 say the same').toBe(true);
    expect(naifStateEquals(4, '4'), 'a number is not its digits').toBe(false);
    expect(naifStateEquals('ReFS · 64 KB', 'ReFS · 64 KB')).toBe(true);
    expect(naifStateEquals('ReFS', 'refs'), 'case counts').toBe(false);
    expect(naifStateEquals(true, true)).toBe(true);
    expect(naifStateEquals(true, false)).toBe(false);
    expect(naifStateEquals(false, 0), 'false is not 0').toBe(false);
  });

  it('takes every empty value as the same — each is drawn as "—"', () => {
    const empties = [null, undefined, '', NaN];
    for (const a of empties) {
      for (const b of empties) {
        expect(naifStateEquals(a, b), `${String(a)} = ${String(b)}`).toBe(true);
      }
    }
    expect(naifStateEquals(null, 0), 'zero is a value').toBe(false);
    expect(naifStateEquals('', ' '), 'a space is a value').toBe(false);
    expect(naifStateEquals(undefined, false), 'false is a value').toBe(false);
    expect(naifStateEquals('None', null), '"None" is a word, not nothing').toBe(false);
  });

  it('compares dates by their instant', () => {
    const a = new Date(Date.UTC(2026, 11, 2, 9, 5));
    expect(naifStateEquals(a, new Date(a.getTime()))).toBe(true);
    expect(naifStateEquals(a, new Date(a.getTime() + 1000))).toBe(false);
  });

  it('compares arrays item by item, in order', () => {
    expect(naifStateEquals(['N01', 'N02'], ['N01', 'N02'])).toBe(true);
    expect(naifStateEquals(['N01', 'N02'], ['N02', 'N01']), 'order counts').toBe(false);
    expect(naifStateEquals(['N01'], ['N01', 'N02'])).toBe(false);
    expect(naifStateEquals([1, [2, 3]], [1, [2, 3]]), 'nested').toBe(true);
    expect(naifStateEquals([], [])).toBe(true);
  });

  it('compares plain objects key by key', () => {
    expect(naifStateEquals({ size: 64, fs: 'ReFS' }, { fs: 'ReFS', size: 64 })).toBe(true);
    expect(naifStateEquals({ size: 64 }, { size: 4 })).toBe(false);
    expect(naifStateEquals({ size: 64 }, { size: 64, fs: 'ReFS' })).toBe(false);
    expect(naifStateEquals({ a: undefined }, { b: undefined }), 'keys, not only values').toBe(
      false,
    );
    expect(naifStateEquals({ owners: ['N01'] }, { owners: ['N01'] })).toBe(true);
  });

  it('holds other objects by identity only', () => {
    class Policy {
      constructor(readonly name: string) {}
    }
    const p = new Policy('QoS-TnD-Standard');
    expect(naifStateEquals(p, p)).toBe(true);
    expect(naifStateEquals(p, new Policy('QoS-TnD-Standard'))).toBe(false);
    expect(naifStateEquals([1], { 0: 1 }), 'an array is not an object like it').toBe(false);
  });
});

describe('naifStateCompare — the comparison rule (spec §13, mandatory)', () => {
  it('desired = configured = observed: in sync, nothing highlighted, no action', () => {
    expect(naifStateCompare(layers(4, 4, 4))).toEqual<NaifStateComparison>({
      state: 'in-sync',
      highlight: { configured: false, observed: false },
      action: null,
    });
  });

  it('desired ≠ configured (configured = observed): pending apply, Configured highlighted, Apply', () => {
    expect(naifStateCompare(layers('QoS-TnD-Standard', null, null))).toEqual<NaifStateComparison>({
      state: 'pending',
      highlight: { configured: true, observed: false },
      action: 'apply',
    });
  });

  it('configured ≠ observed (desired = configured): drift, Observed highlighted, Remediate', () => {
    expect(naifStateCompare(layers(2048, 2048, 512))).toEqual<NaifStateComparison>({
      state: 'drift',
      highlight: { configured: false, observed: true },
      action: 'remediate',
    });
  });

  it('both differ (all three different): drift wins, both cells highlighted, Apply mends both', () => {
    expect(naifStateCompare(layers('Gold', 'Standard', 'None'))).toEqual<NaifStateComparison>({
      state: 'drift',
      highlight: { configured: true, observed: true },
      action: 'apply',
    });
  });

  it('both differ (desired = observed ≠ configured): the same — drift, both, Apply', () => {
    const c = naifStateCompare(layers(4096, 2048, 4096));
    expect(c.state).toBe('drift');
    expect(c.highlight).toEqual({ configured: true, observed: true });
    expect(c.action, 'apply writes 4096 and all three agree').toBe('apply');
  });

  it('desired ≠ observed alone, through configured, is never in sync', () => {
    // desired = configured, configured ≠ observed ⇒ desired ≠ observed: drift.
    expect(naifStateCompare(layers(true, true, false)).state).toBe('drift');
  });

  it('takes empty values as equal: nothing everywhere is in sync', () => {
    expect(naifStateCompare(layers(null, undefined, '')).state).toBe('in-sync');
    expect(naifStateCompare(layers(null, null, 'None')).state, '"None" is a value').toBe('drift');
  });

  it('reads booleans, arrays and objects with the default equality', () => {
    expect(naifStateCompare(layers(true, true, true)).state).toBe('in-sync');
    expect(naifStateCompare(layers(['N01', 'N04'], ['N01', 'N04'], ['N01', 'N04'])).state).toBe(
      'in-sync',
    );
    expect(naifStateCompare(layers(['N01', 'N04'], ['N01', 'N04'], ['N01'])).state).toBe('drift');
    expect(naifStateCompare(layers({ fs: 'ReFS' }, { fs: 'NTFS' }, { fs: 'NTFS' })).state).toBe(
      'pending',
    );
  });

  it("uses the app's equality when it gives one", () => {
    // A tolerance: within 1% is the same.
    const near = (a: number, b: number) => Math.abs(a - b) <= Math.abs(a) * 0.01;
    expect(naifStateCompare(layers(80, 80, 80.4), near).state).toBe('in-sync');
    expect(naifStateCompare(layers(80, 80, 82), near).state).toBe('drift');
    // A case-blind name.
    const blind = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
    expect(naifStateCompare(layers('ReFS', 'refs', 'REFS'), blind).state).toBe('in-sync');
  });

  it('asks the equality only about neighbouring layers', () => {
    const asked: string[] = [];
    const equals = (a: string, b: string) => {
      asked.push(`${a}|${b}`);
      return a === b;
    };
    naifStateCompare(layers('d', 'c', 'o'), equals);
    expect(asked.sort()).toEqual(['c|o', 'd|c']);
  });

  it('never calls stale data in sync: unknown, nothing highlighted, no action', () => {
    expect(naifStateCompare(layers(4, 4, 4, true))).toEqual<NaifStateComparison>({
      state: 'unknown',
      highlight: { configured: false, observed: false },
      action: null,
    });
  });

  it('cannot see drift in a stale observation', () => {
    const c = naifStateCompare(layers(2048, 2048, 512, true));
    expect(c.state).toBe('unknown');
    expect(c.highlight.observed, 'an old value is grey, not watch').toBe(false);
    expect(c.action).toBeNull();
  });

  it('still knows a pending apply without an observation', () => {
    expect(
      naifStateCompare(layers('Gold', 'Standard', 'Standard', true)),
    ).toEqual<NaifStateComparison>({
      state: 'pending',
      highlight: { configured: true, observed: false },
      action: 'apply',
    });
  });
});

describe('naifStateSummary', () => {
  it('counts each row once, in its one state', () => {
    const rows = [
      naifStateCompare(layers(4, 4, 4)),
      naifStateCompare(layers(80, 80, 80)),
      naifStateCompare(layers('QoS', null, null)),
      naifStateCompare(layers('ReFS', 'ReFS', 'ReFS')),
      naifStateCompare(layers(2048, 2048, 512)),
      naifStateCompare(layers('N01', 'N01', 'N01')),
    ];
    expect(naifStateSummary(rows)).toEqual({
      drift: 1,
      pending: 1,
      inSync: 4,
      unknown: 0,
      total: 6,
    });
  });

  it('adds a row where both differ to drift only, so the counts sum to the rows', () => {
    const s = naifStateSummary([
      naifStateCompare(layers('Gold', 'Standard', 'None')),
      naifStateCompare(layers(1, 1, 1, true)),
    ]);
    expect(s).toEqual({ drift: 1, pending: 0, inSync: 0, unknown: 1, total: 2 });
    expect(s.drift + s.pending + s.inSync + s.unknown).toBe(s.total);
  });

  it('is all zeros for no rows', () => {
    expect(naifStateSummary([])).toEqual({ drift: 0, pending: 0, inSync: 0, unknown: 0, total: 0 });
  });
});
