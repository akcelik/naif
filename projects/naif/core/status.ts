/**
 * The five status words the library shares (UIStruct's `StrctStatus`): one
 * vocabulary for every part that carries a state — a badge, a dot, a node, a
 * cable, a legend item. Drawn with the spec's mapping (§9): `success` the OK
 * colour, `warning` the watch colour, `critical` the critical colour,
 * `accent` the accent, `neutral` no colour at all.
 */
export type NaifStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/**
 * Naif's own states beyond the five (spec §9), for the parts that draw them:
 *
 * - `off`: a ring — what is closed (a VM that is off);
 * - `pending`: the accent dot and the accent's word — a change not yet applied;
 * - `unknown`: a dashed ring — what is not known; stale data is drawn so.
 *
 * Only an input that draws them takes them, beside the five:
 * `NaifStatus | NaifStatusExtra`.
 */
export type NaifStatusExtra = 'off' | 'pending' | 'unknown';

/**
 * Where a value's colour begins (UIStruct's `StrctThresholds`): past
 * `warning` the warning colour, past `critical` the critical one. A
 * progress bar and a gauge colour a value past it — equal has not passed
 * (K-20); a heatmap's cell takes the state at or above it. Policy data from
 * the API, never constants of the page (spec §9).
 */
export interface NaifThresholds {
  warning?: number;
  critical?: number;
}
