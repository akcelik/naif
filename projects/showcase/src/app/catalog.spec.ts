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

  it('one phase is under way at a time, and the phases before it are done', () => {
    const active = PHASES.findIndex((p) => p.progress === 'active');
    expect(PHASES.filter((p) => p.progress === 'active').length).toBe(1);
    expect(PHASES.slice(0, active).every((p) => p.progress === 'done')).toBe(true);
    expect(PHASES.slice(active + 1).every((p) => p.progress === 'pending')).toBe(true);
  });
});
