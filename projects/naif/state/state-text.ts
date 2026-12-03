import { InjectionToken, Provider } from '@angular/core';

/**
 * The state component's own words (spec §19): the heading or the line each
 * state says when the page gives none, its buttons, the loading line's name.
 * English by default; an app in another language gives its own with
 * `provideNaifStateText()`. `noun` is the component's `noun` input
 * ("virtual machines"); a time arrives already formatted (HH:mm, the user's
 * time zone). The page's own words — `heading`, `sentence`, the object, the
 * role — are its data and are said as given.
 *
 * Where a sentence names a source or a time, write it whole, in the
 * language's own order: the component finds the source and the time in it
 * and sets them apart (the source mono, the time a `<time>` with its UTC
 * instant on hover).
 */
export interface NaifStateText {
  /** Empty: the heading, "No virtual machines yet". */
  empty: (noun: string) => string;
  /** No match: "No virtual machines match “zzz” in Running." — the query set apart between head and tail; it is text, never markup. */
  noMatch: (
    noun: string,
    query: string,
    filter: string | null,
  ) => { head: string; query: string; tail: string };
  clearFilter: string;
  /** First load: "Loading virtual machines…". */
  loading: (noun: string) => string;
  /** The loading line's name on the first load: "Loading virtual machines". */
  loadingLine: (noun: string) => string;
  /** Refreshing: the word for the holder's band ("Refreshing…"); the component draws only the line. */
  refreshing: string;
  /** The loading line's name while refreshing. */
  refreshingLine: string;
  /** Partial: "HV-DC2-N05 has not answered since 11:40." — `source` or `since` is '' when not known. */
  partial: (source: string, since: string) => string;
  /** Stale: "Data as of 11:46 — HV-DC2-N05 has not reported since." — `time` or `source` is '' when not known. */
  stale: (time: string, source: string) => string;
  retryNow: string;
  /** Error: the heading, "Couldn’t load virtual machines". */
  error: (noun: string) => string;
  retry: string;
  copyDetails: string;
  /** Said to assistive technology once the details are on the clipboard. */
  copied: string;
  /** The request's id in the code box: "req 01JE2XQ7M4R9". */
  request: (id: string) => string;
  /** Forbidden: the heading, "You don’t have access to DC2.TnD.CL.01". */
  forbidden: (object: string) => string;
  /** Forbidden: the role it needs, "Viewing it requires the Compute Operator role." */
  forbiddenRole: (role: string) => string;
  /** Not found: the heading, "SQL-PRD-01 no longer exists". */
  notFound: (object: string) => string;
  /** Not found: the last known place, "Last seen in DC2.TnD.CL.01, on HV-DC2-N03." */
  lastKnown: (place: string) => string;
  /** Not found: the link to the parent, "Back to DC2.TnD.CL.01". */
  backTo: (parent: string) => string;
}

export const NAIF_STATE_TEXT_EN: NaifStateText = {
  empty: (noun) => `No ${noun} yet`,
  noMatch: (noun, query, filter) => ({
    head: `No ${noun}${query ? ' match ' : ''}`,
    query: query ? `“${query}”` : '',
    tail: `${filter ? ` in ${filter}` : ''}.`,
  }),
  clearFilter: 'Clear filter',
  loading: (noun) => `Loading ${noun}…`,
  loadingLine: (noun) => `Loading ${noun}`,
  refreshing: 'Refreshing…',
  refreshingLine: 'Refreshing',
  partial: (source, since) =>
    `${source || 'Some sources'} ${source ? 'has' : 'have'} not answered${since ? ` since ${since}` : ''}.`,
  stale: (time, source) =>
    `Data ${time ? `as of ${time}` : 'out of date'}${source ? ` — ${source} has not reported since` : ''}.`,
  retryNow: 'Retry now',
  error: (noun) => `Couldn’t load ${noun}`,
  retry: 'Retry',
  copyDetails: 'Copy details',
  copied: 'Copied',
  request: (id) => `req ${id}`,
  forbidden: (object) => `You don’t have access to ${object}`,
  forbiddenRole: (role) => `Viewing it requires the ${role} role.`,
  notFound: (object) => `${object} no longer exists`,
  lastKnown: (place) => `Last seen in ${place}.`,
  backTo: (parent) => `Back to ${parent}`,
};

export const NAIF_STATE_TEXT = new InjectionToken<NaifStateText>('NAIF_STATE_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_STATE_TEXT_EN,
});

/** The state component's words in the app's language; what is not given stays English. */
export function provideNaifStateText(text: Partial<NaifStateText>): Provider {
  return { provide: NAIF_STATE_TEXT, useValue: { ...NAIF_STATE_TEXT_EN, ...text } };
}
