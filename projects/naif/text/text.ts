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
  /** Said when the clipboard would not take the text. */
  copyFailed: string;
  /** A code block's name when it has none of its own. */
  code: string;
  /** A code block's copy button when it has no name: "Copy code". */
  copyCode: string;
  /** The arrow that folds a card or a code block, while it is open and while it is folded. */
  collapse: string;
  expand: string;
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
  /** A select or a combobox with no options. */
  noOptions: string;
  /** A combobox's row that takes what was typed as the value: 'Use "db-99"'. */
  useValue: (typed: string) => string;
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
  /** A confirmation's action when the page names none (spec §17 wants it named): "Confirm". */
  confirm: string;
  /** Round the name a confirmation asks for: "Type SQL-PRD-01 to confirm". */
  typeToConfirm: { head: string; tail: string };
  /** The objects past the fifth in a confirmation: "+2 more". */
  more: (count: string) => string;
  /** The LABEL of a warning or critical alert: the object page's advisory. */
  alert: string;
  /** The alert bar's words (`naif-alert-bar`; its `labels` and `provideNaifAlertBarText` override them). */
  alertBar: NaifAlertBarLabels;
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
  /** A wizard's last step when the page names no action (UIStruct's default). */
  finish: string;
  /** How far a wizard has got, under its title: "2/5 completed". */
  stepsCompleted: (done: string, count: string) => string;
  /** Each kind's word, as a card's or a page header's LABEL starts ("Cluster · DC2"). */
  kinds: Record<NaifKind, string>;
  // Layers (K-52): drawer, popover, signpost, command palette, tour, hotkeys.
  /** A drawer with no title, its name. */
  panel: string;
  /** A popover's or a signpost's name, when it is given none. */
  details: string;
  /** The command palette's field: its placeholder and the palette's name. */
  commandSearch: string;
  /** Before the query that found no command: "No matches for “zzz”". */
  noMatchesFor: string;
  /** Said while the command palette waits for results. */
  searching: string;
  /** A tour's way out, and its last step's way on. */
  skip: string;
  done: string;
  /** The hotkeys' help: its heading, its words with none registered, its own key's description and the group of keys with none. */
  keyboardShortcuts: string;
  noShortcuts: string;
  showShortcuts: string;
  generalShortcuts: string;
  // Batch 2, the pickers and the form gaps (K-51).
  /** A date picker with nothing chosen. */
  selectDate: string;
  /** A date picker's calendar button. */
  openCalendar: string;
  /** A calendar's month buttons. */
  previousMonth: string;
  nextMonth: string;
  /** A date and time picker's two time lists. */
  hour: string;
  minute: string;
  /** A time range: its panel's name, its trigger with nothing chosen. */
  timeRange: string;
  selectTimeRange: string;
  /** A time range's two groups, the absolute range's ends and its button. */
  quickRanges: string;
  absoluteRange: string;
  from: string;
  to: string;
  apply: string;
  /** A time range whose end comes before its start. */
  rangeOrder: string;
  /** A tree select, a cascade or a transfer's list with nothing in it. */
  noItems: string;
  /** A tree select's ×. */
  clearSelection: string;
  /** A search box's placeholder and its ×; a search field's name (a filter bar, a transfer's list). */
  search: string;
  clearSearch: string;
  /** An inline edit with no value. */
  empty: string;
  /** Said once an inline edit is saved: "Changed to SQL-PRD-02", or "Value cleared". */
  changedTo: (value: string) => string;
  valueCleared: string;
  // Batch 5, content (K-54).
  /** An avatar's name with its presence: "Ada Lovelace, online". */
  presence: (name: string, state: string) => string;
  /** The presence an avatar's dot says. */
  presenceState: { online: string; busy: string; offline: string };
  /** The word a step's state is read with, after its name ("Install, in progress"). */
  stepState: {
    planned: string;
    pending: string;
    active: string;
    done: string;
    failed: string;
    skipped: string;
    blocked: string;
  };
  /** What a live view says it is doing. */
  live: {
    live: string;
    /** With an interval: "Live · updates every 5 s". */
    liveEvery: (seconds: number) => string;
    connecting: string;
    reconnecting: string;
    paused: string;
    /** With a time: "Last updated 3 min ago". */
    stale: (relative: string) => string;
    justNow: string;
    minutesAgo: (n: number) => string;
    hoursAgo: (n: number) => string;
  };
  /** A state ribbon's name: "System state". */
  systemState: string;
  /** A QR code's name, when the page gives none. */
  qrCode: string;
  /** Read after a Markdown link that opens a new tab: "(opens in a new tab)". */
  newTab: string;
  /** A log viewer's words: its name, its two toggles, its count and its empty line. */
  log: {
    title: string;
    follow: string;
    wrap: string;
    /** Why wrap does not wrap: too many lines. */
    wrapLimit: string;
    lines: (count: string) => string;
    empty: string;
  };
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
  above: (count: string, at: string) => string;
  // Batch 6a — layout and app furniture (K-55).
  /** A toolbar's name. */
  toolbarLabel: string;
  /** A toolbar's selection: "3 selected". */
  toolbarSelected: (count: string) => string;
  /** The × that clears a toolbar's selection. */
  toolbarClear: string;
  /** A menubar's name. */
  menubarLabel: string;
  /** A splitter's gutter, its name. */
  splitterLabel: string;
  /** A collapsed pane, as its gutter or handle says it. */
  splitterCollapsed: string;
  /** What a product switcher's chip is for, after the product's name: "Backup — switch product". */
  productSwitch: string;
  /** A notification center's name and heading. */
  notificationsLabel: string;
  /** Its bell with results not yet read: "Notifications, 3 unread". */
  notificationsUnread: (count: string) => string;
  notificationsMarkRead: string;
  notificationsClear: string;
  /** Nothing to show yet. */
  notificationsEmpty: string;
  /** A speed dial's name. */
  speedDialLabel: string;
  /** A window's controls. */
  windowMinimize: string;
  windowMaximize: string;
  windowRestore: string;
  /** A window's corner, as its grip is named: "Resize (south-east)"; `corner` is nw, ne, sw or se. */
  windowResize: (corner: string) => string;
  /** The dock of minimized windows, its name. */
  windowDock: string;
  /** A dock chip: "Restore APP01"; its ×: "Close APP01". */
  windowRestoreChip: (heading: string) => string;
  windowCloseChip: (heading: string) => string;
  /** A chat thread's name. */
  chatLabel: string;
  /** Said while the assistant composes its reply. */
  chatTyping: string;
  /** Who wrote a message, when it has no name of its own. */
  chatAuthors: { user: string; assistant: string; system: string };
  /** A chat composer's field, and its two buttons. */
  chatMessage: string;
  chatSend: string;
  chatStop: string;
  // Batch 6b (K-56): the knob, the rating, the colour picker, the gauge, the flow and the wiring map.
  /** A rating's name when no field names it. */
  rating: string;
  /** One star of a rating: "3 of 5". */
  ratingStar: (star: string, max: string) => string;
  /** A colour picker with no colour chosen. */
  pickColor: string;
  /** A colour picker's panel, when no field names it. */
  colors: string;
  /** A colour picker's hex field. */
  hexColor: string;
  /** A gauge's name when it has no label. */
  gauge: string;
  /** A progress bar's name when it has no label. */
  progress: string;
  /** A progress bar running with no share to report, as it is said. */
  inProgress: string;
  /** A flow with a single end: "No connection". */
  noConnection: string;
  /** A flow's summary: "Flow node01 → node02, live (replication · 0 lag)". */
  flow: (path: string, live: boolean, caption: string) => string;
  /** A flow of one node: "node01, no connection". */
  flowAlone: (node: string) => string;
  /** What a wiring map says with nothing to draw. */
  noWiring: string;
  /** A wiring map's port with no drawn cable. */
  notWired: string;
  /** A wiring map's summary: "Wiring map: 3 devices, 12 ports, 8 links". */
  wiring: (devices: number, ports: number, links: number) => string;
  /** A cable's state in what its port says: "→ tor-a Eth1/14, watch"; '' says nothing. */
  linkState: Record<'neutral' | 'accent' | 'success' | 'warning' | 'critical', string>;
  /** A status dot's state, to a screen reader, when it has no `label`: "Warning". */
  statusLabel: Record<
    'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'off' | 'pending' | 'unknown',
    string
  >;
}

/**
 * The alert bar's words (UIStruct `StrctAlertBarLabels`): the group
 * `NaifText.alertBar`. Its defaults are `NAIF_ALERT_BAR_LABELS`; the bar's
 * `labels` input and `provideNaifAlertBarText` lay theirs over them.
 */
export interface NaifAlertBarLabels {
  /** The bar's name while it pages: "Alerts". */
  region: string;
  /** The group of severity counts: "Jump to severity". */
  ledger: string;
  /** The two page buttons. */
  prev: string;
  next: string;
  /** The ×. */
  dismiss: string;
  /** Where the reader is, to a screen reader: "Alert 2 of 5". */
  position: (n: number, total: number) => string;
  /** A severity's count, to a screen reader: "Critical, 1 of 5"; `name` is its word below. */
  severity: (name: string, count: number, total: number) => string;
  /** Each severity's word. */
  info: string;
  success: string;
  warning: string;
  critical: string;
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
  copyFailed: 'Copy failed',
  code: 'Code',
  copyCode: 'Copy code',
  collapse: 'Collapse',
  expand: 'Expand',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  finishEditing: (what) => `Finish editing ${what} first`,
  editingNote: '1 field editing',
  summary: 'Summary',
  select: 'Select…',
  filter: 'Filter',
  noMatch: 'No match',
  noOptions: 'No options',
  useValue: (typed) => `Use "${typed}"`,
  loading: 'Loading',
  dismiss: 'Dismiss',
  close: 'Close',
  breadcrumb: 'Breadcrumb',
  moreLevels: 'More levels',
  sections: 'Sections',
  confirm: 'Confirm',
  typeToConfirm: { head: 'Type ', tail: ' to confirm' },
  more: (count) => `+${count} more`,
  alert: 'Advisory',
  alertBar: {
    region: 'Alerts',
    ledger: 'Jump to severity',
    prev: 'Previous alert',
    next: 'Next alert',
    dismiss: 'Dismiss',
    position: (n, total) => `Alert ${n} of ${total}`,
    severity: (name, count, total) => `${name}, ${count} of ${total}`,
    info: 'Info',
    success: 'Resolved',
    warning: 'Warning',
    critical: 'Critical',
  },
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
  finish: 'Finish',
  stepsCompleted: (done, count) => `${done}/${count} completed`,
  kinds: {
    cluster: 'Cluster',
    host: 'Host',
    vm: 'Virtual machine',
    csv: 'CSV',
    vg: 'Volume group',
    datacenter: 'Datacenter',
    vswitch: 'Virtual switch',
  },
  // Layers (K-52).
  panel: 'Panel',
  details: 'Details',
  commandSearch: 'Type a command or search…',
  noMatchesFor: 'No matches for',
  searching: 'Searching…',
  skip: 'Skip',
  done: 'Done',
  keyboardShortcuts: 'Keyboard shortcuts',
  noShortcuts: 'No shortcuts registered.',
  showShortcuts: 'Show this help',
  generalShortcuts: 'General',
  // Batch 2, the pickers and the form gaps (K-51).
  selectDate: 'Select a date',
  openCalendar: 'Open calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  hour: 'Hour',
  minute: 'Minute',
  timeRange: 'Time range',
  selectTimeRange: 'Select time range',
  quickRanges: 'Quick ranges',
  absoluteRange: 'Absolute range',
  from: 'From',
  to: 'To',
  apply: 'Apply',
  rangeOrder: '"From" must be before "To".',
  noItems: 'No items',
  clearSelection: 'Clear selection',
  search: 'Search',
  clearSearch: 'Clear search',
  empty: 'Empty',
  changedTo: (value) => `Changed to ${value}`,
  valueCleared: 'Value cleared',
  // Batch 5, content (K-54).
  presence: (name, state) => `${name}, ${state}`,
  presenceState: { online: 'online', busy: 'busy', offline: 'offline' },
  stepState: {
    planned: 'planned',
    pending: 'pending',
    active: 'in progress',
    done: 'done',
    failed: 'failed',
    skipped: 'skipped',
    blocked: 'blocked',
  },
  live: {
    live: 'Live',
    liveEvery: (s) => `Live · updates every ${s} s`,
    connecting: 'Connecting…',
    reconnecting: 'Reconnecting…',
    paused: 'Paused',
    stale: (relative) => (relative ? `Last updated ${relative}` : 'Last updated'),
    justNow: 'just now',
    minutesAgo: (n) => `${n} min ago`,
    hoursAgo: (n) => `${n} h ago`,
  },
  systemState: 'System state',
  qrCode: 'QR code',
  newTab: '(opens in a new tab)',
  log: {
    title: 'Logs',
    follow: 'Follow',
    wrap: 'Wrap',
    wrapLimit: 'Line limit reached — wrapping disabled',
    lines: (count) => `${count} lines`,
    empty: 'No log lines.',
  },
  // Batch 4, data (K-53).
  table: 'Table',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  page: (n) => `Page ${n}`,
  firstPage: 'Already on the first page',
  lastPage: 'Already on the last page',
  results: (count) => `${count} results`,
  clearFilters: 'Clear filters',
  removeFilter: (what) => `Remove filter ${what}`,
  available: 'Available',
  assigned: 'Assigned',
  assignSelected: 'Assign selected',
  unassignSelected: 'Unassign selected',
  selectFirst: 'Select items first',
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
  above: (count, at) => `${count} above ${at}`,
  // Batch 6a — layout and app furniture (K-55).
  toolbarLabel: 'Toolbar',
  toolbarSelected: (count) => `${count} selected`,
  toolbarClear: 'Clear selection',
  menubarLabel: 'Application menu',
  splitterLabel: 'Resize panes',
  splitterCollapsed: 'Collapsed',
  productSwitch: 'switch product',
  notificationsLabel: 'Notifications',
  notificationsUnread: (count) => `Notifications, ${count} unread`,
  notificationsMarkRead: 'Mark all read',
  notificationsClear: 'Clear all',
  notificationsEmpty: 'No notifications',
  speedDialLabel: 'Actions',
  windowMinimize: 'Minimize',
  windowMaximize: 'Maximize',
  windowRestore: 'Restore',
  windowResize: (corner) =>
    `Resize (${{ nw: 'north-west', ne: 'north-east', sw: 'south-west', se: 'south-east' }[corner] ?? corner})`,
  windowDock: 'Minimized windows',
  windowRestoreChip: (heading) => `Restore ${heading}`,
  windowCloseChip: (heading) => `Close ${heading}`,
  chatLabel: 'Conversation',
  chatTyping: 'Assistant is typing',
  chatAuthors: { user: 'You', assistant: 'Assistant', system: 'System' },
  chatMessage: 'Message',
  chatSend: 'Send',
  chatStop: 'Stop',
  // Batch 6b (K-56)
  rating: 'Rating',
  ratingStar: (star, max) => `${star} of ${max}`,
  pickColor: 'Pick a color',
  colors: 'Colors',
  hexColor: 'Hex color',
  gauge: 'Gauge',
  progress: 'Progress',
  inProgress: 'In progress',
  noConnection: 'No connection',
  flow: (path, live, caption) =>
    `Flow ${path}${live ? ', live' : ''}${caption ? ` (${caption})` : ''}`,
  flowAlone: (node) => `${node}, no connection`,
  noWiring: 'No wiring to show.',
  notWired: 'not wired',
  wiring: (devices, ports, links) =>
    `Wiring map: ${devices} device${devices === 1 ? '' : 's'}, ${ports} port${
      ports === 1 ? '' : 's'
    }, ${links} link${links === 1 ? '' : 's'}`,
  linkState: {
    neutral: '',
    accent: 'info',
    success: 'ok',
    warning: 'watch',
    critical: 'critical',
  },
  statusLabel: {
    neutral: 'Neutral',
    accent: 'Info',
    success: 'OK',
    warning: 'Warning',
    critical: 'Critical',
    off: 'Off',
    pending: 'Pending',
    unknown: 'Unknown',
  },
};

export const NAIF_TEXT = new InjectionToken<NaifText>('NAIF_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_TEXT_EN,
});

/** Any part of a group of words, at any depth; a function or a list is given whole. */
type NaifTextPart<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [K in keyof T]?: NaifTextPart<T[K]> }
      : T;

/**
 * What `provideNaifText` takes: any of the words, down to one word of a
 * group — `{ matrix: { states: { warning: 'uyarı' } } }` — and the words it
 * leaves out stay English, its siblings included.
 */
export type NaifTextOverrides = NaifTextPart<NaifText>;

/** A group of words: a plain object, merged word by word. */
function isGroup(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** `given` laid over `base`, group by group at every depth. */
function overlay(base: unknown, given: unknown): unknown {
  if (!isGroup(base) || !isGroup(given)) return given;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(given)) {
    if (value !== undefined) out[key] = overlay(base[key], value);
  }
  return out;
}

/**
 * The small components' words in the app's language; what is not given
 * stays English, down to one word of a group.
 */
export function provideNaifText(text: NaifTextOverrides): Provider {
  return { provide: NAIF_TEXT, useValue: overlay(NAIF_TEXT_EN, text) as NaifText };
}
