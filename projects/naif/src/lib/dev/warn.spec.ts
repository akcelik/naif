import { naifForgetWarnings, naifWarn } from './warn';

describe('naifWarn', () => {
  afterEach(() => naifForgetWarnings());

  it('is live under test (ngDevMode), so the components’ diagnostics are exercised', () => {
    expect(typeof ngDevMode !== 'undefined' && !!ngDevMode).toBe(true);
  });

  it('says it once a page, under the component’s own name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    naifWarn('naif-icon', 'Unknown icon "x".');
    naifWarn('naif-icon', 'Unknown icon "x".');
    naifWarn('naif-icon', 'Unknown icon "y".');
    expect(warn.mock.calls.map((c) => c[0])).toEqual([
      '[naif-icon] Unknown icon "x".',
      '[naif-icon] Unknown icon "y".',
    ]);
    warn.mockRestore();
  });

  it('keeps a changing message to one warning by its key', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    naifWarn('naif-datagrid', '3 rows have no id.', 'no-id');
    naifWarn('naif-datagrid', '4 rows have no id.', 'no-id');
    expect(warn).toHaveBeenCalledTimes(1);
    naifForgetWarnings();
    naifWarn('naif-datagrid', '4 rows have no id.', 'no-id');
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('is silent when ngDevMode is off (production)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const g = globalThis as { ngDevMode?: unknown };
    const saved = g.ngDevMode;
    g.ngDevMode = false;
    try {
      naifWarn('naif-icon', 'Unknown icon "z".');
    } finally {
      g.ngDevMode = saved;
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
