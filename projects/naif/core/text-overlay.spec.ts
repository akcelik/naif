import { naifTextOverlay } from './text-overlay';

interface Words {
  lang: string;
  columns: { task: string; object: string };
  states: Record<'done' | 'failed', string>;
  units: readonly string[];
  ago: (n: number) => string;
}

const EN: Words = {
  lang: 'en',
  columns: { task: 'Task', object: 'Object' },
  states: { done: 'Done', failed: 'Failed' },
  units: ['d', 'h'],
  ago: (n) => `${n} s ago`,
};

describe('naifTextOverlay', () => {
  it('lays a group’s words over the base one by one, at any depth', () => {
    const out = naifTextOverlay(EN, { lang: 'tr', columns: { task: 'Görev' } });
    expect(out.lang).toBe('tr');
    expect(out.columns).toEqual({ task: 'Görev', object: 'Object' });
    expect(out.states, 'a group not given is the base’s own').toBe(EN.states);
    expect(EN.columns.task, 'the base is not touched').toBe('Task');
  });

  it('takes a list or a function whole', () => {
    const ago = (n: number) => `${n} sn önce`;
    const out = naifTextOverlay(EN, { units: ['g'], ago });
    expect(out.units).toEqual(['g']);
    expect(out.ago).toBe(ago);
  });

  it('keeps the base’s word where one is given as undefined, and the base where none is given', () => {
    expect(naifTextOverlay(EN, { lang: undefined }).lang).toBe('en');
    expect(naifTextOverlay(EN, null)).toBe(EN);
    expect(naifTextOverlay(EN, undefined)).toBe(EN);
  });
});
