import { InjectionToken, Provider, inject } from '@angular/core';
import { NAIF_EMPTY_STATE_TEXT, NaifEmptyStateText } from '@akcelik/naif/state';

/**
 * The datagrid's own words — its tools, the selection band, the pager, the
 * loading and empty sentences, the names a screen reader hears. English by
 * default; an app in another language gives its own with
 * `provideNaifDatagridText()`. `noun` is the grid's `noun` input ("virtual
 * machines"); counts and pages arrive already formatted (`Intl.NumberFormat`).
 */
export interface NaifDatagridText {
  /** The search field's name, the filter segmented's name, the actions column's hidden head. */
  search: string;
  filterBy: string;
  actions: string;
  chooseColumns: string;
  columns: string;
  compactRows: string;
  selection: string;
  selected: (count: string) => string;
  clearSelection: string;
  select: (name: string) => string;
  /** A row with nothing to be called by, named by its place: "row 2". */
  rowAt: (place: string) => string;
  selectAll: (noun: string) => string;
  selectAllOnPage: (noun: string) => string;
  actionsFor: (name: string) => string;
  /** The sentence in place of the rows: "Loading virtual machines…". */
  loading: (noun: string) => string;
  /** The loading line's name: "Loading virtual machines". */
  loadingLine: (noun: string) => string;
  refreshing: string;
  refreshingLine: string;
  /** The empty state's heading (spec §19): "No virtual machines yet". */
  empty: (noun: string) => string;
  /** "No virtual machines match “zzz” in Running." — the query is set in bold between head and tail. */
  noMatch: (
    noun: string,
    search: string,
    filter: string | null,
  ) => {
    head: string;
    query: string;
    tail: string;
  };
  clearFilter: string;
  /** "1–8 of 214": the range is set in its own ink before the rest. */
  rangeOf: (count: string) => string;
  pages: string;
  previousPage: string;
  nextPage: string;
  firstPage: string;
  lastPage: string;
  pageOf: (page: string, pages: string) => string;
  aboveThreshold: (threshold: string) => string;
  /** Heard when the order changes: "Sorted by CPU, descending." */
  sortedBy: (column: string, dir: 'asc' | 'desc') => string;
  /** Heard when the sort is taken off. */
  unsorted: string;
  /** Heard when a filter or search settles: "3 of 214 virtual machines." */
  matching: (count: string, all: string, noun: string) => string;
}

export const NAIF_DATAGRID_TEXT_EN: NaifDatagridText = {
  search: 'Filter',
  filterBy: 'Filter by state',
  actions: 'Actions',
  chooseColumns: 'Choose columns',
  columns: 'Columns',
  compactRows: 'Compact rows',
  selection: 'Selection',
  selected: (n) => `${n} selected`,
  clearSelection: 'Clear selection',
  select: (name) => `Select ${name}`,
  rowAt: (place) => `row ${place}`,
  selectAll: (noun) => `Select all ${noun}`,
  selectAllOnPage: (noun) => `Select all ${noun} on this page`,
  actionsFor: (name) => `Actions for ${name}`,
  loading: (noun) => `Loading ${noun}…`,
  loadingLine: (noun) => `Loading ${noun}`,
  refreshing: 'Refreshing…',
  refreshingLine: 'Refreshing',
  empty: (noun) => `No ${noun} yet`,
  noMatch: (noun, search, filter) => ({
    head: `No ${noun}${search ? ' match ' : ''}`,
    query: search ? `“${search}”` : '',
    tail: `${filter ? ` in ${filter}` : ''}.`,
  }),
  clearFilter: 'Clear filter',
  rangeOf: (n) => ` of ${n}`,
  pages: 'Pages',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  firstPage: 'Already on the first page',
  lastPage: 'Already on the last page',
  pageOf: (page, pages) => `Page ${page} of ${pages}`,
  aboveThreshold: (t) => `, above the threshold of ${t}`,
  sortedBy: (column, dir) => `Sorted by ${column}, ${dir === 'asc' ? 'ascending' : 'descending'}.`,
  unsorted: 'In the original order.',
  matching: (count, all, noun) =>
    count === all ? `${count} ${noun}.` : `${count} of ${all} ${noun}.`,
};

export const NAIF_DATAGRID_TEXT = new InjectionToken<NaifDatagridText>('NAIF_DATAGRID_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_DATAGRID_TEXT_EN,
});

/** The datagrid's words in the app's language; what is not given stays English. */
export function provideNaifDatagridText(text: Partial<NaifDatagridText>): Provider {
  return { provide: NAIF_DATAGRID_TEXT, useValue: { ...NAIF_DATAGRID_TEXT_EN, ...text } };
}

/**
 * The grid's words, handed to the state component in its rows' place (spec
 * §19): an app that gives the grid its words gives them to its empty, no
 * match and loading states too; the rest are the state component's own. A
 * view provider of the grid and the ledger:
 *
 *   viewProviders: [{ provide: NAIF_EMPTY_STATE_TEXT, useFactory: naifDatagridStateText }]
 */
export function naifDatagridStateText(): NaifEmptyStateText {
  const grid = inject(NAIF_DATAGRID_TEXT);
  const base = inject(NAIF_EMPTY_STATE_TEXT, { skipSelf: true });
  return {
    ...base,
    empty: grid.empty,
    noMatch: grid.noMatch,
    clearFilter: grid.clearFilter,
    loading: grid.loading,
    loadingLine: grid.loadingLine,
    refreshing: grid.refreshing,
    refreshingLine: grid.refreshingLine,
  };
}
