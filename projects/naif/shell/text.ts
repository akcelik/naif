import { InjectionToken, Provider } from '@angular/core';
import { type NaifTextPart, ɵnaifTextOverlay } from '@akcelik/naif/core';

/**
 * The shell's own words — the navigator's tools, the taskbar and its panel,
 * the sentence a screen reader hears when a task ends. English by default;
 * an app in another language gives its own with `provideNaifShellText()`.
 * Counts arrive already formatted (`Intl.NumberFormat`).
 */
export interface NaifShellText {
  /** The language the words are in, for `lang` on the LABELs (uppercase needs it). */
  lang: string;
  /** The skip link; the shell bar's menu button; the rail's, the navigator's and the taskbar's names. */
  skip: string;
  menu: string;
  views: string;
  navigator: string;
  tasks: string;
  /** The navigator's filter: its name and its placeholder. */
  filter: string;
  filterPlaceholder: string;
  reveal: string;
  collapseAll: string;
  resize: string;
  collapse: string;
  close: string;
  /** The header's "More" menu; the rail's foot toggle, open and closed (UIStruct's header and rail). */
  more: string;
  expand: string;
  collapseRail: string;
  recentTasks: string;
  running: (count: string) => string;
  failed: (count: string) => string;
  noneRunning: string;
  /** A task's state words: "Running", "Completed", "Failed". */
  stateRunning: string;
  stateDone: string;
  stateFailed: string;
  alarms: string;
  critical: (count: string) => string;
  warning: (count: string) => string;
  noAlarms: string;
  allTasks: string;
  showTasks: string;
  hideTasks: string;
  clearEnded: string;
  noTasks: string;
  columns: { task: string; object: string; status: string; started: string };
  /** "Live migration completed: SQL-PRD-01 → HV-DC2-N01 — guest is powered off". */
  ended: (task: { name: string; ok: boolean; object?: string; detail?: string }) => string;
}

export const NAIF_SHELL_TEXT_EN: NaifShellText = {
  lang: 'en',
  skip: 'Skip to content',
  menu: 'Views and navigator',
  views: 'Views',
  navigator: 'Navigator',
  tasks: 'Tasks',
  filter: 'Filter',
  filterPlaceholder: 'Filter by name',
  reveal: 'Reveal selected',
  collapseAll: 'Collapse all',
  resize: 'Resize navigator',
  collapse: 'Collapse navigator',
  close: 'Close navigator',
  more: 'More',
  expand: 'Expand navigation',
  collapseRail: 'Collapse',
  recentTasks: 'Recent tasks',
  running: (n) => `${n} running`,
  failed: (n) => `${n} failed`,
  noneRunning: 'No tasks running',
  stateRunning: 'Running',
  stateDone: 'Completed',
  stateFailed: 'Failed',
  alarms: 'Alarms',
  critical: (n) => `${n} critical`,
  warning: (n) => `${n} watch`,
  noAlarms: 'None',
  allTasks: 'All tasks',
  showTasks: 'Show all tasks',
  hideTasks: 'Hide all tasks',
  clearEnded: 'Clear ended',
  noTasks: 'No tasks yet.',
  columns: { task: 'Task', object: 'Object', status: 'Status', started: 'Started' },
  ended: ({ name, ok, object, detail }) =>
    `${name} ${ok ? 'completed' : 'failed'}${object ? `: ${object}` : ''}${
      !ok && detail ? ` — ${detail}` : ''
    }`,
};

export const NAIF_SHELL_TEXT = new InjectionToken<NaifShellText>('NAIF_SHELL_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_SHELL_TEXT_EN,
});

/** The shell's words in the app's language; what is not given stays English. */
export function provideNaifShellText(text: NaifTextPart<NaifShellText>): Provider {
  return { provide: NAIF_SHELL_TEXT, useValue: ɵnaifTextOverlay(NAIF_SHELL_TEXT_EN, text) };
}
