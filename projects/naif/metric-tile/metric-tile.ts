import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifSparkline, type NaifChartStatus } from '@akcelik/naif/chart';
import { NAIF_TEXT, naifMoment } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/**
 * A metric's status (UIStruct's `StrctMetricStatus`): its value is coloured
 * only when it is out of the normal (`warning`, `critical`), notably good
 * (`success`) or the place of interaction (`accent`).
 */
export type NaifMetricStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/**
 * The tile's meter: a Naif meter or progress bar under the value and above
 * the description, so "62 %" and "of 80 GB" read as one thing (UIStruct's
 * `[strctMetricMeter]`).
 *
 *   <naif-metric-tile label="Memory" [value]="62" unit="%">
 *     <naif-progress naifMetricMeter [value]="62" ariaLabel="Memory" />
 *   </naif-metric-tile>
 */
@Directive({ selector: '[naifMetricMeter]' })
export class NaifMetricMeter {}

/**
 * One measure on its own sheet (UIStruct's `strct-metric-tile`): a LABEL, the
 * value and its unit, a change, a meter, a description, a trend line. The
 * page's row of measures is the stat strip (spec §10); this is the tile a
 * dashboard places on its own, or links from.
 *
 *   <naif-metric-tile label="CPU" [value]="62" unit="%" icon="cpu"
 *                     status="warning" [delta]="8" [data]="cpuTrend" />
 *   <naif-metric-tile label="Nodes" [value]="14" description="2 down"
 *                     descriptionStatus="warning" href="/nodes" navigate="app"
 *                     (activated)="router.navigate(['/nodes'])" />
 *
 * - A sheet with no frame, set off by its shadow, as a card (K-80). The
 *   status colours the value, never the edge: trouble does not touch the
 *   sheet (as on a card); `statusLabel` says it to a screen reader when the words do not.
 *   UIStruct's status rail is not drawn.
 * - A number is written with `Intl.NumberFormat` in the page's locale
 *   (`format` takes its options); the unit is its own quieter span. A bare
 *   `%` takes no space.
 * - The change (`delta`): an arrow and the amount; good in the OK colour,
 *   bad in the critical one, none in the quiet ink, and a sentence for a
 *   screen reader. `invertDelta` when up is bad — errors, latency.
 * - With `href` the whole tile is one link; `interactive` makes it one
 *   button that emits `activated`; `pressed` makes that button a filter that
 *   says it is on — the ink frame and its second line, as a selected card.
 *   Hover deepens the shadow, keyboard focus is the halo (K-14).
 * - `loading`: the loading line on the tile's top edge and a quiet dash for
 *   the value (spec §19: no skeleton).
 * - Stale data never looks healthy (§9): with `stale` the value and the
 *   trend turn grey whatever the status, beside the dashed ring and "as of".
 */
@Component({
  selector: 'naif-metric-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifLoadingLine, NaifSparkline, NaifTooltip],
  template: `<naif-loading-line
      class="naif-metric-tile__loading"
      [active]="loading()"
      [label]="label()"
    />
    <div class="naif-metric-tile__top">
      @if (icon()) {
        <naif-icon class="naif-metric-tile__icon" [name]="icon()" [size]="iconSize()" />
      }
      <span class="naif-metric-tile__label">{{ label() }}</span>
      @if (hasDelta() && !loading()) {
        <span class="naif-metric-tile__delta naif-metric-tile__delta--{{ deltaTone() }}">
          <naif-icon [name]="deltaIcon()" [size]="12" />
          <span aria-hidden="true" dir="ltr">{{ deltaFigure() }}</span>
          <span class="naif-metric-tile__sr">{{ deltaText() }}</span>
        </span>
      }
    </div>
    <!-- A space between the words, for the text read whole; a flex column draws none. -->
    &ngsp;
    <div class="naif-metric-tile__value naif-metric-tile__value--{{ status() }}">
      @if (statusLabel() && !loading()) {
        <span class="naif-metric-tile__sr">{{ statusLabel() }}: </span>
      }
      <span class="naif-metric-tile__figure" dir="ltr">
        @for (part of parts(); track $index) {
          <span [class]="part.unit ? 'naif-metric-tile__unit' : 'naif-metric-tile__number'">{{
            part.text
          }}</span>
        }
      </span>
      <wbr />
      @if (time(); as t) {
        <span class="naif-metric-tile__as-of"
          ><span class="naif-metric-tile__ring" aria-hidden="true"></span>{{ words.asOf.head
          }}<time [attr.datetime]="t.iso" [naifTooltip]="t.iso">{{ t.local }}</time
          >{{ words.asOf.tail }}</span
        >
      } @else if (stale()) {
        <span class="naif-metric-tile__as-of"
          ><span class="naif-metric-tile__ring" aria-hidden="true"></span
          >{{ words.outOfDate }}</span
        >
      }
    </div>

    <div class="naif-metric-tile__meter"><ng-content select="[naifMetricMeter]" /></div>

    @if (shownDescription()) {
      @let tone = shownDescriptionStatus() ?? 'none';
      &ngsp;
      <div
        class="naif-metric-tile__description naif-metric-tile__description--{{
          tone
        }} naif-mt__caption naif-mt__caption--{{ tone }}"
      >
        {{ shownDescription() }}
      </div>
    }

    @if (data().length) {
      <div class="naif-metric-tile__spark">
        <naif-sparkline
          [data]="data()"
          [status]="sparkStatus()"
          [stale]="stale()"
          [ariaLabel]="label()"
          area
          [width]="null"
          [height]="28"
        />
      </div>
    }
    @if (href()) {
      <a
        class="naif-metric-tile__hit"
        [href]="href()"
        [attr.aria-label]="hitLabel()"
        (click)="onHrefClick($event)"
      ></a>
    } @else if (interactive()) {
      <button
        type="button"
        class="naif-metric-tile__hit"
        [attr.aria-label]="hitLabel()"
        [attr.aria-pressed]="pressed() === null ? null : pressed() ? 'true' : 'false'"
        (click)="activated.emit()"
      ></button>
    }`,
  host: {
    class: 'naif-metric-tile',
    '[class.naif-metric-tile--actionable]': 'href() || interactive()',
    '[class.naif-metric-tile--pressed]': 'pressed() === true',
    '[class.naif-metric-tile--sm]': "size() === 'sm'",
    '[class.naif-metric-tile--loading]': 'loading()',
    '[class.naif-metric-tile--stale]': 'stale()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
  styles: [
    `
      /* A sheet set off by its shadow, no frame (K-80); the content never moves. */
      .naif-metric-tile {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        padding: var(--nf-space-16) var(--nf-card-pad-x) var(--nf-space-18);
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
        box-shadow: var(--nf-sheet-shadow);
      }
      /* sm: a counter beside a verdict, not a dashboard tile. */
      .naif-metric-tile--sm {
        gap: var(--nf-space-2);
        padding: var(--nf-space-8) var(--nf-space-12);
      }
      /* On the tile's top edge: out of the flow. */
      .naif-metric-tile > .naif-metric-tile__loading {
        position: absolute;
        inset-block-start: 0;
        inset-inline: 0;
      }

      .naif-metric-tile__top {
        display: flex;
        align-items: center;
        gap: var(--nf-space-8);
        min-width: 0;
      }
      .naif-metric-tile__icon {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__label {
        overflow: hidden;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--nf-text-secondary);
      }

      /* The change: an arrow and the amount, at the line's end. */
      .naif-metric-tile__delta {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: var(--nf-space-2);
        margin-inline-start: auto;
        font: var(--nf-type-small);
        font-weight: 500;
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__delta--up {
        color: var(--nf-status-ok);
      }
      .naif-metric-tile__delta--down {
        color: var(--nf-status-critical);
      }

      /* The value: neutral while all is well. */
      .naif-metric-tile__value {
        min-width: 0;
        overflow-wrap: anywhere;
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
        color: var(--nf-text-primary);
      }
      .naif-metric-tile--sm .naif-metric-tile__value {
        font: var(--nf-type-value-s);
        letter-spacing: var(--nf-type-value-s-tracking);
      }
      .naif-metric-tile__unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__value--accent {
        color: var(--nf-accent);
      }
      .naif-metric-tile__value--success {
        color: var(--nf-status-ok);
      }
      .naif-metric-tile__value--warning {
        color: var(--nf-status-watch);
      }
      .naif-metric-tile__value--critical {
        color: var(--nf-status-critical);
      }
      /* Loading and stale: never a healthy colour. */
      .naif-metric-tile.naif-metric-tile--loading .naif-metric-tile__value,
      .naif-metric-tile.naif-metric-tile--stale .naif-metric-tile__value {
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__as-of {
        margin-inline-start: var(--nf-space-8);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        white-space: nowrap;
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__ring {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 7px;
        border: 1px dashed var(--nf-text-tertiary);
        border-radius: 50%;
        vertical-align: 1px;
      }

      .naif-metric-tile__meter:empty {
        display: none;
      }
      .naif-metric-tile__meter {
        padding-block: var(--nf-space-4);
      }

      /* The description: what the value means here. "2 down" can carry the
         warning while the 14 nodes above it do not. */
      .naif-metric-tile__description {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-metric-tile__description--accent {
        color: var(--nf-accent);
      }
      .naif-metric-tile__description--success {
        color: var(--nf-status-ok);
      }
      .naif-metric-tile__description--warning {
        color: var(--nf-status-watch);
      }
      .naif-metric-tile__description--critical {
        color: var(--nf-status-critical);
      }

      .naif-metric-tile__spark {
        margin-block-start: var(--nf-space-6);
        line-height: 0;
      }

      /* The whole tile is the target: the hit area covers it, the frame too. */
      .naif-metric-tile__hit {
        position: absolute;
        inset: -1px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: none;
        cursor: pointer;
      }
      .naif-metric-tile__hit:focus-visible {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-metric-tile--actionable:not(.naif-metric-tile--pressed):is(
          :hover,
          [data-naif-state~='hover']
        ) {
        box-shadow: var(--nf-sheet-shadow-hover);
      }
      /* A tile that is a filter and on: the ink frame and a second ink line
         3px out, as a selected card — not colour alone. */
      .naif-metric-tile--pressed {
        border-color: var(--nf-text-primary);
        outline: 1px solid var(--nf-text-primary);
        outline-offset: 3px;
      }

      .naif-metric-tile__sr {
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

      /* Forced colours: the shadow is gone, so the tile takes a frame in the
         text colour, the pressed one in the
         highlight; focus is the outline the halo cannot be; stale is grey. */
      @media (forced-colors: active) {
        .naif-metric-tile {
          border-color: CanvasText;
        }
        .naif-metric-tile--pressed {
          border-color: Highlight;
          outline-color: CanvasText;
        }
        .naif-metric-tile__hit:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: 3px;
          box-shadow: none;
        }
        .naif-metric-tile__ring {
          border-color: GrayText;
        }
        .naif-metric-tile.naif-metric-tile--stale .naif-metric-tile__value,
        .naif-metric-tile.naif-metric-tile--stale .naif-metric-tile__unit {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifMetricTile {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** The LABEL, above the value. */
  readonly label = input.required<string>();
  /** The headline value: a number (formatted in the locale) or a short state. */
  readonly value = input.required<string | number | null>();
  /** A unit after the value, in its own quieter span (`%`, `GB`). */
  readonly unit = input('');
  /** `Intl.NumberFormat` options for a numeric value and the change. Naif's. */
  readonly format = input<Intl.NumberFormatOptions>({ maximumFractionDigits: 1 });
  /** A leading icon. */
  readonly icon = input<NaifIconKey>('');
  /** Colours the value (neutral by default). */
  readonly status = input<NaifMetricStatus>('neutral');
  /** The state in words for a screen reader, when the value does not say it. Naif's. */
  readonly statusLabel = input('');
  /** The line under the value: its context ("of 256 GB"). */
  readonly description = input<string | undefined>(undefined);
  /** UIStruct's name for {@link description}. */
  readonly caption = input('');
  /**
   * Colours the description instead of the value — "2 down" is the warning,
   * the 14 nodes above it are not. `null` keeps it quiet.
   */
  readonly descriptionStatus = input<NaifMetricStatus | null | undefined>(undefined);
  /** UIStruct's name for {@link descriptionStatus}. */
  readonly captionStatus = input<NaifMetricStatus | null>(null);
  /** The whole tile is one link. */
  readonly href = input<string | null>(null);
  /** The whole tile is one button that emits `activated`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * The tile is a filter: `true` draws it on and says `aria-pressed`, `false`
   * says it is off. `null` (the default) is no toggle at all.
   */
  readonly pressed = input<boolean | null, boolean | string | null | undefined>(null, {
    transform: (v) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });
  /** `sm`: a counter beside a verdict, where the dashboard size fits half as many. */
  readonly size = input<'md' | 'sm'>('md');
  /**
   * What a plain click on an `href` tile does: `browser` follows the link;
   * `app` prevents it and emits `activated`, so the router navigates. A
   * middle or modified click still opens the link as the browser would.
   */
  readonly navigate = input<'browser' | 'app'>('browser');
  /** An `interactive` tile was activated, or an `href` one with `navigate="app"`. */
  readonly activated = output<void>();

  /** The change; its sign gives the arrow and the colour. `null` hides it. */
  readonly delta = input<number | null>(null);
  /** After the change's number. */
  readonly deltaSuffix = input('%');
  /** The change in words for a screen reader: the signed change and the suffix. */
  readonly deltaAriaLabel = input<(delta: number, suffix: string) => string>((delta, suffix) =>
    delta > 0
      ? `increased by ${Math.abs(delta)}${suffix}`
      : delta < 0
        ? `decreased by ${Math.abs(delta)}${suffix}`
        : 'unchanged',
  );
  /** Up is bad: errors, latency. */
  readonly invertDelta = input(false, { transform: booleanAttribute });
  /** The metric is loading: the loading line, a quiet dash and `aria-busy`. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The trend under the value; empty hides it. */
  readonly data = input<readonly (number | null)[]>([]);
  /** The value is older than it should be: grey, with the time of the last look. Naif's. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the value was last observed; shown while stale. Naif's. */
  readonly asOf = input<Date | string | null | undefined>(undefined);

  protected readonly shownDescription = computed(() => this.description() ?? this.caption());
  protected readonly shownDescriptionStatus = computed(() => {
    const status = this.descriptionStatus();
    return status === undefined ? this.captionStatus() : status;
  });
  protected readonly iconSize = computed(() => (this.size() === 'sm' ? 14 : 16));

  private number(value: number): Intl.NumberFormatPart[] {
    return new Intl.NumberFormat(this.locale, this.format()).formatToParts(value);
  }

  /** The value in its parts: the number's, and the unit's in their own spans. */
  protected readonly parts = computed(() => {
    const value = this.value();
    const parts: { text: string; unit: boolean }[] = [];
    const push = (text: string, unit: boolean) => {
      const last = parts[parts.length - 1];
      if (last && last.unit === unit) last.text += text;
      else parts.push({ text, unit });
    };
    if (this.loading()) return [{ text: '—', unit: false }];
    if (typeof value === 'number' && Number.isFinite(value)) {
      for (const part of this.number(value))
        push(part.value, part.type === 'unit' || part.type === 'percentSign');
    } else if (typeof value === 'string' && value) {
      push(value, false);
    } else {
      // No reading is a quiet dash, and no unit is left alone (§6).
      return [{ text: '—', unit: false }];
    }
    const unit = this.unit();
    if (unit) {
      if (unit !== '%') push(' ', false);
      push(unit, true);
    }
    return parts;
  });

  /** The link's or the button's name: the measure and its value. */
  protected readonly hitLabel = computed(() =>
    [
      this.label(),
      this.parts()
        .map((p) => p.text)
        .join(''),
    ]
      .filter(Boolean)
      .join(': '),
  );

  /** "as of", while stale. */
  protected readonly time = computed(() =>
    this.stale() ? naifMoment(this.asOf(), this.locale) : null,
  );

  /** A plain primary click on an `href` tile with `navigate="app"` goes to `activated`. */
  protected onHrefClick(event: MouseEvent): void {
    if (this.navigate() !== 'app') return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    this.activated.emit();
  }

  protected readonly hasDelta = computed(() => this.delta() !== null);
  protected readonly deltaFigure = computed(() => {
    const amount = Math.abs(this.delta() ?? 0);
    return this.number(amount)
      .map((p) => p.value)
      .join('')
      .concat(this.deltaSuffix());
  });
  protected readonly deltaIcon = computed(() => {
    const d = this.delta() ?? 0;
    return d === 0 ? 'minus' : d > 0 ? 'arrow-u' : 'arrow-d';
  });
  protected readonly deltaText = computed(() =>
    this.deltaAriaLabel()(this.delta() ?? 0, this.deltaSuffix()),
  );
  protected readonly deltaTone = computed<'up' | 'down' | 'flat'>(() => {
    const d = this.delta() ?? 0;
    if (d === 0) return 'flat';
    const good = this.invertDelta() ? d < 0 : d > 0;
    return good ? 'up' : 'down';
  });

  /** The trend in ink while all is well; coloured as the value when not. */
  protected readonly sparkStatus = computed<NaifChartStatus | null>(() => {
    const s = this.status();
    return s === 'neutral' ? null : s;
  });
}
