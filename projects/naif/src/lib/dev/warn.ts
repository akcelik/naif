/**
 * Dev-mode diagnostics: where a component is given something it accepts but
 * cannot honour, it says so — once a page, naming what was ignored and what
 * to write instead (UIStruct a639f7c: natural markup must not fail silently).
 *
 * Production cost: none, provided each call site is guarded inline —
 *
 *   if (typeof ngDevMode !== 'undefined' && ngDevMode) naifWarn('naif-icon', `…`);
 *
 * A production build defines `ngDevMode` as false and the minifier drops the
 * whole block, its words with it. A helper that returned the same test would
 * not be folded across the call, so the test stays at every call site; the
 * one here only keeps a test runner without Angular quiet.
 *
 * Every message starts with the component's own name in brackets,
 * `[naif-datagrid]`, so a console filter on `[naif` finds them all.
 */
const said = new Set<string>();

/**
 * Say it once a page. `key` tells two conditions of one component apart; by
 * default the message itself, so a message that carries a changing count
 * should give a key of its own.
 */
export function naifWarn(source: `naif-${string}`, message: string, key: string = message): void {
  if (typeof ngDevMode === 'undefined' || !ngDevMode) return;
  const id = `${source}\u0000${key}`;
  if (said.has(id)) return;
  said.add(id);
  console.warn(`[${source}] ${message}`);
}

/** Tests only: forget what was said, so the next test hears it again. Not public. */
export function naifForgetWarnings(): void {
  said.clear();
}
