import { InjectionToken, Provider } from '@angular/core';
import type { NaifKind } from '@akcelik/naif/glyph';

/**
 * The small components' own words — the ones that have no words provider
 * of their own (the datagrid, the tree, the shell, the state component and
 * the charts do). English by default; an app in another language gives its
 * own with `provideNaifText()`, and what it leaves out stays English. A
 * component's input with the same purpose (`label`, `closeLabel`, …) still
 * wins for that one element (review R-42).
 *
 * Where a word sits round something set apart — a time, a name — the words
 * come as `head` and `tail`, so a language can put them in its own order:
 * "as of 11:46", "11:46 itibarıyla".
 */
export interface NaifText {
  /** The language the words are in, for `lang` where a LABEL is set in capitals. */
  lang: string;
  /** Round a stale value's time: "as of 11:46". */
  asOf: { head: string; tail: string };
  /** A stale value with no time: "out of date". */
  outOfDate: string;
  /** A meter with no reading, to a screen reader: "Not read". */
  notRead: string;
  /** A stale meter's value, to a screen reader: "64%, out of date". */
  staleValue: (value: string) => string;
  /** A meter's threshold, to a screen reader: "71%, threshold 70%" or "…, above the 70% threshold". */
  threshold: (value: string, at: string, over: boolean) => string;
  /** A tag's remove button: "Remove Production"; `what` is '' for a tag with no words. */
  remove: (what: string) => string;
  /** A copy button: "Copy object ID"; `what` is '' when nothing names it. */
  copy: (what: string) => string;
  /** Said once the text is on the clipboard. */
  copied: string;
  /** A code block's name when it has none of its own. */
  code: string;
  /** A code block's copy button when it has no name: "Copy code". */
  copyCode: string;
  edit: string;
  save: string;
  cancel: string;
  /** Why a second property cannot open: "Finish editing Name first". */
  finishEditing: (what: string) => string;
  /** A property sheet's band while a row edits. */
  editingNote: string;
  /** The stat strip's name. */
  summary: string;
  /** A combobox with nothing chosen. */
  select: string;
  /** A combobox's filter, its name and placeholder. */
  filter: string;
  /** A combobox's filter that found nothing. */
  noMatch: string;
  /** The loading line's name. */
  loading: string;
  /** A toast's ×. */
  dismiss: string;
  /** A dialog's ×. */
  close: string;
  /** The breadcrumb's name, and the "…" that opens its folded levels. */
  breadcrumb: string;
  moreLevels: string;
  /** The tabs' name. */
  sections: string;
  /** Round the name a confirmation asks for: "Type SQL-PRD-01 to confirm". */
  typeToConfirm: { head: string; tail: string };
  /** The objects past the fifth in a confirmation: "+2 more". */
  more: (count: string) => string;
  /** An advisory's LABEL. */
  advisory: string;
  /** A sign-in page's band, to a screen reader: what kind of install this is. */
  environment: string;
  /** A password's eye: shows what was typed while pressed. */
  showPassword: string;
  /** Said beside a password while Caps Lock is on. */
  capsLock: string;
  /** A new password's strength, weakest to strongest. */
  strength: readonly string[];
  /** A number's + and −. */
  increment: string;
  decrement: string;
  /** One cell of a one-time code: "Character 2 of 6". */
  character: (index: number, count: number) => string;
  /** A file picker's zone: "Drag files here or" and the word that opens the picker. */
  dropFiles: string;
  browse: string;
  /** A wizard's list of steps, its name. */
  steps: string;
  /** Where a wizard stands: "Step 2 of 4". */
  stepOf: (step: string, count: string) => string;
  /** A passed step in a wizard's list, to a screen reader: "General, done". */
  stepDone: (step: string) => string;
  /** Why a wizard cannot go on: "Complete General first". */
  incomplete: (step: string) => string;
  /** A wizard's way back, and its way on. */
  back: string;
  next: string;
  /** Why a wizard's Back waits while its last step is sent. */
  submitting: string;
  /** Each kind's word, as a card's or a page header's LABEL starts ("Cluster · DC2"). */
  kinds: Record<NaifKind, string>;
  // Batch 4, data (K-53): the table's neighbours from UIStruct.
  /** A simple table's name when it has none of its own. */
  table: string;
  /** A pager's name; its previous and next; a page's name: "Page 3". */
  pagination: string;
  previousPage: string;
  nextPage: string;
  page: (n: string) => string;
  /** Why a pager's previous or next does not go. */
  firstPage: string;
  lastPage: string;
  /** A search field's name and placeholder (a filter bar, a transfer's list). */
  search: string;
  /** A filter bar's count: "12 results". */
  results: (count: string) => string;
  /** A filter bar's way back to everything. */
  clearFilters: string;
  /** A filter's remove button: "Remove filter state: running". */
  removeFilter: (what: string) => string;
  /** A transfer's two lists, its two moves, why a move waits, a list with nothing in it. */
  available: string;
  assigned: string;
  assignSelected: string;
  unassignSelected: string;
  selectFirst: string;
  noItems: string;
  /** A reorderable item's keys, and what a move says. */
  reorderHint: string;
  moved: (item: string, position: string, total: string) => string;
  movedTo: (item: string, list: string, position: string, total: string) => string;
  /** A change, to a screen reader: "from v10.27 to v10.28", "set to 1.4.2", "1.4.1 removed". */
  change: (from: string, to: string) => string;
  changeSet: (to: string) => string;
  changeRemoved: (from: string) => string;
  /** A diff: its name, its two sides, a fold of unchanged lines, its copy button. */
  diff: string;
  before: string;
  after: string;
  unchanged: (count: string) => string;
  copyAfter: string;
  /** A diff's line, to a screen reader, before its words. */
  lineAdded: string;
  lineRemoved: string;
  /** A timeline entry's state, to a screen reader. */
  timeline: { success: string; warning: string; critical: string };
  /** A status matrix: its states' words, its roll-up, its sentences. */
  matrix: {
    states: Record<
      'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'unjudged' | 'off-subject',
      string
    >;
    worst: string;
    empty: string;
    ofRow: (column: string) => string;
    summary: string;
    count: (checks: string, subjects: string) => string;
  };
  /** A heatmap: its name, a cell with nothing, its summary, how many cells pass a threshold. */
  heatmap: string;
  noData: string;
  heatmapSummary: (name: string, rows: string, cols: string, min: string, max: string) => string;
  atOrAbove: (count: string, at: string) => string;
}

export const NAIF_TEXT_EN: NaifText = {
  lang: 'en',
  asOf: { head: 'as of ', tail: '' },
  outOfDate: 'out of date',
  notRead: 'Not read',
  staleValue: (value) => `${value}, out of date`,
  threshold: (value, at, over) =>
    over ? `${value}, above the ${at} threshold` : `${value}, threshold ${at}`,
  remove: (what) => (what ? `Remove ${what}` : 'Remove'),
  copy: (what) => (what ? `Copy ${what}` : 'Copy'),
  copied: 'Copied',
  code: 'Code',
  copyCode: 'Copy code',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  finishEditing: (what) => `Finish editing ${what} first`,
  editingNote: '1 field editing',
  summary: 'Summary',
  select: 'Select…',
  filter: 'Filter',
  noMatch: 'No match',
  loading: 'Loading',
  dismiss: 'Dismiss',
  close: 'Close',
  breadcrumb: 'Breadcrumb',
  moreLevels: 'More levels',
  sections: 'Sections',
  typeToConfirm: { head: 'Type ', tail: ' to confirm' },
  more: (count) => `+${count} more`,
  advisory: 'Advisory',
  environment: 'Environment',
  showPassword: 'Show password',
  capsLock: 'Caps Lock is on',
  strength: ['Weak', 'Fair', 'Good', 'Strong'],
  increment: 'Increment',
  decrement: 'Decrement',
  character: (index, count) => `Character ${index} of ${count}`,
  dropFiles: 'Drag files here or',
  browse: 'browse',
  steps: 'Steps',
  stepOf: (step, count) => `Step ${step} of ${count}`,
  stepDone: (step) => `${step}, done`,
  incomplete: (step) => `Complete ${step} first`,
  back: 'Back',
  next: 'Next',
  submitting: 'Submitting',
  kinds: {
    cluster: 'Cluster',
    host: 'Host',
    vm: 'Virtual machine',
    csv: 'CSV',
    vg: 'Volume group',
    datacenter: 'Datacenter',
    vswitch: 'Virtual switch',
  },
  // Batch 4, data (K-53).
  table: 'Table',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  page: (n) => `Page ${n}`,
  firstPage: 'Already on the first page',
  lastPage: 'Already on the last page',
  search: 'Search',
  results: (count) => `${count} results`,
  clearFilters: 'Clear filters',
  removeFilter: (what) => `Remove filter ${what}`,
  available: 'Available',
  assigned: 'Assigned',
  assignSelected: 'Assign selected',
  unassignSelected: 'Unassign selected',
  selectFirst: 'Select items first',
  noItems: 'No items',
  reorderHint: 'Press Alt+ArrowUp or Alt+ArrowDown to move this item',
  moved: (item, position, total) => `Moved ${item} to position ${position} of ${total}`,
  movedTo: (item, list, position, total) =>
    `Moved ${item} to ${list}, position ${position} of ${total}`,
  change: (from, to) => `from ${from} to ${to}`,
  changeSet: (to) => `set to ${to}`,
  changeRemoved: (from) => `${from} removed`,
  diff: 'Diff',
  before: 'Before',
  after: 'After',
  unchanged: (count) => `${count} unchanged lines`,
  copyAfter: 'Copy new version',
  lineAdded: 'added',
  lineRemoved: 'removed',
  timeline: { success: 'done', warning: 'warning', critical: 'failed' },
  matrix: {
    states: {
      success: 'passed',
      warning: 'warning',
      critical: 'critical',
      accent: 'note',
      neutral: 'no finding',
      unjudged: 'not judged',
      'off-subject': 'not on this subject',
    },
    worst: 'Worst',
    empty: 'No checks to show.',
    ofRow: (column) => `${column} of the row`,
    summary: 'summary',
    count: (checks, subjects) => `${checks} checks across ${subjects} subjects`,
  },
  heatmap: 'Heatmap',
  noData: 'No data',
  heatmapSummary: (name, rows, cols, min, max) =>
    `${name}, ${rows} rows by ${cols} columns. Min ${min}, max ${max}`,
  atOrAbove: (count, at) => `${count} at or above ${at}`,
};

export const NAIF_TEXT = new InjectionToken<NaifText>('NAIF_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_TEXT_EN,
});

/** The small components' words in the app's language; what is not given stays English. */
export function provideNaifText(
  text: Partial<Omit<NaifText, 'kinds'>> & { kinds?: Partial<Record<NaifKind, string>> },
): Provider {
  return {
    provide: NAIF_TEXT,
    useValue: {
      ...NAIF_TEXT_EN,
      ...text,
      kinds: { ...NAIF_TEXT_EN.kinds, ...text.kinds },
    },
  };
}
