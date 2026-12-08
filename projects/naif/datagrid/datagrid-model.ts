/*
 * The datagrid's vocabulary (spec §12, K-61): UIStruct's columns, feature
 * objects, the state it keeps and the shapes its outputs carry, under Naif's
 * prefix — and the pure steps the grid runs on the client (read a value,
 * sort, keep the order, cut into sections). Kept apart from the component so
 * they can be read, and tested, alone.
 */
import { InjectionToken, Provider } from '@angular/core';
import { ɵnaifIsEmpty as naifIsEmpty, type NaifStatus } from '@akcelik/naif/core';

/** A row's identity as a page writes it: what selection, focus and live updates hold on to. */
export type NaifDatagridId = string | number;

/**
 * How the grid finds a row's identity (UIStruct `StrctRowId`): a property
 * key (`rowId="id"`) or a function. Without one a row is itself — its object.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type NaifRowId<T = any> = string | ((row: T) => unknown);

/**
 * A cell's or a row's status (spec §9, §12). Colour is state: `warning` and
 * `critical` when a threshold is passed (500 weight), `accent` for what waits
 * on the user ("not applied", 500), `muted` for what is closed or stale
 * (`text-tertiary`).
 */
export type NaifDatagridStatus = 'muted' | 'accent' | 'warning' | 'critical';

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
 * A column (UIStruct `StrctDatagridColumn`, spec §12). UIStruct's fields
 * first, then Naif's own way of drawing a cell without a template.
 *
 * What a cell says is worked out once per row object and kept until the
 * rows or the columns change, so a big grid pays for a cell once. A column's
 * function (`editorOptions`, `format`, `value` …) that reads a signal is not
 * asked again when that signal changes: read it where the columns are made
 * (`columns = computed(() => … this.catalogue() …)`), and a new catalogue is
 * a new list of columns.
 */
// The row type defaults to `any` so a column list can be written for rows the
// grid infers from its `rows`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridColumn<T = any> {
  /** Unique among the columns: the sort key, the template key, and `row[key]`. */
  key: string;
  /** The header word, drawn as a LABEL. */
  label: string;
  /** A native button in the header sorts by it; `aria-sort` says how. */
  sortable?: boolean;
  /** `end` for numbers (the default for `numeric`), `start` otherwise. */
  align?: 'start' | 'center' | 'end';
  /** The column's CSS width (`120px`, `22%`). */
  width?: string;
  /** The user may drag this column's edge; the grid's `resizable` by default. */
  resizable?: boolean;
  /** Held against sideways scroll. Mark leading columns; give each but the last a px `width`. */
  sticky?: boolean;
  /** A filter in the header: contains-text, or the `filterOptions` set. */
  filterable?: boolean;
  /** The values a header filter offers as a set of checkboxes (implies `filterable`). */
  filterOptions?: unknown[];
  /**
   * Edited in place: a double-click, Enter or F2 opens the editor; Enter or
   * leaving commits with `(cellEdit)`, Esc cancels. The grid never changes a
   * row — the page applies the value and gives the rows back.
   */
  editable?: boolean;
  /** Which editor an `editable` column opens: free text (default), a number, or one of `editorOptions`. */
  editor?: 'text' | 'number' | 'select';
  /** What this column sorts by when the cell does not show it ("1.5 TB" by its bytes). Empty sorts last. */
  sortValue?: (row: T) => unknown;
  /** The order itself, when a key is not enough. Wins over `sortValue`. */
  comparator?: (a: T, b: T) => number;
  /** What an export writes for this column; the stored value without it. */
  exportValue?: (row: T) => unknown;
  /** Stays in the list while the detail pane is open; without any, only the first column does. */
  keepInPane?: boolean;
  /** Put away until the column chooser brings it; a bound or saved `columnState` wins. */
  hidden?: boolean;
  /**
   * The choices of an `editor: 'select'` column; a function is asked per row.
   * The option shape is UIStruct's `{ value, label }`.
   */
  editorOptions?:
    | readonly { value: unknown; label: string; disabled?: boolean }[]
    | ((row: T) => readonly { value: unknown; label: string; disabled?: boolean }[]);
  /** Bounds and step of an `editor: 'number'` column. */
  editorMin?: number;
  editorMax?: number;
  editorStep?: number;
  /** Host, ID, path: mono 12.5. */
  mono?: boolean;
  /** The column's words a step quieter: `text-secondary`. */
  muted?: boolean;
  /**
   * A number: right-aligned, tabular, written with `Intl.NumberFormat`. Only
   * these columns group thousands; any other writes a number as it is (a
   * VLAN 5986, not 5,986).
   */
  numeric?: boolean;
  /** Said, quietly, where the value is empty; the grid's "—" without it, nothing when ''. */
  emptyText?: string;
  /** What a screen reader hears for `emptyText` (the glyph is not a word). */
  emptyLabel?: string;
  /** A quiet second line from `row[descriptionKey]` (12 `text-tertiary`). */
  descriptionKey?: string;

  // ── Naif's own ──
  /** Consecutive columns with the same group share a header cell above them (`scope="colgroup"`). */
  group?: string;
  /** The value: what is drawn, searched and (without `sortValue`) sorted. `row[key]` without it. */
  value?: (row: T) => unknown;
  /** What the cell says; a `{ value, unit }` puts the unit in its own span. Empty says "—". */
  format?: (value: unknown, row: T) => string | NaifDatagridValue | null | undefined;
  /** A unit after every value of the column, in its own span: "GB". */
  unit?: string;
  /** A second line under the value, worked out from the row (the function form of `descriptionKey`). */
  description?: (row: T) => string | null | undefined;
  /** The value at 500: the row's name. */
  strong?: boolean;
  /** The cell's own status; only this cell takes it (a threshold breach). */
  status?: (row: T) => NaifDatagridStatus | null | undefined;
  /** A 48px meter before the value, a percentage 0–100 (spec §9). */
  meter?: boolean;
  /** Where the value turns `warning`: the meter's notch. Policy data, from the API. */
  threshold?: number | ((row: T) => number | null | undefined);
  /** A `line-row` on its start side, as the first column of a group has, without a group header. */
  separated?: boolean;
  /**
   * The value may wrap to more lines (a failed event's explanation). Where
   * the app's values wrap (`provideNaifDatagridDefaults({ wrap:
   * 'unless-single-line' })`), `false` keeps this column's on one line.
   */
  wrap?: boolean;
  /** Listed in the column chooser. The first column, the row's header, is not, unless it says so. */
  hideable?: boolean;
  /** The header word for assistive technology only. */
  labelHidden?: boolean;
}

/** Per-column filter state (UIStruct `StrctDatagridFilters`): contains-text, or the checked set. */
export type NaifDatagridFilters = Record<string, string | unknown[]>;

/** How rows are picked (UIStruct `StrctDatagridSelection`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridSelection<T = any> {
  /** Rows can be picked at all (several, with a checkbox column). */
  enabled?: boolean;
  /** `multiple` (a checkbox column) or `single` (a radio group). */
  mode?: 'none' | 'multiple' | 'single';
  /** `none` drops the checkbox or radio column: the row itself is the control. */
  column?: 'auto' | 'none';
  /** Which rows may be picked; a string is the reason a row cannot. */
  rowSelectable?: (row: T) => boolean | string;
  /** A group header's checkbox picks the group's rows. */
  groupSelect?: boolean;
  /** Ids picked on first render. */
  initial?: readonly unknown[] | null;
}

/** How rows are paged (UIStruct `StrctDatagridPaging`). */
export interface NaifDatagridPaging {
  /** Numbered pages, or a "Load more" footer. */
  mode?: 'pages' | 'more';
  /** Rows per page; 0 shows every row. */
  pageSize?: number;
  /** `more`: there is another slice to ask for. */
  hasMore?: boolean;
  /** `more`: the next slice is on its way. */
  loadingMore?: boolean;
  /** `more`: how many rows there are in all. */
  moreTotal?: number | null;
  /**
   * The server sorts, filters and pages; the grid asks with `(lazyLoad)`.
   * Unset, the grid hands them over by itself past 500 rows when the page
   * listens to `(lazyLoad)` (spec §12, large data); `false` keeps them here.
   */
  lazy?: boolean;
  /** `lazy`: the row count the server reports. */
  total?: number | null;
}

/** The detail pane beside the rows (UIStruct `StrctDatagridPane`). */
export interface NaifDatagridPane {
  /** Draw the pane. */
  enabled?: boolean;
  /** The list's width beside it — a length or a percentage. */
  listWidth?: string;
  /** Under this grid width (px) the pane takes the list's place. */
  takeoverWidth?: number;
}

/** Virtual scrolling (UIStruct `StrctDatagridVirtual`): an object turns it on. */
export interface NaifDatagridVirtual {
  /** Draw only the rows in view. */
  enabled?: boolean;
  /** The scrolling viewport's height, px. */
  viewportHeight?: number;
  /** One row's height, px; measured when left out. */
  rowHeight?: number;
}

/** How rows are grouped (UIStruct `StrctDatagridGrouping`). */
export interface NaifDatagridGrouping {
  /** The column whose value groups the rows. */
  by?: string | null;
  /** The groups the page declares, in its own order. */
  groups?: readonly NaifDatagridGroup[] | null;
  /** Draw a declared group no row landed in. */
  showEmpty?: boolean;
  /** The row property that holds child rows (a tree grid). */
  childrenKey?: string | null;
}

/** The quick filter (UIStruct `StrctDatagridFiltering`). */
export interface NaifDatagridFiltering {
  /** Draw the quick filter field in the toolbar. */
  quick?: boolean;
  /** The columns it searches; every column without it. */
  fields?: string[] | null;
  /** Which end of the toolbar it sits at: `end`, beside the tools, unless told `start` (K-83). */
  align?: 'start' | 'end';
}

/** Remembered state (UIStruct `StrctDatagridState`). */
export interface NaifDatagridState {
  /** Storage key: the grid restores and keeps its columns under `naif-dg:<key>`. */
  key?: string | null;
  /** Draw the refresh button; it sends `(syncChange)`. */
  sync?: boolean;
}

/** What the grid wants loaded on the server (UIStruct `StrctDatagridLazyState`). */
export interface NaifDatagridLazyState {
  /** From 1. */
  page: number;
  pageSize: number;
  sortKey: string | null;
  sortDir: NaifDatagridSortDir;
  /** The per-column filters (an empty object when none). */
  filters: NaifDatagridFilters;
  /** The quick filter's words ('' when none). */
  quickFilter: string;
  /** The toolbar scope's id (Naif's segmented filter), null without scopes. */
  scope?: string | null;
}

/**
 * A group the page declares beside `grouping.by` (UIStruct
 * `StrctDatagridGroup`): its order, its words, a status, a note, folded or
 * not, and a count of the page's own.
 */
export interface NaifDatagridGroup {
  /** The `grouping.by` column's value this group holds. */
  value: unknown;
  /** Shown instead of the raw value. */
  label?: string;
  /** Colours the label and the count: colour is state. */
  status?: NaifStatus;
  /** One quiet line after the count. */
  note?: string;
  /** Starts folded. */
  collapsed?: boolean;
  /** Shown instead of the row count — a server's total. */
  count?: number;
}

/** The user's column preferences (UIStruct `StrctDatagridColumnState`): widths, hidden, order, sort. */
export interface NaifDatagridColumnState {
  widths?: Record<string, number>;
  hidden?: string[];
  order?: string[];
  /** The column the user sorted by, and which way. */
  sortKey?: string | null;
  sortDir?: 'asc' | 'desc';
}

/** An edit was committed (UIStruct's `(cellEdit)`): the grid never changes the row itself. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridCellEdit<T = any> {
  row: T;
  column: NaifDatagridColumn<T>;
  /** The committed value as text. */
  value: string;
  /** The same commit, typed: a number editor's number, a select editor's option value. */
  typedValue: unknown;
  previous: unknown;
}

/**
 * Defaults an app states once instead of on every grid (UIStruct
 * `StrctDatagridDefaults`). A grid's own binding still wins:
 * `[maxHeight]="null"` takes one grid out of a `'fill'` policy.
 */
export interface NaifDatagridDefaults {
  /** px, or `'fill'`: the room left in the nearest scrolling ancestor. */
  maxHeight?: number | 'fill' | null;
  /** The least a `'fill'` grid is given, px. 280 by default. */
  fillMin?: number;
  /**
   * How wide a grid's table is (K-78). `'content'`, the default: at least
   * its one-line width — every value whole on one line, a stated width
   * kept — and it scrolls sideways inside the sheet below that. `'sheet'`:
   * the sheet's width. A stated width stands where the row fits and gives
   * way toward its column's content where it does not, as UIStruct's
   * shares did; a column that states none takes what is left, never
   * narrower than its header. Text is not cut for it: what cannot wrap
   * still holds its line, and the table scrolls only then, or once a
   * column has been dragged. A grid's own `minWidth` wins.
   */
  fit?: 'content' | 'sheet';
  /**
   * Which values wrap (K-78). `'columns'`, the default: those of a column
   * that says `wrap`. `'unless-single-line'`: every value of a grid that is
   * not `singleLine`, as UIStruct's did, but a number with its unit, a
   * name of a machine (`mono`) and a column that says `wrap: false`; a
   * grid whose values wrap is not held at its one-line width either. A
   * `singleLine` grid keeps its ellipsis and its tooltip.
   */
  wrap?: 'columns' | 'unless-single-line';
}

export const NAIF_DATAGRID_DEFAULTS = new InjectionToken<NaifDatagridDefaults>(
  'NAIF_DATAGRID_DEFAULTS',
);

/** The app's datagrid defaults: `providers: [provideNaifDatagridDefaults({ maxHeight: 'fill' })]`. */
export function provideNaifDatagridDefaults(defaults: NaifDatagridDefaults): Provider {
  return { provide: NAIF_DATAGRID_DEFAULTS, useValue: defaults };
}

/**
 * A scope of the toolbar's segmented (spec §12, Naif's own): "All 214 ·
 * Running 189 · Stopped 25 · Drift 9". A troubled scope carries its
 * `status`. On the client, `predicate` chooses its rows and `count` may be
 * left out.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridScope<T = any> {
  id: string;
  label: string;
  count?: number;
  status?: 'warning' | 'critical';
  predicate?: (row: T) => boolean;
}

/** An action on the selection, in the band (spec §12). `critical` is the destructive one. */
export interface NaifDatagridBulkAction<T = unknown> {
  id: string;
  label: string;
  tone?: 'default' | 'critical';
  /** Not allowed now: with a `disabledReason` it stays on screen, `aria-disabled`. */
  disabled?: boolean;
  /**
   * Why it is not allowed, said while `disabled`: the reason in its tooltip.
   * A reason alone never disables (K-64).
   */
  disabledReason?: string;
  /**
   * Whether it fits the picked rows (K-82): `true` turns it on; a sentence
   * keeps it off and is said as its reason — "Only machines that are off can
   * be started." Not given, any pick turns it on. With nothing picked every
   * bulk action is off.
   */
  when?: (rows: readonly T[]) => true | string;
}

/** A bulk action ran on these rows' ids. */
export interface NaifDatagridBulkEvent {
  id: string;
  ids: unknown[];
}

/**
 * A section of rows (Naif's own, the ledger's days): a header row spanning
 * the table ("TODAY 1 Dec 2026"), the rows after it until the key changes.
 * `title` is drawn as a LABEL in `text-primary`, `description` after it in
 * 12.5 `text-tertiary`. Not UIStruct's collapsible `grouping`.
 */
export interface NaifDatagridSection {
  key: string;
  title: string;
  description?: string;
}

/** Above this many rows the grid hands sorting, filtering and paging to the server (spec §12). */
export const NAIF_DATAGRID_CLIENT_LIMIT = 500;

/** A column's value for a row: its accessor, else `row[key]`. */
export function naifDatagridValueOf<T>(column: NaifDatagridColumn<T>, row: T): unknown {
  if (column.value) return column.value(row);
  return row !== null && typeof row === 'object'
    ? (row as Record<string, unknown>)[column.key]
    : undefined;
}

/** What a column sorts a row by: `sortValue`, else its value. */
export function naifDatagridSortValueOf<T>(column: NaifDatagridColumn<T>, row: T): unknown {
  return column.sortValue ? column.sortValue(row) : naifDatagridValueOf(column, row);
}

/**
 * Two values in natural order: numbers as numbers, dates as times, words by
 * the collator ("HV-DC2-N2" before "HV-DC2-N10"). Empty values go last in
 * either direction, so a sort never opens on a column of dashes.
 */
export function naifDatagridCompare(a: unknown, b: unknown, collator: Intl.Collator): number {
  const ea = naifIsEmpty(a);
  const eb = naifIsEmpty(b);
  if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/**
 * Rows in the sort's order; stable, so equal rows keep the order they came
 * in. A key with no column of its own sorts by `row[key]`.
 */
export function naifDatagridSort<T>(
  rows: readonly T[],
  sort: NaifDatagridSort | null,
  columns: readonly NaifDatagridColumn<T>[],
  collator: Intl.Collator,
): T[] {
  if (!sort) return [...rows];
  const column: NaifDatagridColumn<T> = columns.find((c) => c.key === sort.key) ?? {
    key: sort.key,
    label: sort.key,
  };
  const sign = sort.dir === 'desc' ? -1 : 1;
  const indexed = rows.map((row, i) => ({ row, i }));
  indexed.sort((x, y) => {
    let d: number;
    if (column.comparator) d = column.comparator(x.row, y.row) * sign;
    else {
      const a = naifDatagridSortValueOf(column, x.row);
      const b = naifDatagridSortValueOf(column, y.row);
      // Empty values stay last whichever way the column is sorted.
      if (naifIsEmpty(a) || naifIsEmpty(b)) d = naifDatagridCompare(a, b, collator);
      else d = naifDatagridCompare(a, b, collator) * sign;
    }
    return d || x.i - y.i;
  });
  return indexed.map((x) => x.row);
}

/**
 * The rows in the order they were last shown (`previous`), with their new
 * values. While the user is working in the grid a live update changes values
 * in place and never moves a row under the pointer (spec §9). A row that was
 * not shown before goes where the fresh order (`fresh`: sorted, or as the
 * source gives it) puts it: right after the nearest row before it in that
 * order, or first when there is none. A live stream newest first takes its
 * new events at the top, not after every held row. Linear after the sort.
 */
export function naifDatagridKeepOrder<T>(
  previous: readonly T[],
  fresh: readonly T[],
  id: (row: T) => unknown,
): T[] {
  const at = new Map<unknown, number>();
  previous.forEach((row, i) => at.set(id(row), i));
  // Each held row with the new rows that follow it; those before them all.
  const kept: { row: T; i: number; after: T[] }[] = [];
  const first: T[] = [];
  let anchor = first;
  for (const row of fresh) {
    const i = at.get(id(row));
    if (i === undefined) anchor.push(row);
    else {
      anchor = [];
      kept.push({ row, i, after: anchor });
    }
  }
  kept.sort((x, y) => x.i - y.i);
  const out = first;
  for (const k of kept) {
    out.push(k.row);
    for (const row of k.after) out.push(row);
  }
  return out;
}

/** Consecutive rows with the same section key, in order; rows with no section form runs of their own. */
export interface NaifDatagridSegment<T> {
  key: string;
  section: NaifDatagridSection | null;
  rows: T[];
}

export function naifDatagridSegments<T>(
  rows: readonly T[],
  sectionOf: ((row: T) => NaifDatagridSection | null | undefined) | null | undefined,
): NaifDatagridSegment<T>[] {
  if (!sectionOf) return [{ key: '', section: null, rows: [...rows] }];
  const out: NaifDatagridSegment<T>[] = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const section = sectionOf(row) ?? null;
    const last = out[out.length - 1];
    if (last && (last.section?.key ?? null) === (section?.key ?? null)) {
      last.rows.push(row);
      continue;
    }
    // A key met again further down is a new run: give it its own track key.
    const base = section ? `g:${section.key}` : 'none';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.push({ key: n ? `${base}#${n}` : base, section, rows: [row] });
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
