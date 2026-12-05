/**
 * Any part of a group of words, at any depth: what a words provider takes
 * (`provideNaifText`, `provideNaifLedgerText`, …). A word left out stays
 * as it was, its siblings included — `{ columns: { task: 'Görev' } }`
 * changes one column's name and keeps the others. A function or a list is
 * given whole.
 */
export type NaifTextPart<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [K in keyof T]?: NaifTextPart<T[K]> }
      : T;

/** A group of words: a plain object, merged word by word. */
function isGroup(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * `given` laid over `base`, group by group at every depth; a word given as
 * `undefined` keeps the base's.
 */
export function naifTextOverlay<T>(base: T, given: NoInfer<NaifTextPart<T>> | null | undefined): T {
  return given == null ? base : (overlay(base, given) as T);
}

function overlay(base: unknown, given: unknown): unknown {
  if (!isGroup(base) || !isGroup(given)) return given;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(given)) {
    if (value !== undefined) out[key] = overlay(base[key], value);
  }
  return out;
}
