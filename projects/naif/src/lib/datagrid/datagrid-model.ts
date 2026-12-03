/*
 * The datagrid's data (spec §12): its columns, filters and actions, and the
 * pure steps the grid runs on the client — read a value, sort, page, group.
 * Kept apart from the component so they can be read, and tested, alone.
 */

/** A row's identity: what selection, focus and live updates hold on to. */
export type NaifDatagridId = string | number;

/**
 * A cell's or a row's tone (spec §9, §12). Colour is state: `watch` and
 * `critical` when a threshold is passed (500 weight), `accent` for what waits
 * on the user ("not applied", 500), `muted` for what is closed or stale
 * (`text-tertiary`).
 */
export type NaifDatagridTone = 'muted' | 'accent' | 'watch' | 'critical';

export type NaifDatagridSortDir = 'asc' | 'desc';

/** The sort: one column, one direction. */
export interface NaifDatagridSort {
  key: string;
  dir: NaifDatagridSortDir;
}

/** A value said with its unit, the unit in its own quieter span ("147" + "GB"). */
export interface NaifDatagridValue {
  value: string;
  unit?: string | null;
}

/**
 * A column (spec §12): `{ key, label, group?, align?, mono?, width?,
 * sortable? }` and what the grid needs to draw its cells without a template.
 */
// The row type defaults to `any` so a column list can be written for rows the
// grid infers from its `rows`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridColumn<T = any> {
  /** Unique among the columns: the sort key, the template key, and `row[key]` by default. */
  key: string;
  /** The header word, drawn as a LABEL. */
  label: string;
  /** Consecutive columns with the same group share a header cell above them (`scope="colgroup"`). */
  group?: string;
  /** `end` for numbers (the default for `numeric`), `start` otherwise. */
  align?: 'start' | 'end';
  /** A number: right-aligned, tabular, written with `Intl.NumberFormat`; sorts as a number. */
  numeric?: boolean;
  /** Host, ID, path: mono 12.5. */
  mono?: boolean;
  /** The column's CSS width (`120px`, `22%`), on its `<col>`. */
  width?: string;
  /** A native button in the header sorts by it; `aria-sort` says how. */
  sortable?: boolean;
  /** The value: what is sorted, searched and drawn. `row[key]` without it. */
  value?: (row: T) => unknown;
  /** What the cell says; a `{ value, unit }` puts the unit in its own span. Empty says "—". */
  format?: (value: unknown, row: T) => string | NaifDatagridValue | null | undefined;
  /** A unit after every value of the column, in its own span: "GB". */
  unit?: string;
  /** A second line under the value, 12 `text-tertiary` ("Windows Server 2022"). */
  sub?: (row: T) => string | null | undefined;
  /** The value at 500: the row's name. */
  strong?: boolean;
  /** The cell's own tone; only this cell takes it (a threshold breach). */
  tone?: (row: T) => NaifDatagridTone | null | undefined;
  /** A 48px meter before the value, a percentage 0–100 (spec §9). */
  meter?: boolean;
  /** Where the value turns `watch`: the meter's notch. Policy data, from the API. */
  threshold?: number | ((row: T) => number | null | undefined);
  /** A `line-row` on its left, as the first column of a group has, without a group header. */
  separated?: boolean;
  /** The value may wrap to more lines (a failed event's explanation). */
  wrap?: boolean;
  /** Listed in the columns menu. The first column is not, unless it says so. */
  hideable?: boolean;
  /** The header word for assistive technology only. */
  labelHidden?: boolean;
  /** Sort by this instead of comparing values. */
  compare?: (a: T, b: T) => number;
}

/**
 * A filter of the toolbar's segmented (spec §12): "All 214 · Running 189 ·
 * Stopped 25 · Drift 9". A troubled filter carries its status `tone`. On
 * the client, `predicate` chooses its rows and `count` may be left out.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridFilter<T = any> {
  id: string;
  label: string;
  count?: number;
  tone?: 'watch' | 'critical';
  predicate?: (row: T) => boolean;
}

/** An action on the selection, in the band (spec §12). `danger` is the destructive one. */
export interface NaifDatagridBulkAction {
  id: string;
  label: string;
  tone?: 'default' | 'danger';
  /** Not allowed, and why: stays on screen, `aria-disabled`, the reason in its tooltip. */
  disabledReason?: string;
}

/** A bulk action ran on these rows. */
export interface NaifDatagridBulkEvent {
  id: string;
  ids: NaifDatagridId[];
}

/**
 * What a grid on the server side asks for (spec §12, large data): one
 * `(query)` whenever any part changes. `search` is the toolbar's search text.
 */
export interface NaifDatagridQuery {
  sort: NaifDatagridSort | null;
  filter: string | null;
  search: string;
  page: number;
  pageSize: number;
}

/**
 * A group of rows: a header row spanning the table ("TODAY 1 Dec 2026"),
 * the rows after it until the key changes. `label` is drawn as a LABEL in
 * `text-primary`, `meta` after it in 12.5 `text-tertiary`.
 */
export interface NaifDatagridGroup {
  key: string;
  label: string;
  meta?: string;
}

/** Where sorting, filtering and paging happen. `auto`: on the client up to 500 rows. */
export type NaifDatagridMode = 'auto' | 'client' | 'server';

/** Above this many rows the grid hands sorting, filtering and paging to the server (spec §12). */
export const NAIF_DATAGRID_CLIENT_LIMIT = 500;

/** A column's value for a row: its accessor, else `row[key]`. */
export function naifDatagridValueOf<T>(column: NaifDatagridColumn<T>, row: T): unknown {
  if (column.value) return column.value(row);
  return row !== null && typeof row === 'object'
    ? (row as Record<string, unknown>)[column.key]
    : undefined;
}

/** Nothing to say: null, undefined, NaN, an empty string or a date that is not one. */
export function naifDatagridIsEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (value instanceof Date && Number.isNaN(value.getTime()))
  );
}

/**
 * Two values in natural order: numbers as numbers, dates as times, words by
 * the collator ("HV-DC2-N2" before "HV-DC2-N10"). Empty values go last in
 * either direction, so a sort never opens on a column of dashes.
 */
export function naifDatagridCompare(a: unknown, b: unknown, collator: Intl.Collator): number {
  const ea = naifDatagridIsEmpty(a);
  const eb = naifDatagridIsEmpty(b);
  if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/** Rows in the sort's order; stable, so equal rows keep the order they came in. */
export function naifDatagridSort<T>(
  rows: readonly T[],
  sort: NaifDatagridSort | null,
  columns: readonly NaifDatagridColumn<T>[],
  collator: Intl.Collator,
): T[] {
  const column = sort ? columns.find((c) => c.key === sort.key) : undefined;
  if (!sort || !column) return [...rows];
  const sign = sort.dir === 'desc' ? -1 : 1;
  const indexed = rows.map((row, i) => ({ row, i }));
  indexed.sort((x, y) => {
    let d: number;
    if (column.compare) d = column.compare(x.row, y.row) * sign;
    else {
      const a = naifDatagridValueOf(column, x.row);
      const b = naifDatagridValueOf(column, y.row);
      // Empty values stay last whichever way the column is sorted.
      if (naifDatagridIsEmpty(a) || naifDatagridIsEmpty(b)) d = naifDatagridCompare(a, b, collator);
      else d = naifDatagridCompare(a, b, collator) * sign;
    }
    return d || x.i - y.i;
  });
  return indexed.map((x) => x.row);
}

/**
 * The rows in the order they were last shown (`previous`), with their new
 * values; rows that were not shown before follow, in `fresh` order. While the
 * user is working in the grid a live update changes values in place and
 * never moves a row under the pointer (spec §9).
 */
export function naifDatagridKeepOrder<T>(
  previous: readonly T[],
  fresh: readonly T[],
  id: (row: T) => NaifDatagridId,
): T[] {
  const at = new Map<NaifDatagridId, number>();
  previous.forEach((row, i) => at.set(id(row), i));
  const kept: { row: T; i: number }[] = [];
  const added: T[] = [];
  for (const row of fresh) {
    const i = at.get(id(row));
    if (i === undefined) added.push(row);
    else kept.push({ row, i });
  }
  kept.sort((x, y) => x.i - y.i);
  return [...kept.map((x) => x.row), ...added];
}

/** Consecutive rows with the same group key, in order; rows with no group form runs of their own. */
export interface NaifDatagridSegment<T> {
  key: string;
  group: NaifDatagridGroup | null;
  rows: T[];
}

export function naifDatagridSegments<T>(
  rows: readonly T[],
  groupBy: ((row: T) => NaifDatagridGroup | null | undefined) | null | undefined,
): NaifDatagridSegment<T>[] {
  if (!groupBy) return [{ key: '', group: null, rows: [...rows] }];
  const out: NaifDatagridSegment<T>[] = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const group = groupBy(row) ?? null;
    const last = out[out.length - 1];
    if (last && (last.group?.key ?? null) === (group?.key ?? null)) {
      last.rows.push(row);
      continue;
    }
    // A key met again further down is a new run: give it its own track key.
    const base = group ? `g:${group.key}` : 'none';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.push({ key: n ? `${base}#${n}` : base, group, rows: [row] });
  }
  return out;
}

const CAPACITY_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];

/**
 * A capacity in bytes, as Windows and Failover Cluster Manager write it
 * (spec §9, K-18): 1024-based, GB / TB, three figures — "147 GB", "41.0 GB",
 * "5.86 TB". The unit comes apart, for its own span.
 *
 *   naifCapacity(157_840_048_128)  →  { value: '147', unit: 'GB' }
 */
export function naifCapacity(bytes: number, locale?: string): NaifDatagridValue {
  if (!Number.isFinite(bytes)) return { value: '', unit: null };
  let n = Math.abs(bytes);
  let u = 0;
  while (n >= 1024 && u < CAPACITY_UNITS.length - 1) {
    n /= 1024;
    u++;
  }
  // Three figures, as Windows writes them (K-18): 5.86 TB, 41.0 GB, 147 GB.
  // The thresholds are where the rounded value gains a figure (9.996 → 10.0).
  const digits = u === 0 || n >= 99.95 ? 0 : n >= 9.995 ? 1 : 2;
  const value = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.sign(bytes) * n);
  return { value, unit: CAPACITY_UNITS[u] };
}
