import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NAIF_STALE } from '@akcelik/naif/status';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A gauge's colour said outright: the chart's status words (UIStruct's
 * `StrctChartStatus`, Naif's `NaifChartStatus`, spelled here because the
 * meter cannot import the chart). `warning` is amber, `critical` red,
 * `success` the ok green, `accent` the accent.
 */
export type NaifGaugeStatus = 'accent' | 'success' | 'warning' | 'critical';

/**
 * Where a gauge's colour begins: at `warning` it turns amber, at `critical`
 * red (UIStruct `StrctThresholds`).
 * Policy data from the API, never constants of the page (spec §9).
 */
export interface NaifGaugeThresholds {
  warning?: number | null;
  critical?: number | null;
}

/** Of a full turn, the share the arc takes: 270°, from lower left to lower right. */
const SWEEP = 0.75;
/** Half the length of a threshold's notch, across the arc. */
const NOTCH = 5;

/**
 * A meter on a 270° arc, for a value 0–100 — CPU, memory, a datastore's
 * fill (UIStruct `strct-gauge`, decision K-56). It speaks the meter's
 * language bent round: a 2 px track, a 2 px fill up to the value, a 1 px
 * notch across the arc at each threshold, colour only past one.
 *
 *   <naif-gauge label="CPU" [value]="72" [thresholds]="{ warning: 70, critical: 90 }" />
 *   <naif-gauge label="Memory" [value]="null" />   never read: no fill, "—"
 *
 * The fill is ink (`text-primary`); past `warning` it and the value turn
 * amber, past `critical` red — or `status` says so outright. A value equal
 * to a threshold has not passed it. Stale (given,
 * or from a stale card around it) is grey and never an alarm. The number
 * stands in the middle, its `%` a quieter span, the label under it.
 *
 * A `meter` to assistive technology, its value said with the threshold
 * passed or not, as `naif-meter` says it.
 */
@Component({
  selector: 'naif-gauge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<svg
      class="naif-gauge__svg"
      aria-hidden="true"
      [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      [style.width.px]="size()"
      [style.height.px]="size()"
    >
      <g [attr.transform]="'rotate(135 ' + half() + ' ' + half() + ')'">
        <circle
          class="naif-gauge__track"
          [attr.cx]="half()"
          [attr.cy]="half()"
          [attr.r]="radius()"
          [attr.stroke-dasharray]="trackDash()"
        />
        @if (part() > 0) {
          <circle
            class="naif-gauge__fill"
            [attr.cx]="half()"
            [attr.cy]="half()"
            [attr.r]="radius()"
            [attr.stroke-dasharray]="fillDash()"
          />
        }
      </g>
      @for (n of notches(); track $index) {
        <line
          class="naif-gauge__notch"
          [attr.x1]="n.x1"
          [attr.y1]="n.y1"
          [attr.x2]="n.x2"
          [attr.y2]="n.y2"
        />
      }
    </svg>
    <span class="naif-gauge__center">
      <span class="naif-gauge__value" dir="ltr"
        >{{ formatted() }}<span class="naif-gauge__unit">{{ unread() ? '' : '%' }}</span></span
      >
      @if (label()) {
        <span class="naif-gauge__label">{{ label() }}</span>
      }
    </span>`,
  host: {
    class: 'naif-gauge',
    // A meter has a value; one never read is a picture that says so.
    '[attr.role]': "unread() ? 'img' : 'meter'",
    '[attr.aria-valuemin]': "unread() ? null : '0'",
    '[attr.aria-valuemax]': "unread() ? null : '100'",
    '[attr.aria-valuenow]': 'unread() ? null : clamped()',
    '[attr.aria-valuetext]': 'unread() ? null : valueText()',
    '[attr.aria-label]': 'spoken()',
    '[class.naif-gauge--accent]': "level() === 'accent'",
    '[class.naif-gauge--success]': "level() === 'success'",
    '[class.naif-gauge--warning]': "level() === 'warning'",
    '[class.naif-gauge--critical]': "level() === 'critical'",
    '[class.naif-gauge--stale]': 'old()',
    '[class.naif-gauge--ground]': "surface() === 'ground'",
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  styles: [
    `
      .naif-gauge {
        position: relative;
        display: inline-block;
        vertical-align: top;
      }
      .naif-gauge__svg {
        display: block;
        overflow: visible;
      }
      .naif-gauge__track,
      .naif-gauge__fill {
        fill: none;
        stroke-width: var(--nf-meter);
      }
      /* The meter's track: the divider's tone on a sheet, the rule's on the ground. */
      .naif-gauge__track {
        stroke: var(--nf-line-divider);
      }
      .naif-gauge--ground .naif-gauge__track {
        stroke: var(--nf-line-rule);
      }
      .naif-gauge__fill {
        stroke: var(--nf-text-primary);
      }
      .naif-gauge__notch {
        stroke: var(--nf-text-tertiary);
        stroke-width: var(--nf-line);
      }
      .naif-gauge--accent .naif-gauge__fill {
        stroke: var(--nf-accent);
      }
      .naif-gauge--success .naif-gauge__fill {
        stroke: var(--nf-status-ok);
      }
      .naif-gauge--warning .naif-gauge__fill {
        stroke: var(--nf-status-watch);
      }
      .naif-gauge--critical .naif-gauge__fill {
        stroke: var(--nf-status-critical);
      }
      .naif-gauge.naif-gauge--stale .naif-gauge__fill {
        stroke: var(--nf-text-tertiary);
      }
      .naif-gauge__center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        pointer-events: none;
      }
      .naif-gauge__value {
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
        line-height: 1;
        color: var(--nf-text-primary);
      }
      .naif-gauge__unit {
        margin-inline-start: 1px;
        font: var(--nf-type-meta);
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .naif-gauge--accent .naif-gauge__value {
        color: var(--nf-accent);
      }
      .naif-gauge--success .naif-gauge__value {
        color: var(--nf-status-ok);
      }
      .naif-gauge--warning .naif-gauge__value {
        color: var(--nf-status-watch);
      }
      .naif-gauge--critical .naif-gauge__value {
        color: var(--nf-status-critical);
      }
      .naif-gauge.naif-gauge--stale .naif-gauge__value {
        color: var(--nf-text-tertiary);
      }
      .naif-gauge__label {
        max-width: 80%;
        overflow: hidden;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .naif-gauge__svg {
          forced-color-adjust: none;
        }
        .naif-gauge__track {
          stroke: GrayText;
        }
        .naif-gauge__fill,
        .naif-gauge__notch {
          stroke: CanvasText;
        }
        .naif-gauge--warning .naif-gauge__fill,
        .naif-gauge--critical .naif-gauge__fill {
          stroke: Highlight;
        }
      }
    `,
  ],
})
export class NaifGauge {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** The value, a percentage; `null` when it was never read. */
  readonly value = input<number | null | undefined>(0);
  /** Its colour outright, whatever the thresholds say. */
  readonly status = input<NaifGaugeStatus | null>(null);
  /** Where the colour begins: amber at `warning`, red at `critical`; a notch at each. */
  readonly thresholds = input<NaifGaugeThresholds | null>(null);
  /** The measure's name, under the number and read as the gauge's name. */
  readonly label = input('');
  /** The name a screen reader hears, when it is not the label. */
  readonly ariaLabel = input('');
  /** The gauge's width and height, in px. */
  readonly size = input(120);
  /** The surface it sits on: `sheet` (default) or `ground`; it chooses the track's tone. */
  readonly surface = input<'sheet' | 'ground'>('sheet');
  /** The last value from a source that stopped reporting: grey, never an alarm. */
  readonly stale = input(false, { transform: booleanAttribute });
  private readonly around = inject(NAIF_STALE, { optional: true });
  protected readonly old = computed(() => this.stale() || !!this.around?.());

  private readonly number = computed(
    () => new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }),
  );
  protected readonly unread = computed(() => !Number.isFinite(this.value()));
  private readonly read = computed(() => (this.unread() ? 0 : (this.value() as number)));
  protected readonly clamped = computed(() => clamp(this.read()));
  protected readonly part = computed(() => this.clamped() / 100);

  protected readonly half = computed(() => this.size() / 2);
  protected readonly radius = computed(() => Math.max(1, this.size() / 2 - NOTCH - 2));
  private readonly circumference = computed(() => 2 * Math.PI * this.radius());
  protected readonly trackDash = computed(() => {
    const c = this.circumference();
    return `${round(SWEEP * c)} ${round(c)}`;
  });
  /** Never thinner than 2 px while the value is above zero (§9). */
  protected readonly fillDash = computed(() => {
    const c = this.circumference();
    return `${round(Math.max(2, this.part() * SWEEP * c))} ${round(c)}`;
  });

  private readonly limits = computed(() => {
    const t = this.thresholds();
    const at = (v: number | null | undefined) =>
      typeof v === 'number' && Number.isFinite(v) ? v : null;
    return { warning: at(t?.warning), critical: at(t?.critical) };
  });
  /** One notch across the arc at each threshold. */
  protected readonly notches = computed(() => {
    const { warning, critical } = this.limits();
    const h = this.half();
    const r = this.radius();
    return [warning, critical]
      .filter((v): v is number => v !== null)
      .map((v) => {
        const angle = ((135 + (clamp(v) / 100) * 270) * Math.PI) / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return {
          x1: round(h + (r - NOTCH) * cos),
          y1: round(h + (r - NOTCH) * sin),
          x2: round(h + (r + NOTCH) * cos),
          y2: round(h + (r + NOTCH) * sin),
        };
      });
  });
  /** The highest threshold the value is past (as read; equal is not past, K-20). */
  private readonly passed = computed<NaifGaugeStatus | null>(() => {
    const { warning, critical } = this.limits();
    const v = this.read();
    if (critical !== null && v > critical) return 'critical';
    if (warning !== null && v > warning) return 'warning';
    return null;
  });
  /** The colour: said outright, or the threshold passed; never stale or unread. */
  protected readonly level = computed<NaifGaugeStatus | null>(() => {
    if (this.old() || this.unread()) return null;
    return this.status() ?? this.passed();
  });

  protected readonly formatted = computed(() =>
    this.unread() ? '—' : this.number().format(this.read()),
  );
  /** Its name; never read, the name and "Not read". */
  protected readonly spoken = computed(() => {
    const name = this.ariaLabel() || this.label() || this.words.gauge;
    return this.unread() ? `${name}, ${this.words.notRead}` : name;
  });

  protected readonly valueText = computed(() => {
    if (this.unread()) return this.words.notRead;
    const text = `${this.formatted()}%`;
    if (this.old()) return this.words.staleValue(text);
    const { warning, critical } = this.limits();
    const passed = this.passed();
    const at = passed === 'critical' ? critical : (warning ?? critical);
    if (at === null) return text;
    return this.words.threshold(text, `${this.number().format(at)}%`, passed !== null);
  });
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
