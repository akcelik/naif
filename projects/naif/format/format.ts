import { LOCALE_ID, Pipe, PipeTransform, inject } from '@angular/core';
import { naifCapacity, type NaifDatagridValue } from '@akcelik/naif/datagrid';
import { naifDuration } from '@akcelik/naif/ledger';

/**
 * Units for an infrastructure console (UIStruct `format`, decision K-53),
 * beside the two Naif already had: a capacity (`naifCapacity`, 1024-based,
 * GB / TB as Windows writes them) and a duration (`naifDuration`). Each
 * gives the value and its unit apart, for the unit's own quieter span
 * (spec §9); numbers go through `Intl.NumberFormat`.
 *
 *   naifRate(2_400_000_000)  →  { value: '2.40', unit: 'Gbit/s' }
 *   naifSi(12_400)           →  { value: '12.4', unit: 'k' }
 *   naifSaid(naifRate(2.4e9))  →  "2.40 Gbit/s"
 *
 * The pipes are for words — a tooltip, a sentence, an accessible name —
 * where value and unit are one string:
 *
 *   [naifTooltip]="'Received ' + (nic.rxBps | naifRate)"
 *   {{ vm.memBytes | naifBytes }}           UIStruct's name; naifCapacity is the same
 *   {{ task.elapsedMs | naifDuration }}     on a page, still two spans: use the parts
 */

/** Three figures, as a capacity is written: 2.40, 41.0, 147. */
function threeFigures(n: number, step: number, locale?: string): string {
  const digits = step === 0 || n >= 99.95 ? 0 : n >= 9.995 ? 1 : 2;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

const RATE_UNITS = ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'];
const SI_PREFIXES = ['', 'k', 'M', 'G', 'T', 'P'];

/**
 * A line rate from bits per second, in steps of 1000 as a network counts
 * (a capacity counts in 1024, `naifCapacity`): "940 Mbit/s", "2.40 Gbit/s".
 * Bytes per second are a capacity per second: `naifCapacity` and "/s".
 */
export function naifRate(bitsPerSecond: number, locale?: string): NaifDatagridValue {
  if (!Number.isFinite(bitsPerSecond)) return { value: '', unit: null };
  let n = Math.abs(bitsPerSecond);
  let u = 0;
  while (n >= 1000 && u < RATE_UNITS.length - 1) {
    n /= 1000;
    u++;
  }
  // 999.96 Mbit/s rounds to "1,000": say it as the next unit's 1.00.
  if (u > 0 && u < RATE_UNITS.length - 1 && n >= 999.5) {
    n /= 1000;
    u++;
  }
  return {
    value: threeFigures(Math.sign(bitsPerSecond) * n, u, locale),
    unit: RATE_UNITS[u],
  };
}

/**
 * A count with an SI prefix for its magnitude — IOPS, packets, requests:
 * 12 400 → "12.4" "k", or with a unit "12.4" "k IOPS". The prefix is the
 * unit's start, so it goes in the unit's span. Under 1000 there is none.
 */
export function naifSi(value: number, locale?: string, unit = ''): NaifDatagridValue {
  if (!Number.isFinite(value)) return { value: '', unit: null };
  let n = Math.abs(value);
  let u = 0;
  while (n >= 1000 && u < SI_PREFIXES.length - 1) {
    n /= 1000;
    u++;
  }
  if (u > 0 && u < SI_PREFIXES.length - 1 && n >= 999.5) {
    n /= 1000;
    u++;
  }
  if (u === 0)
    return {
      value: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value),
      unit: unit || null,
    };
  return {
    value: threeFigures(Math.sign(value) * n, u, locale),
    unit: unit ? `${SI_PREFIXES[u]} ${unit}` : SI_PREFIXES[u],
  };
}

/**
 * Parts as one string, for words: "147 GB", "2 m 14 s", "12.4 k IOPS". A
 * value with nothing in it is "—", as an empty cell is.
 */
export function naifSaid(parts: NaifDatagridValue | readonly NaifDatagridValue[]): string {
  const list: readonly NaifDatagridValue[] = Array.isArray(parts) ? parts : [parts];
  const said = list
    .filter((p) => p.value !== '')
    .map((p) => (p.unit ? `${p.value} ${p.unit}` : p.value))
    .join(' ');
  return said || '—';
}

const DECIMAL_UNITS = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB'];

/**
 * A byte count in words (UIStruct's `strctFormatBytes`): 1024-based by
 * default, as Naif writes a capacity — GB / TB as Windows does, three figures
 * (K-18): "147 GB", "5.86 TB". `binary: false` counts in 1000s (kB, MB),
 * as a disk's label does. `digits` is taken: Naif writes three figures.
 * Not a number: "—".
 */
export function naifFormatBytes(
  bytes: number,
  options: { binary?: boolean; digits?: number; locale?: string } = {},
): string {
  const { binary = true, locale } = options;
  if (!Number.isFinite(bytes)) return '—';
  if (binary) return naifSaid(naifCapacity(bytes, locale));
  let n = Math.abs(bytes);
  let u = 0;
  while (n >= 1000 && u < DECIMAL_UNITS.length - 1) {
    n /= 1000;
    u++;
  }
  if (u > 0 && u < DECIMAL_UNITS.length - 1 && n >= 999.5) {
    n /= 1000;
    u++;
  }
  return naifSaid({ value: threeFigures(Math.sign(bytes) * n, u, locale), unit: DECIMAL_UNITS[u] });
}

/**
 * A line rate in words (UIStruct's `strctFormatRate`): "2.40 Gbit/s".
 * `digits` is taken: Naif writes three figures.
 */
export function naifFormatRate(
  bitsPerSecond: number,
  options: { digits?: number; locale?: string } = {},
): string {
  return naifSaid(naifRate(bitsPerSecond, options.locale));
}

/**
 * A duration in words (UIStruct's `strctFormatDuration`): "2 m 14 s",
 * "1 h 06 m" — two units at most, as the ledger says it; `maxUnits: 1`
 * keeps the larger one.
 */
export function naifFormatDuration(
  ms: number,
  options: { maxUnits?: number; locale?: string } = {},
): string {
  const { maxUnits = 2, locale } = options;
  return naifSaid(naifDuration(ms, locale).slice(0, Math.max(1, maxUnits)));
}

/**
 * A count with an SI prefix, in words (UIStruct's `strctFormatSi`):
 * "12.4 k IOPS". `digits` is taken: Naif writes three figures.
 */
export function naifFormatSi(
  value: number,
  options: { digits?: number; unit?: string; locale?: string } = {},
): string {
  return naifSaid(naifSi(value, options.locale, options.unit));
}

/**
 * The page's locale for a pipe; none when the pipe was made with `new`
 * outside an injector, as UIStruct's pipes may be — then `Intl` takes the
 * runtime's own.
 */
function pipeLocale(): string | undefined {
  try {
    return inject(LOCALE_ID);
  } catch {
    return undefined;
  }
}

/**
 * `{{ bytes | naifBytes }}` → "147 GB"; `{{ bytes | naifBytes : false }}`
 * in 1000s (UIStruct's `strctBytes`). For words, as the other pipes.
 */
@Pipe({ name: 'naifBytes' })
export class NaifBytesPipe implements PipeTransform {
  private readonly locale = pipeLocale();
  transform(bytes: number | null | undefined, binary = true, digits = 1): string {
    return bytes == null ? '—' : naifFormatBytes(bytes, { binary, digits, locale: this.locale });
  }
}

/** `{{ bytes | naifCapacity }}` → "147 GB": 1024-based, three figures, for words. */
@Pipe({ name: 'naifCapacity' })
export class NaifCapacityPipe implements PipeTransform {
  private readonly locale = pipeLocale();
  transform(bytes: number | null | undefined): string {
    return bytes == null ? '—' : naifSaid(naifCapacity(bytes, this.locale));
  }
}

/** `{{ bps | naifRate }}` → "2.40 Gbit/s", for words. */
@Pipe({ name: 'naifRate' })
export class NaifRatePipe implements PipeTransform {
  private readonly locale = pipeLocale();
  /** `digits` is UIStruct's, taken: Naif writes three figures. */
  transform(bitsPerSecond: number | null | undefined, digits = 1): string {
    void digits;
    return bitsPerSecond == null ? '—' : naifSaid(naifRate(bitsPerSecond, this.locale));
  }
}

/** `{{ ms | naifDuration }}` → "2 m 14 s", for words. */
@Pipe({ name: 'naifDuration' })
export class NaifDurationPipe implements PipeTransform {
  private readonly locale = pipeLocale();
  /** `maxUnits` is UIStruct's: 1 keeps the larger unit; Naif says two at most. */
  transform(ms: number | null | undefined, maxUnits = 2): string {
    return ms == null ? '—' : naifFormatDuration(ms, { maxUnits, locale: this.locale });
  }
}

/** `{{ n | naifSi : 'IOPS' }}` → "12.4 k IOPS", for words. */
@Pipe({ name: 'naifSi' })
export class NaifSiPipe implements PipeTransform {
  private readonly locale = pipeLocale();
  /** `digits` is UIStruct's, taken: Naif writes three figures. */
  transform(value: number | null | undefined, unit = '', digits = 1): string {
    void digits;
    return value == null ? '—' : naifSaid(naifSi(value, this.locale, unit));
  }
}
