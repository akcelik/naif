import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
} from '@angular/core';
import { NAIF_TEXT, naifMoment } from '@akcelik/naif/text';
import { ɵnaifBreakable as naifBreakable } from '@akcelik/naif/core';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/**
 * A stat's status (UIStruct's `StrctMetricStatus`): its value is coloured
 * only when it is out of the normal (`warning`, `critical`), notably good
 * (`success`) or the place of interaction (`accent`).
 */
export type NaifMetricStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/** The widest a strip is laid out at each width (spec §10): 6, then 3 under 1080 px, 2 under 620 px. */
const MOST = { l: 6, m: 3, s: 2 } as const;
type Size = keyof typeof MOST;

/** How many columns `n` cells take at most `most` across: a count that divides them, if one fits. */
function columnsFor(n: number, most: number): number {
  if (n <= most) return Math.max(1, n);
  for (let c = most; c >= 2; c--) if (n % c === 0) return c;
  return most;
}

/** Where one cell stands in a layout: does it start a row, and how many columns it spans. */
interface Place {
  first: boolean;
  span: number;
}

/**
 * The page's own summary (spec §10, §6): a row of measures on the ground,
 * parted by the shared line — the grid's 1 px gaps over `line-rule`, a rule
 * above and below, no sheet.
 *
 *   <naif-stat-strip>
 *     <div naif-stat label="Volumes" value="4 of 4 ready" tone="success" sub="all online"></div>
 *     <div naif-stat label="Used" [value]="1.1" unit="%" sub="276 GB of 24.0 TB"></div>
 *     <div naif-stat label="Free" [value]="23.7" unit="TB" sub="18.9 TB until the 80% limit"></div>
 *     <div naif-stat label="Storage QoS" value="None" tone="warning" sub="no policy assigned"></div>
 *   </naif-stat-strip>
 *
 * - A `<dl>`: each cell is a `div` holding its LABEL (`dt`) and its value and
 *   sub-line (`dd`).
 * - Six across; three when the strip is 1080 px wide or less, two at 620 px
 *   or less — measured on the strip itself (a container query), so it lays
 *   out right in any column. The column count divides the cells where it
 *   can; where it cannot, the last cell spans the rest of its row, so no
 *   empty cell leaves a grey patch of the line's colour.
 * - The first cell of every row has no left padding: the strip's words line
 *   up with the page's.
 * - The strip is a block that fills its column; it sets no width of its own.
 */
@Component({
  selector: 'naif-stat-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<dl class="naif-stat-strip__grid"><ng-content /></dl>`,
  host: {
    class: 'naif-stat-strip',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel() || words.summary',
    '[style.--naif-stat-cols-l]': 'columns().l',
    '[style.--naif-stat-cols-m]': 'columns().m',
    '[style.--naif-stat-cols-s]': 'columns().s',
  },
  styles: [
    `
      .naif-stat-strip {
        display: block;
        min-width: 0;
        container: naif-stat-strip / inline-size;
      }
      /* The shared line: cells on the ground, 1 px apart over the rule. */
      .naif-stat-strip__grid {
        display: grid;
        grid-template-columns: repeat(var(--naif-stat-cols-l, 6), minmax(0, 1fr));
        gap: 1px;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--nf-line-rule);
        border-bottom: 1px solid var(--nf-line-rule);
        background: var(--nf-line-rule);
      }

      /* A cell: 16 22 18, LABEL / value / sub-line, 3 px apart. */
      .naif-stat {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        padding: 16px 22px 18px;
        background: var(--nf-surface-ground);
        grid-column: span var(--naif-stat-span-l, 1);
      }
      .naif-stat--first-l {
        padding-inline-start: 0;
      }
      @container naif-stat-strip (max-width: 1080px) {
        .naif-stat-strip__grid {
          grid-template-columns: repeat(var(--naif-stat-cols-m, 3), minmax(0, 1fr));
        }
        .naif-stat {
          padding-inline-start: 22px;
          grid-column: span var(--naif-stat-span-m, 1);
        }
        .naif-stat--first-m {
          padding-inline-start: 0;
        }
      }
      @container naif-stat-strip (max-width: 620px) {
        .naif-stat-strip__grid {
          grid-template-columns: repeat(var(--naif-stat-cols-s, 2), minmax(0, 1fr));
        }
        .naif-stat {
          padding-inline-start: 22px;
          grid-column: span var(--naif-stat-span-s, 1);
        }
        .naif-stat--first-s {
          padding-inline-start: 0;
        }
      }

      .naif-stat__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .naif-stat__value,
      .naif-stat__sub {
        min-width: 0;
        margin: 0;
        overflow-wrap: anywhere;
      }
      /* The value: 22/600, neutral while all is well. */
      .naif-stat__value {
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
        color: var(--nf-text-primary);
      }
      .naif-stat__unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .naif-stat--accent .naif-stat__value {
        color: var(--nf-accent);
      }
      .naif-stat--success .naif-stat__value {
        color: var(--nf-status-ok);
      }
      .naif-stat--warning .naif-stat__value {
        color: var(--nf-status-watch);
      }
      .naif-stat--critical .naif-stat__value {
        color: var(--nf-status-critical);
      }
      /* Stale data is never healthy (§9): a grey value, the dashed ring of
         unknown and the time of the last look, whatever the tone was. */
      .naif-stat.naif-stat--stale .naif-stat__value {
        color: var(--nf-text-tertiary);
      }
      .naif-stat__as-of {
        margin-inline-start: 8px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        white-space: nowrap;
        color: var(--nf-text-tertiary);
      }
      .naif-stat__ring {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 7px;
        border: 1px dashed var(--nf-text-tertiary);
        border-radius: 50%;
        vertical-align: 1px;
      }
      /* The sub-line: what the value means here. */
      .naif-stat__sub {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-stat__sub--mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .naif-stat__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Under the header or the tabs of an object page. */
      :is(.naif-page-header, .naif-tabs) + .naif-stat-strip {
        margin-top: 24px;
      }

      /* Forced colours paint backgrounds the canvas: the line is drawn in the
         text colour and the cells keep the canvas over it. */
      @media (forced-colors: active) {
        .naif-stat-strip__grid {
          forced-color-adjust: none;
          border-color: CanvasText;
          background: CanvasText;
        }
        .naif-stat {
          forced-color-adjust: auto;
        }
        .naif-stat__ring {
          border-color: GrayText;
        }
        /* Stale is never live (§9): the value in the system's grey. */
        .naif-stat.naif-stat--stale .naif-stat__value,
        .naif-stat.naif-stat--stale .naif-stat__unit {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifStatStrip {
  protected readonly words = inject(NAIF_TEXT);
  /** The strip's accessible name, `aria-label="…"`. */
  readonly ariaLabel = input('', { alias: 'aria-label' });

  private readonly stats = contentChildren(NaifStat, { descendants: true });

  /** The column count at each width: wide, under 1080 px, under 620 px. */
  protected readonly columns = computed(() => {
    const n = this.stats().length;
    return { l: columnsFor(n, MOST.l), m: columnsFor(n, MOST.m), s: columnsFor(n, MOST.s) };
  });

  /**
   * Where `stat` stands at each width.
   * @internal
   */
  placeOf(stat: NaifStat): Record<Size, Place> | null {
    const stats = this.stats();
    const i = stats.indexOf(stat);
    if (i < 0) return null;
    const n = stats.length;
    const cols = this.columns();
    const place = (c: number): Place => {
      const rest = n % c;
      const last = i === n - 1;
      return { first: i % c === 0, span: last && rest ? c - rest + 1 : 1 };
    };
    return { l: place(cols.l), m: place(cols.m), s: place(cols.s) };
  }
}

/**
 * One measure of a stat strip (spec §10): a LABEL, the value — a number or a
 * short state ("4 of 4 ready") — and a sub-line that gives it context
 * ("18.9 TB until the 80% limit").
 *
 *   <div naif-stat label="Free" [value]="23.7" unit="TB" sub="18.9 TB until the 80% limit"></div>
 *   <div naif-stat label="Fullest" [value]="2.4" unit="%" sub="DC2.CSV.Prd.Int.T01.L001" subMono></div>
 *   <div naif-stat label="Nodes" value="3 of 4 up" tone="critical" sub="HV-DC2-N05 lost · 14:20"></div>
 *   <div naif-stat label="IOPS" [value]="18400" stale [asOf]="lastPoll" sub="read + write"></div>
 *
 * - A number is written with `Intl.NumberFormat` in the page's locale
 *   (`format` takes its options; one decimal at most by default). A unit
 *   from those options (`style: 'unit'`, `'percent'`) and `unit` are their
 *   own quieter spans, 400, `text-tertiary`. Without `value`, the projected
 *   content is the value.
 * - The value is coloured only out of the normal or notably good (`tone`);
 *   when the words do not say the state, `toneLabel` says it to a screen
 *   reader.
 * - A mono sub-line is a name: it breaks after a dot or a dash, never inside
 *   a part, and is never cut short.
 * - Stale data never looks healthy (§9, mandatory): with `stale` the value
 *   turns grey whatever its tone, and the dashed ring and "as of 11:46" (in
 *   the user's time zone, the UTC instant in the tooltip) stand beside it.
 */
@Component({
  selector: 'div[naif-stat]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifTooltip],
  template: `<dt class="naif-stat__label">{{ label() }}</dt>
    <dd class="naif-stat__value">
      @if (toneLabel()) {
        <span class="naif-stat__sr">{{ toneLabel() }}: </span>
      }
      <span class="naif-stat__figure" dir="ltr">
        @for (part of parts(); track $index) {
          <span [class]="part.unit ? 'naif-stat__unit' : 'naif-stat__number'">{{ part.text }}</span>
        }
      </span>
      <ng-content />
      <!-- Where "as of" may go to its own line: Chrome breaks before its ring by
           itself, Firefox needs to be told (at 320 px it ran past the window). -->
      <wbr />
      @if (time(); as t) {
        <span class="naif-stat__as-of"
          ><span class="naif-stat__ring" aria-hidden="true"></span>{{ words.asOf.head
          }}<time [attr.datetime]="t.iso" [naifTooltip]="t.iso">{{ t.local }}</time
          >{{ words.asOf.tail }}</span
        >
      } @else if (stale()) {
        <span class="naif-stat__as-of"
          ><span class="naif-stat__ring" aria-hidden="true"></span>{{ words.outOfDate }}</span
        >
      }
    </dd>
    @if (sub()) {
      <dd class="naif-stat__sub" [class.naif-stat__sub--mono]="subMono()">
        @for (part of subParts(); track $index) {
          <span>{{ part }}</span><wbr />
        }
      </dd>
    }`,
  host: {
    class: 'naif-stat',
    '[class.naif-stat--accent]': "tone() === 'accent'",
    '[class.naif-stat--success]': "tone() === 'success'",
    '[class.naif-stat--warning]': "tone() === 'warning'",
    '[class.naif-stat--critical]': "tone() === 'critical'",
    '[class.naif-stat--stale]': 'stale()',
    '[class.naif-stat--first-l]': 'place()?.l?.first',
    '[class.naif-stat--first-m]': 'place()?.m?.first',
    '[class.naif-stat--first-s]': 'place()?.s?.first',
    '[style.--naif-stat-span-l]': 'place()?.l?.span',
    '[style.--naif-stat-span-m]': 'place()?.m?.span',
    '[style.--naif-stat-span-s]': 'place()?.s?.span',
  },
})
export class NaifStat {
  private readonly locale = inject(LOCALE_ID);
  private readonly strip = inject(NaifStatStrip, { optional: true });

  /** The LABEL. */
  readonly label = input.required<string>();
  /** A number (formatted in the locale) or a short state; unset, the projected content. */
  readonly value = input<number | string | null | undefined>(undefined);
  /** A unit after the value, in its own quieter span: TB, pts. A bare `%` takes no space. */
  readonly unit = input('');
  /** `Intl.NumberFormat` options for a numeric value. */
  readonly format = input<Intl.NumberFormatOptions>({ maximumFractionDigits: 1 });
  /** Colour the value: out of the normal (`warning`, `critical`) or notably good (`success`). */
  readonly tone = input<NaifMetricStatus>('neutral');
  /** The state in words for a screen reader, when the value does not say it. */
  readonly toneLabel = input('');
  /** The line under the value: its context. */
  readonly sub = input('');
  /** The sub-line is a name — a CSV, a host — in mono. */
  readonly subMono = input(false, { transform: booleanAttribute });
  /** The value is older than it should be: grey, whatever its tone, with the time of the last look. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the value was last observed (a Date or an ISO 8601 string); shown while stale. */
  readonly asOf = input<Date | string | null | undefined>(undefined);

  protected readonly place = computed(() => this.strip?.placeOf(this) ?? null);

  /** A name breaks after a dot or a dash, never inside a part; words break as words. */
  protected readonly subParts = computed(() =>
    this.subMono() ? naifBreakable(this.sub()) : [this.sub()],
  );

  /** The value in its parts: the number's, and the unit's in their own spans. */
  protected readonly parts = computed(() => {
    const value = this.value();
    const parts: { text: string; unit: boolean }[] = [];
    const push = (text: string, unit: boolean) => {
      const last = parts[parts.length - 1];
      if (last && last.unit === unit) last.text += text;
      else parts.push({ text, unit });
    };
    if (typeof value === 'number' && Number.isFinite(value)) {
      const format = new Intl.NumberFormat(this.locale, this.format());
      for (const part of format.formatToParts(value))
        push(part.value, part.type === 'unit' || part.type === 'percentSign');
    } else if (typeof value === 'string' && value) {
      push(value, false);
    } else if (value !== undefined) {
      // No reading — null, NaN, '' — is a quiet dash, and no unit is left
      // alone (§6). Undefined leaves the projected content as the value.
      push('—', false);
      return parts;
    }
    const unit = this.unit();
    if (unit) {
      if (unit !== '%') push(' ', false);
      push(unit, true);
    }
    return parts;
  });

  protected readonly words = inject(NAIF_TEXT);

  /** "as of" — HH:mm in the user's time zone, the day when not today, the instant in UTC — while stale. */
  protected readonly time = computed(() =>
    this.stale() ? naifMoment(this.asOf(), this.locale) : null,
  );
}
