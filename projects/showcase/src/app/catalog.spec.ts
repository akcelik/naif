import { COMPONENTS, PHASES, TABS } from './catalog';
import { routes } from './app.routes';

describe('showcase catalog', () => {
  const paths = new Set(routes.map((r) => r.path));

  it('every tab has a page', () => {
    for (const tab of TABS) {
      const path = tab.id === 'giris' ? '' : tab.id;
      expect(paths.has(path), tab.id).toBe(true);
    }
  });

  it('every component that says it has a page points at a tab that exists', () => {
    for (const c of COMPONENTS.filter((x) => x.path)) {
      expect(paths.has(c.path!.slice(1)), c.name).toBe(true);
    }
  });

  it('at most one phase is under way, the phases before it done and after it pending', () => {
    expect(PHASES.filter((p) => p.progress === 'active').length).toBeLessThanOrEqual(1);
    const found = PHASES.findIndex((p) => p.progress !== 'done');
    const open = found < 0 ? PHASES.length : found;
    expect(PHASES.slice(0, open).every((p) => p.progress === 'done')).toBe(true);
    expect(PHASES.slice(open + 1).every((p) => p.progress === 'pending')).toBe(true);
  });
});
