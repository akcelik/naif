import {
  NaifDatagridColumn,
  naifCapacity,
  naifDatagridCompare,
  naifDatagridKeepOrder,
  naifDatagridSegments,
  naifDatagridSort,
  naifDatagridValueOf,
} from './datagrid-model';

interface Row {
  id: number;
  name: string;
  cpu: number | null;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const rows: Row[] = [
  { id: 1, name: 'HV-DC2-N10', cpu: 40 },
  { id: 2, name: 'HV-DC2-N2', cpu: null },
  { id: 3, name: 'hv-dc2-n1', cpu: 71 },
  { id: 4, name: 'HV-DC2-N3', cpu: 40 },
];
const columns: NaifDatagridColumn<Row>[] = [
  { key: 'name', label: 'Name' },
  { key: 'cpu', label: 'CPU', numeric: true },
];
const ids = (list: Row[]) => list.map((r) => r.id);

describe('datagrid model', () => {
  it('reads a value by accessor, else by key', () => {
    expect(naifDatagridValueOf({ key: 'name', label: 'Name' }, rows[0])).toBe('HV-DC2-N10');
    expect(
      naifDatagridValueOf({ key: 'x', label: 'X', value: (r: Row) => r.id * 2 }, rows[1]),
    ).toBe(4);
  });

  it('compares numbers as numbers, words naturally, and puts empty values last', () => {
    expect(naifDatagridCompare(9, 10, collator)).toBeLessThan(0);
    expect(naifDatagridCompare('N2', 'N10', collator), 'natural order').toBeLessThan(0);
    expect(naifDatagridCompare(null, 1, collator)).toBeGreaterThan(0);
    expect(naifDatagridCompare('', '', collator)).toBe(0);
  });

  it('counts a date that is not one as empty, so one bad time cannot scramble a sort', () => {
    const at = (s: string) => ({ id: s, at: new Date(s) });
    const list = [
      at('2026-12-01T10:00:00Z'),
      at('garbage'),
      at('2026-12-01T12:00:00Z'),
      at('2026-12-01T08:00:00Z'),
      at(''),
      at('2026-12-01T11:00:00Z'),
    ];
    const sorted = naifDatagridSort(
      list,
      { key: 'at', dir: 'desc' },
      [{ key: 'at', label: 'Time' }],
      collator,
    );
    expect(sorted.map((r) => r.id)).toEqual([
      '2026-12-01T12:00:00Z',
      '2026-12-01T11:00:00Z',
      '2026-12-01T10:00:00Z',
      '2026-12-01T08:00:00Z',
      'garbage',
      '',
    ]);
  });

  it('sorts stably both ways, empty values last in either direction', () => {
    const sort = (dir: 'asc' | 'desc', key = 'cpu') =>
      ids(naifDatagridSort(rows, { key, dir }, columns, collator));
    expect(sort('asc'), 'equal values keep their order').toEqual([1, 4, 3, 2]);
    expect(sort('desc')).toEqual([3, 1, 4, 2]);
    expect(sort('asc', 'name'), 'case-blind, natural').toEqual([3, 2, 4, 1]);
    expect(ids(naifDatagridSort(rows, null, columns, collator)), 'no sort').toEqual([1, 2, 3, 4]);
    expect(ids(naifDatagridSort(rows, { key: 'nope', dir: 'asc' }, columns, collator))).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it('sorts by a column’s own comparator when it has one, over its sortValue', () => {
    const byLength: NaifDatagridColumn<Row>[] = [
      {
        key: 'name',
        label: 'Name',
        sortValue: (r) => r.id,
        comparator: (a, b) => a.name.length - b.name.length,
      },
    ];
    expect(ids(naifDatagridSort(rows, { key: 'name', dir: 'desc' }, byLength, collator))).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it('sorts by a column’s sortValue in place of its value', () => {
    const bySize: NaifDatagridColumn<Row>[] = [
      { key: 'name', label: 'Name', sortValue: (r) => -r.id },
    ];
    expect(ids(naifDatagridSort(rows, { key: 'name', dir: 'asc' }, bySize, collator))).toEqual([
      4, 3, 2, 1,
    ]);
  });

  it('keeps the order rows were shown in, with new values; new rows follow', () => {
    const fresh: Row[] = [
      { id: 4, name: 'HV-DC2-N3', cpu: 99 },
      { id: 5, name: 'HV-DC2-N5', cpu: 1 },
      { id: 1, name: 'HV-DC2-N10', cpu: 2 },
    ];
    const kept = naifDatagridKeepOrder(rows, fresh, (r) => r.id);
    expect(ids(kept)).toEqual([1, 4, 5]);
    expect(kept[0].cpu, 'the new value').toBe(2);
  });

  it('puts a new row where the fresh order puts it, not after every held row', () => {
    const row = (id: number): Row => ({ id, name: `E-${id}`, cpu: id });
    // A live stream, newest first: 9 and 8 arrived while 1–5 were held.
    const shown = [5, 4, 3, 2, 1].map(row);
    expect(ids(naifDatagridKeepOrder(shown, [9, 8, 5, 4, 3, 2, 1].map(row), (r) => r.id))).toEqual([
      9, 8, 5, 4, 3, 2, 1,
    ]);
    // In the middle: right after the row before it in the fresh order, and
    // a run of new rows stays together in that order.
    expect(ids(naifDatagridKeepOrder(shown, [5, 4, 7, 6, 3, 2, 1].map(row), (r) => r.id))).toEqual([
      5, 4, 7, 6, 3, 2, 1,
    ]);
    // The held rows keep the order they were shown in, though the fresh
    // order has moved them; a new row follows its predecessor wherever
    // that is held.
    const moved = [1, 2, 3, 6, 4, 5].map(row);
    expect(ids(naifDatagridKeepOrder(shown, moved, (r) => r.id))).toEqual([5, 4, 3, 6, 2, 1]);
    // Gone rows go; nothing held left, the fresh order stands.
    expect(ids(naifDatagridKeepOrder(shown, [8, 7].map(row), (r) => r.id))).toEqual([8, 7]);
  });

  it('cuts rows into runs of the same section, in order', () => {
    const day = (r: Row) =>
      r.id < 3
        ? { key: 'today', title: 'Today' }
        : { key: 'y', title: 'Yesterday', description: '30 Nov' };
    const runs = naifDatagridSegments(rows, day);
    expect(runs.map((s) => [s.key, ids(s.rows)])).toEqual([
      ['g:today', [1, 2]],
      ['g:y', [3, 4]],
    ]);
    expect(runs[1].section?.description).toBe('30 Nov');
    expect(naifDatagridSegments(rows, null), 'no sections: one run').toHaveLength(1);
    const again = naifDatagridSegments([rows[0], rows[2], rows[1]], day);
    expect(
      again.map((s) => s.key),
      'a key met again is a run of its own',
    ).toEqual(['g:today', 'g:y', 'g:today#1']);
  });

  it('writes a capacity 1024-based: whole from 100, two decimals below (spec §9)', () => {
    expect(naifCapacity(157_840_048_128, 'en')).toEqual({ value: '147', unit: 'GB' });
    expect(naifCapacity(5.86 * 1024 ** 4, 'en')).toEqual({ value: '5.86', unit: 'TB' });
    expect(naifCapacity(2 * 1024 ** 4, 'en')).toEqual({ value: '2.00', unit: 'TB' });
    expect(naifCapacity(41 * 1024 ** 3, 'en')).toEqual({ value: '41.0', unit: 'GB' });
    expect(naifCapacity(9.997 * 1024 ** 3, 'en')).toEqual({ value: '10.0', unit: 'GB' });
    expect(naifCapacity(99.97 * 1024 ** 3, 'en')).toEqual({ value: '100', unit: 'GB' });
    expect(naifCapacity(512, 'en')).toEqual({ value: '512', unit: 'B' });
    expect(naifCapacity(NaN, 'en').value).toBe('');
  });
});
