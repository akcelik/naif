import { InjectionToken, Provider, inject } from '@angular/core';
import { type NaifTextPart } from '@akcelik/naif/core';
import { NAIF_EMPTY_STATE_TEXT, NaifEmptyStateText } from '@akcelik/naif/empty-state';

/**
 * Every word the grid shows or says (UIStruct `StrctDatagridLabels`, K-61),
 * English by default. A grid's `[labels]` overrides any of them; an app in
 * another language gives its own once with `provideNaifDatagridText()`.
 */
export interface NaifDatagridLabels {
  row: string;
  /** The rows region's name (after the caption, if any). */
  rows: string;
  /** The pager's name (after the caption, if any). */
  pagination: string;
  selected: string;
  selectAll: string;
  /** The row checkbox's word; `selectRowFor` adds the row's name. */
  selectRow: string;
  /**
   * A row checkbox's (or radio's) name.
   * @param id The row's identity as UIStruct gives it: its `rowId` value as
   *   words; for a row without one (or whose id an earlier row took), its
   *   place in the rows, from 1.
   * @param name The row's name: `rowName`, else the first column's words,
   *   lengthened by the next columns that tell it apart (or its place, "row 3")
   *   until no other row the grid holds has it; "row 2" for a row with none.
   *   The default text says this one: "Select web-01".
   */
  selectRowFor: (id: string, name: string) => string;
  /** A group header's checkbox (`selection.groupSelect`). */
  selectAllInGroup: (group: string) => string;
  openDetail: string;
  toggleDetail: string;
  closeDetail: string;
  /** The pane's way back to the list, when it has taken the list's place. */
  backToList: string;
  rowActions: string;
  chooseColumns: string;
  refresh: string;
  actions: string;
  filterColumn: string;
  filterPlaceholder: string;
  clearFilter: string;
  editCell: string;
  /** How an editable cell tells assistive technology that it can be edited. */
  editCellInstructions: string;
  /** The names of the utility columns, heard but not seen. */
  detailColumn: string;
  expandColumn: string;
  selectColumn: string;
  toggleChildren: string;
  quickFilter: string;
  /** `paging.mode: 'more'`: the button that asks for the next slice. */
  loadMore: string;
  /** `paging.mode: 'more'`: what the footer says it shows. */
  showing: (shown: number, total?: number) => string;
  /** A resize handle's name, per column. */
  resizeColumn: (column: string) => string;
  noMatches: string;
  /** The name of the line that says a read failed. */
  readFailed: string;
  noMatchesFor: (query: string) => string;
  clearFilters: string;
  /** The page is selected, not everything: the band says so and offers the rest. */
  pageSelected: (shown: number) => string;
  selectAllCount: (total: number) => string;
  allSelected: (total: number) => string;
  clearSelection: string;
  sortedAscending: (column: string) => string;
  sortedDescending: (column: string) => string;
  sortCleared: string;
  pageOf: (page: number, pages: number) => string;
  rowsMatch: (shown: number, total: number) => string;
}

/**
 * The grid's words: UIStruct's labels and Naif's own — the scopes, the
 * band, the density button, the pager's buttons, and what the state
 * component says in the rows' place. `noun` is the grid's `noun` input
 * ("virtual machines").
 */
export interface NaifDatagridText extends NaifDatagridLabels {
  /**
   * Why the selection's actions are off while nothing is picked (K-82): the
   * reason in their tooltip. Optional, so a full set of words written before
   * it still holds; English when not given.
   */
  nothingSelected?: string;
  /** The scope segmented's name. */
  filterBy: string;
  /** The column chooser menu's name. */
  columns: string;
  compactRows: string;
  /** The name of the selection's group in the toolbar (K-82). */
  selection: string;
  /**
   * A row named by its place: one with nothing to be called by ("row 2"), or
   * one whose words other rows share to the last column ("web-01, row 3").
   */
  rowAt: (place: string) => string;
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
  /** "1–8 of 214": the range is set in its own ink before the rest. */
  rangeOf: (count: string) => string;
  previousPage: string;
  nextPage: string;
  firstPage: string;
  lastPage: string;
  aboveThreshold: (threshold: string) => string;
}

export const NAIF_DATAGRID_TEXT_EN: NaifDatagridText = {
  row: 'row',
  rows: 'rows',
  pagination: 'Pagination',
  selected: 'selected',
  selectAll: 'Select all rows on this page',
  selectRow: 'Select row',
  selectRowFor: (_id, name) => `Select ${name}`,
  selectAllInGroup: (group) => `Select all in ${group}`,
  openDetail: 'Open detail',
  toggleDetail: 'Toggle detail',
  closeDetail: 'Close detail',
  backToList: 'Back to the list',
  rowActions: 'Row actions',
  chooseColumns: 'Choose columns',
  refresh: 'Refresh data',
  actions: 'Actions',
  filterColumn: 'Filter',
  filterPlaceholder: 'Filter…',
  clearFilter: 'Clear filter',
  editCell: 'Edit',
  editCellInstructions: 'Editable cell. Press Enter or F2 to edit, arrow keys to move.',
  detailColumn: 'Open detail',
  expandColumn: 'Expand row',
  selectColumn: 'Select row',
  toggleChildren: 'Toggle children',
  quickFilter: 'Quick filter',
  loadMore: 'Load more',
  showing: (shown, total) =>
    total === undefined ? `Showing ${shown}` : `Showing the latest ${shown} of ${total}`,
  resizeColumn: (column) => `Resize ${column}`,
  noMatches: 'No rows match the filter',
  readFailed: 'Read failed',
  noMatchesFor: (query) => `Nothing matches “${query}”.`,
  clearFilters: 'Clear filters',
  pageSelected: (shown) => `All ${shown} rows on this page are selected.`,
  selectAllCount: (total) => `Select all ${total}`,
  allSelected: (total) => `All ${total} rows are selected.`,
  clearSelection: 'Clear selection',
  nothingSelected: 'No rows are selected.',
  sortedAscending: (column) => `Sorted by ${column}, ascending`,
  sortedDescending: (column) => `Sorted by ${column}, descending`,
  sortCleared: 'Sorting cleared',
  pageOf: (page, pages) => `Page ${page} of ${pages}`,
  rowsMatch: (shown, total) => `${shown} of ${total} rows match`,

  filterBy: 'Filter by state',
  columns: 'Columns',
  compactRows: 'Compact rows',
  selection: 'Selection',
  rowAt: (place) => `row ${place}`,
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
  rangeOf: (n) => ` of ${n}`,
  previousPage: 'Previous page',
  nextPage: 'Next page',
  firstPage: 'Already on the first page',
  lastPage: 'Already on the last page',
  aboveThreshold: (t) => `, above the threshold of ${t}`,
};

export const NAIF_DATAGRID_TEXT = new InjectionToken<NaifDatagridText>('NAIF_DATAGRID_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_DATAGRID_TEXT_EN,
});

/** The datagrid's words in the app's language; what is not given stays English. */
export function provideNaifDatagridText(text: NaifTextPart<NaifDatagridText>): Provider {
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
