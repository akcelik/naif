import { InjectionToken, Provider } from '@angular/core';

/**
 * The datagrid's own words — its tools, the selection band, the pager, the
 * loading and empty sentences, the names a screen reader hears. English by
 * default; an app in another language gives its own with
 * `provideNaifDatagridText()`. `noun` is the grid's `noun` input ("virtual
 * machines"); counts and pages arrive already formatted (`Intl.NumberFormat`).
 */
export interface NaifDatagridText {
  chooseColumns: string;
  columns: string;
  compactRows: string;
  selection: string;
  selected: (count: string) => string;
  clearSelection: string;
  select: (name: string) => string;
  selectAll: (noun: string) => string;
  selectAllOnPage: (noun: string) => string;
  actionsFor: (name: string) => string;
  /** The sentence in place of the rows: "Loading virtual machines…". */
  loading: (noun: string) => string;
  /** The loading line's name: "Loading virtual machines". */
  loadingLine: (noun: string) => string;
  refreshing: string;
  refreshingLine: string;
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
}

export const NAIF_DATAGRID_TEXT_EN: NaifDatagridText = {
  chooseColumns: 'Choose columns',
  columns: 'Columns',
  compactRows: 'Compact rows',
  selection: 'Selection',
  selected: (n) => `${n} selected`,
  clearSelection: 'Clear selection',
  select: (name) => `Select ${name}`,
  selectAll: (noun) => `Select all ${noun}`,
  selectAllOnPage: (noun) => `Select all ${noun} on this page`,
  actionsFor: (name) => `Actions for ${name}`,
  loading: (noun) => `Loading ${noun}…`,
  loadingLine: (noun) => `Loading ${noun}`,
  refreshing: 'Refreshing…',
  refreshingLine: 'Refreshing',
  empty: (noun) => `No ${noun}.`,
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
};

export const NAIF_DATAGRID_TEXT = new InjectionToken<NaifDatagridText>('NAIF_DATAGRID_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_DATAGRID_TEXT_EN,
});

/** The datagrid's words in the app's language; what is not given stays English. */
export function provideNaifDatagridText(text: Partial<NaifDatagridText>): Provider {
  return { provide: NAIF_DATAGRID_TEXT, useValue: { ...NAIF_DATAGRID_TEXT_EN, ...text } };
}
