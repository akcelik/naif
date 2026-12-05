/*
 * The ledger's data (spec §12, "Ledger varyantı"): an entry of the activity
 * history, the ledger's words, and the pure steps it runs — the day an entry
 * falls on, and a duration said with its units. Kept apart from the
 * component so a page that draws its own `naif-datagrid` can use them too.
 */
import { InjectionToken, Provider } from '@angular/core';
import { NaifDatagridId, NaifDatagridSection, NaifDatagridValue } from '@akcelik/naif/datagrid';

/** Where an operation is: still running, done, failed, or cancelled before it ended. */
export type NaifLedgerState = 'running' | 'done' | 'failed' | 'cancelled';

/**
 * One line of the ledger: an operation someone or something started —
 * "Live migration of SQL-PRD-01 by ops-compute, running, 64%".
 */
export interface NaifLedgerEntry {
  /** Its identity, for live updates; else the time, the event and the object together. */
  id?: NaifDatagridId;
  /** When it began: a Date or an ISO 8601 string. Shown in the user's time zone. */
  at: Date | string;
  /** What was done: "Storage rescan", "Live migration". */
  event: string;
  /** What it was done to, set in mono: "SQL-PRD-01 → HV-DC2-N01". */
  object?: string | null;
  /** Who or what started it, set in mono: "ops-compute", "policy-engine". */
  initiator?: string | null;
  state: NaifLedgerState;
  /** 0–100 while it runs; left out, the share is not known and the line drifts. */
  progress?: number | null;
  /**
   * A second line under the event: why it failed (12 `status-critical`), or
   * a few words more (12 `text-tertiary`).
   */
  detail?: string | null;
  /** How long it took, or has run so far, in milliseconds: "4.1 s", "2 m 14 s". */
  duration?: number | null;
}

/** The ledger's columns, by key. */
export type NaifLedgerColumn = 'at' | 'event' | 'object' | 'initiator' | 'result' | 'duration';

/** The activity history's columns, in the reference's order. */
export const NAIF_LEDGER_COLUMNS: readonly NaifLedgerColumn[] = [
  'at',
  'event',
  'object',
  'initiator',
  'result',
  'duration',
];

/**
 * The ledger's own words: its column heads, the state words, the units of a
 * duration. English by default; an app in another language gives its own
 * with `provideNaifLedgerText()`. The day words ("Today", "Yesterday",
 * "Monday") and the dates come from `Intl` in the app's locale.
 */
export interface NaifLedgerText {
  /** The language the words are in, written as `lang` on the ledger (uppercase needs it). */
  lang: string;
  columns: Record<NaifLedgerColumn, string>;
  states: Record<NaifLedgerState, string>;
  /** Day, hour, minute, second, after a number: "2 m 14 s". */
  units: { d: string; h: string; m: string; s: string };
}

export const NAIF_LEDGER_TEXT_EN: NaifLedgerText = {
  lang: 'en',
  columns: {
    at: 'Time',
    event: 'Event',
    object: 'Object',
    initiator: 'Initiator',
    result: 'Result',
    duration: 'Duration',
  },
  states: { running: 'Running', done: 'Succeeded', failed: 'Failed', cancelled: 'Cancelled' },
  units: { d: 'd', h: 'h', m: 'm', s: 's' },
};

export const NAIF_LEDGER_TEXT = new InjectionToken<NaifLedgerText>('NAIF_LEDGER_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_LEDGER_TEXT_EN,
});

/** What an app gives: any of the words; the groups merge, so one column head may be given alone. */
export interface NaifLedgerTextOverrides {
  lang?: string;
  columns?: Partial<NaifLedgerText['columns']>;
  states?: Partial<NaifLedgerText['states']>;
  units?: Partial<NaifLedgerText['units']>;
}

/** The words over a base: what is not given stays as it was. */
export function naifLedgerText(
  text: NaifLedgerTextOverrides,
  base: NaifLedgerText = NAIF_LEDGER_TEXT_EN,
): NaifLedgerText {
  return {
    lang: text.lang ?? base.lang,
    columns: { ...base.columns, ...text.columns },
    states: { ...base.states, ...text.states },
    units: { ...base.units, ...text.units },
  };
}

/** The ledger's words in the app's language; what is not given stays English. */
export function provideNaifLedgerText(text: NaifLedgerTextOverrides): Provider {
  return { provide: NAIF_LEDGER_TEXT, useValue: naifLedgerText(text) };
}

/** A Date from what an entry holds; an unreadable value is an invalid Date. */
export function naifLedgerDate(at: Date | string): Date {
  return at instanceof Date ? at : new Date(at);
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

/** The local calendar day an instant falls on, "2026-12-01": the key of its day group. */
export function naifLedgerDayKey(at: Date): string {
  return `${at.getFullYear()}-${pad2(at.getMonth() + 1)}-${pad2(at.getDate())}`;
}

/** Whole calendar days from `at` to `now`, in the user's time zone (a DST day still counts one). */
function daysBefore(at: Date, now: Date): number {
  const a = new Date(at.getFullYear(), at.getMonth(), at.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/**
 * The day an entry falls on, as a section of the datagrid (spec §12): "Today",
 * "Yesterday", then the weekday — and the date beside it, all in the user's
 * time zone and the app's locale (`Intl`). Make it once, call it per row:
 *
 *   const day = naifLedgerDays({ locale: 'en-GB' });
 *   day(new Date())   →  { key: '2026-12-01', title: 'Today', description: '1 Dec 2026' }
 *
 * `now` is the instant the days are counted from; the current time by default.
 */
export function naifLedgerDays(
  options: { locale?: string; now?: Date } = {},
): (at: Date) => NaifDatagridSection {
  const { locale } = options;
  const now = options.now ?? new Date();
  const near = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' });
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const lang = locale ?? near.resolvedOptions().locale;
  const seen = new Map<string, NaifDatagridSection>();
  return (at) => {
    if (Number.isNaN(at.getTime())) return { key: 'unknown', title: '—' };
    const key = naifLedgerDayKey(at);
    const known = seen.get(key);
    if (known) return known;
    const days = daysBefore(at, now);
    // Today, yesterday (and tomorrow, for a clock that runs ahead) in words; the rest by weekday.
    const word = Math.abs(days) <= 1 ? near.format(-days, 'day') : weekday.format(at);
    const section: NaifDatagridSection = {
      key,
      title: word.charAt(0).toLocaleUpperCase(lang) + word.slice(1),
      description: date.format(at),
    };
    seen.set(key, section);
    return section;
  };
}

/**
 * A duration said as the ledger says it (spec §9: numbers through
 * `Intl.NumberFormat`), each value with its unit apart, for the unit's own
 * quieter span: "0.8 s", "42 s", "2 m 14 s", "1 h 06 m", "2 d 03 h". The
 * second part is two digits, as a clock writes it.
 *
 *   naifDuration(134_000)  →  [{ value: '2', unit: 'm' }, { value: '14', unit: 's' }]
 */
export function naifDuration(
  ms: number,
  locale?: string,
  units: NaifLedgerText['units'] = NAIF_LEDGER_TEXT_EN.units,
): NaifDatagridValue[] {
  if (!Number.isFinite(ms) || ms < 0) return [];
  const one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, maximumFractionDigits: 0 });
  const s = ms / 1000;
  // Under ten seconds a tenth still says something; "9.96" would read "10.0".
  if (s < 9.95) return [{ value: one.format(s), unit: units.s }];
  const seconds = Math.round(s);
  if (seconds < 60) return [{ value: whole.format(seconds), unit: units.s }];
  if (seconds < 3600)
    return [
      { value: whole.format(Math.floor(seconds / 60)), unit: units.m },
      { value: two.format(seconds % 60), unit: units.s },
    ];
  const minutes = Math.round(seconds / 60);
  if (minutes < 1440)
    return [
      { value: whole.format(Math.floor(minutes / 60)), unit: units.h },
      { value: two.format(minutes % 60), unit: units.m },
    ];
  const hours = Math.round(minutes / 60);
  return [
    { value: whole.format(Math.floor(hours / 24)), unit: units.d },
    { value: two.format(hours % 24), unit: units.h },
  ];
}
