import { InjectionToken, Provider } from '@angular/core';

/**
 * The state comparison's own words — its columns, the states, the actions,
 * the summary and the footer's three terms. English by default; an app in
 * another language, or one that names its own system ("what the controller has
 * applied"), gives its own with `provideNaifStateCompareText()`. Counts
 * arrive already formatted (`Intl.NumberFormat`).
 */
export interface NaifStateCompareText {
  /** The language the words are in, for `lang` on the LABELs (uppercase needs it). */
  lang: string;
  /** What the rows are, in the plural: "No properties." */
  noun: string;
  columns: {
    property: string;
    desired: string;
    configured: string;
    observed: string;
    status: string;
    /** Read by assistive technology only. */
    action: string;
  };
  /** The states, as the Status column says them. */
  inSync: string;
  pending: string;
  drift: string;
  unknown: string;
  /** "Drift · since 09:05". */
  since: string;
  /** The Configured cell while desired is not applied. */
  notApplied: string;
  /** Before configured's own value, under "not applied": "now 2,048 MB". */
  now: string;
  /** Said to a screen reader after an observed value that drifted. */
  differs: string;
  /** Said to a screen reader after a stale observed value. */
  lastKnown: string;
  /** The rows' actions; the button's name adds the property's: "Apply Storage QoS policy". */
  apply: string;
  remediate: string;
  history: string;
  reconcile: string;
  /** The toolbar's summary. */
  summary: {
    drift: (count: string) => string;
    pending: (count: string) => string;
    inSync: (count: string) => string;
    unknown: (count: string) => string;
    /** Before the time of the last reconcile: "reconciled 11:40". */
    reconciled: string;
  };
  /** The footer band: one line for each of the three terms. */
  terms: { desired: string; configured: string; observed: string };
  /** How a boolean value reads. */
  on: string;
  off: string;
}

export const NAIF_STATE_COMPARE_TEXT_EN: NaifStateCompareText = {
  lang: 'en',
  noun: 'properties',
  columns: {
    property: 'Property',
    desired: 'Desired',
    configured: 'Configured',
    observed: 'Observed',
    status: 'Status',
    action: 'Action',
  },
  inSync: 'In sync',
  pending: 'Pending apply',
  drift: 'Drift',
  unknown: 'Unknown',
  since: 'since',
  notApplied: 'not applied',
  now: 'now',
  differs: 'differs from configured',
  lastKnown: 'last known value',
  apply: 'Apply',
  remediate: 'Remediate',
  history: 'History',
  reconcile: 'Reconcile now',
  summary: {
    drift: (n) => `${n} drift`,
    pending: (n) => `${n} pending`,
    inSync: (n) => `${n} in sync`,
    unknown: (n) => `${n} unknown`,
    reconciled: 'reconciled',
  },
  terms: {
    desired: 'what policy says',
    configured: 'what has been applied',
    observed: 'what the target reports',
  },
  on: 'On',
  off: 'Off',
};

export const NAIF_STATE_COMPARE_TEXT = new InjectionToken<NaifStateCompareText>(
  'NAIF_STATE_COMPARE_TEXT',
  { providedIn: 'root', factory: () => NAIF_STATE_COMPARE_TEXT_EN },
);

/**
 * The state comparison's words in the app's language; what is not given
 * stays English. `columns`, `summary` and `terms` merge key by key.
 */
export function provideNaifStateCompareText(
  text: Partial<
    Omit<NaifStateCompareText, 'columns' | 'summary' | 'terms'> & {
      columns: Partial<NaifStateCompareText['columns']>;
      summary: Partial<NaifStateCompareText['summary']>;
      terms: Partial<NaifStateCompareText['terms']>;
    }
  >,
): Provider {
  const en = NAIF_STATE_COMPARE_TEXT_EN;
  return {
    provide: NAIF_STATE_COMPARE_TEXT,
    useValue: {
      ...en,
      ...text,
      columns: { ...en.columns, ...text.columns },
      summary: { ...en.summary, ...text.summary },
      terms: { ...en.terms, ...text.terms },
    } satisfies NaifStateCompareText,
  };
}
