/*
 * The three-layer state model (spec §13): what policy asks for (desired),
 * what the system has applied (configured), what the target reports
 * (observed) — and the one rule that reads them. Pure, so it can be read,
 * and tested, alone; the state comparison component draws what it says.
 */
import { naifDatagridIsEmpty } from '../datagrid/datagrid-model';

/**
 * A property's state, one per row:
 *
 * - `in-sync`: desired = configured = observed. Nothing is highlighted.
 * - `pending`: desired ≠ configured — the policy waits to be applied.
 * - `drift`: configured ≠ observed — the target moved away from what was
 *   applied.
 * - `unknown`: the observation is stale (§9), so nothing can vouch that the
 *   layers agree. Stale data is never in sync.
 */
export type NaifStateCompareState = 'in-sync' | 'pending' | 'drift' | 'unknown';

/**
 * What mends the row. `apply` writes desired into the configuration (and so
 * onto the target); `remediate` restores the target to what is configured.
 */
export type NaifStateCompareAction = 'apply' | 'remediate';

/** Whether two values of a layer say the same thing. */
export type NaifStateEquals<V = unknown> = (a: V, b: V) => boolean;

/** The three layers of one property, and whether the observation can be trusted. */
export interface NaifStateLayers<V = unknown> {
  desired: V;
  configured: V;
  observed: V;
  /** The observation is older than it should be (§9): observed cannot vouch for anything. */
  stale?: boolean;
}

/** What the rule says about one property. */
export interface NaifStateComparison {
  state: NaifStateCompareState;
  /**
   * The cells that say what is wrong: Configured says "not applied" (`accent`
   * 500) when desired ≠ configured; Observed's value turns `status-watch` 600
   * when configured ≠ observed. Both can be true at once.
   */
  highlight: { configured: boolean; observed: boolean };
  /** The row's one action; none when the row is in sync or unknown. */
  action: NaifStateCompareAction | null;
}

/** How many properties are in each state: the toolbar's summary. */
export interface NaifStateSummary {
  drift: number;
  pending: number;
  inSync: number;
  unknown: number;
  total: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * The default equality of two layer values:
 *
 * - two empty values are equal (null, undefined, NaN, '') — both say "—";
 * - numbers, strings and booleans are strictly equal (`4` is not `'4'`,
 *   `'ReFS'` is not `'refs'`);
 * - dates by their instant; arrays item by item, in order; plain objects
 *   key by key — each with this same rule;
 * - anything else only when it is the same object.
 *
 * An app with its own sense of sameness (a tolerance, a case-blind name)
 * gives its own `equals`.
 */
export function naifStateEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  // Nothing said, either way: the grid draws both as "—".
  const ea = naifDatagridIsEmpty(a);
  const eb = naifDatagridIsEmpty(b);
  if (ea || eb) return ea && eb;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => naifStateEquals(x, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return (
      ka.length === kb.length &&
      ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && naifStateEquals(a[k], b[k]))
    );
  }
  return false;
}

/**
 * The comparison rule (spec §13):
 *
 *   desired = configured = observed  →  in sync, nothing highlighted
 *   desired ≠ configured             →  pending apply; Configured says "not applied"
 *   configured ≠ observed            →  drift; Observed's value in status-watch 600
 *
 * When both differ (a policy change waits AND the target moved), the row is
 * in `drift` — the worse of the two, and the one count it adds to — with
 * both cells highlighted, each saying its own truth. Its action is `apply`:
 * applying the desired value brings all three layers together, where
 * remediating would restore a configuration the policy has already left.
 *
 * A stale observation cannot show drift or agreement: the row is `unknown`,
 * unless desired ≠ configured, which needs no observation — then `pending`.
 */
export function naifStateCompare<V>(
  layers: NaifStateLayers<V>,
  equals: NaifStateEquals<V> = naifStateEquals,
): NaifStateComparison {
  const pending = !equals(layers.desired, layers.configured);
  const drift = !layers.stale && !equals(layers.configured, layers.observed);
  const state: NaifStateCompareState = drift
    ? 'drift'
    : pending
      ? 'pending'
      : layers.stale
        ? 'unknown'
        : 'in-sync';
  return {
    state,
    highlight: { configured: pending, observed: drift },
    action: pending ? 'apply' : drift ? 'remediate' : null,
  };
}

/** The counts of the toolbar's summary: "1 drift · 1 pending · 4 in sync". */
export function naifStateSummary(comparisons: Iterable<NaifStateComparison>): NaifStateSummary {
  const out: NaifStateSummary = { drift: 0, pending: 0, inSync: 0, unknown: 0, total: 0 };
  for (const c of comparisons) {
    out.total++;
    if (c.state === 'drift') out.drift++;
    else if (c.state === 'pending') out.pending++;
    else if (c.state === 'unknown') out.unknown++;
    else out.inSync++;
  }
  return out;
}
