import { findPlaces } from './search';

describe('showcase search', () => {
  const names = (q: string) => findPlaces(q).map((f) => f.name);

  it('finds nothing for nothing', () => {
    expect(findPlaces('')).toEqual([]);
    expect(findPlaces('   ')).toEqual([]);
  });

  it('puts a name that starts with the query first', () => {
    expect(names('tr')[0]).toBe('Tree');
    expect(names('empty')[0]).toBe('Empty state');
    expect(names('state').slice(0, 2).sort()).toEqual(['State comparison', 'State ribbon']);
  });

  it('finds a word inside a name', () => {
    expect(names('field')).toContain('Text field');
    expect(names('panel')[0]).toBe('Select panel');
  });

  it('finds a component by its class and selector, and says which', () => {
    const combo = findPlaces('NaifCombobox');
    expect(combo.map((f) => f.name)).toEqual(['Select', 'Select panel']);
    expect(combo[0].by).toBe('NaifCombobox');
    expect(findPlaces('naif-tree')[0]).toEqual(
      expect.objectContaining({ name: 'Tree', path: '/agac', anchor: 'tree', by: 'naif-tree' }),
    );
  });

  it('finds by another word for it, in English or Turkish, marks or not', () => {
    expect(names('modal')).toEqual(['Dialog']);
    expect(names('pencere')).toEqual(['Dialog', 'Window']);
    expect(names('sihirbaz')).toEqual(['Wizard']);
    expect(names('AĞAÇ')).toContain('Tree');
    expect(names('agac')).toContain('Tree');
  });

  it('finds the chapters too, and the icon goes to its own chapter', () => {
    expect(findPlaces('kontroller')[0]).toEqual(
      expect.objectContaining({ kind: 'chapter', path: '/kontroller', anchor: null }),
    );
    expect(findPlaces('icon')[0]).toEqual(
      expect.objectContaining({ name: 'Icon', path: '/ikonlar', anchor: null }),
    );
  });

  it('finds nothing for a word it does not know', () => {
    expect(findPlaces('zzz')).toEqual([]);
  });
});
