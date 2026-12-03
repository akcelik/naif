/** A moment as shown: the user's clock, and the ISO 8601 instant in UTC for the tooltip. */
export interface NaifMoment {
  local: string;
  iso: string;
}

const formats = new Map<string, Intl.DateTimeFormat>();

function format(locale: string, kind: 'time' | 'day' | 'year'): Intl.DateTimeFormat {
  const key = `${locale}\u0000${kind}`;
  let f = formats.get(key);
  if (!f) {
    const time = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
    f = new Intl.DateTimeFormat(locale, {
      ...time,
      ...(kind === 'time' ? {} : { day: 'numeric', month: 'short' }),
      ...(kind === 'year' ? { year: 'numeric' } : {}),
    });
    formats.set(key, f);
  }
  return f;
}

/**
 * A moment as Naif says it (spec §9): HH:mm in the user's time zone, with
 * its day when that is not today — and its year when not this year — so
 * data three days old never reads as this morning's (review R-40). `null`
 * for nothing, or for a value that is not a time.
 */
export function naifMoment(
  value: Date | string | number | null | undefined,
  locale: string,
  now: number = Date.now(),
): NaifMoment | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date(now);
  const sameYear = date.getFullYear() === today.getFullYear();
  const sameDay =
    sameYear && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
  const kind = sameDay ? 'time' : sameYear ? 'day' : 'year';
  return {
    local: format(locale, kind).format(date),
    iso: date.toISOString().replace(/\.000Z$/, 'Z'),
  };
}
