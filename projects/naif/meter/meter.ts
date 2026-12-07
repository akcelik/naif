import { NAIF_STALE } from '@akcelik/naif/core';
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

import { NAIF_TEXT } from '@akcelik/naif/text';

/** The surface a meter sits on; it chooses the tone of the track. */
export type NaifMeterSurface = 'sheet' | 'ground';

/**
 * How far a value stands from its threshold (spec §9). The notch is the
 * threshold; colour comes only once it is passed.
 *
 *   <naif-meter label="CPU" [value]="42" [threshold]="70" />
 *   <naif-meter label="HV-DC2-N01" [value]="34" quiet />          in a datagrid
 *   <naif-meter label="Memory" [value]="61" surface="ground" />  on the page itself
 *
 * A 2px track and a 2px fill — the measure itself, not a frame (decision
 * K-8). The fill is never thinner than 2px while the value is above zero, so
 * 0.4% still shows. Thresholds are policy data: they come from the API, never
 * from a constant in the page.
 *
 * The value is a percentage, written with `Intl.NumberFormat` to at most one
 * decimal (74%, 2.4%; K-21); the `%` is its own quieter span. The track draws
 * 0–100; a value past 100 (an overcommitted host) fills it and is said as it
 * is. A value never read — `null`, or NaN — is no value: no fill, "—", and
 * "Not read" to a screen reader, never a zero (UIStruct FR-84). Its track is
 * the unknown ring's 1px dashed line, so with no words beside it the bar
 * still never looks like an empty one (0%). A stale value is grey and is
 * never said as an alarm.
 */
@Component({
  selector: 'naif-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (label() || showValue()) {
      <div class="naif-meter__head">
        <span class="naif-meter__label">{{ label() }}</span>
        @if (showValue()) {
          <span class="naif-meter__value" dir="ltr"
            >{{ formatted() }}<span class="naif-meter__unit">{{ unread() ? '' : '%' }}</span></span
          >
        }
      </div>
    }
    <div class="naif-meter__track">
      <div
        class="naif-meter__fill"
        [class.naif-meter__fill--some]="percent() > 0"
        [style.width.%]="percent()"
      ></div>
      @if (notch() !== null) {
        <div class="naif-meter__notch" [style.inset-inline-start.%]="notch()"></div>
      }
    </div>`,
  host: {
    class: 'naif-meter',
    // A meter has a value; one never read is a picture that says so.
    '[attr.role]': "unread() ? 'img' : 'meter'",
    '[attr.aria-valuemin]': "unread() ? null : '0'",
    '[attr.aria-valuemax]': "unread() ? null : '100'",
    '[attr.aria-valuenow]': 'unread() ? null : percent()',
    '[attr.aria-valuetext]': 'unread() ? null : valueText()',
    '[attr.aria-label]': 'spoken()',
    '[class.naif-meter--over]': 'over()',
    '[class.naif-meter--quiet]': 'quiet()',
    '[class.naif-meter--progress]': 'progress()',
    '[class.naif-meter--stale]': 'old()',
    '[class.naif-meter--unread]': 'unread()',
    '[class.naif-meter--ground]': "surface() === 'ground'",
  },
  styles: [
    `
      .naif-meter {
        display: block;
        min-width: 0;
      }
      /* The name on the left, the value on the right, 7px above the track. */
      .naif-meter__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 7px;
        font: var(--nf-type-meta);
      }
      .naif-meter__label {
        min-width: 0;
        overflow: hidden;
        color: var(--nf-text-tertiary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-meter__value {
        flex: none;
        color: var(--nf-text-primary);
        font-weight: 600;
      }
      .naif-meter__unit {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }

      /* The track: a 2px mark, the divider's tone on a sheet, the rule's on
         the ground. */
      .naif-meter__track {
        position: relative;
        height: var(--nf-meter);
        background: var(--nf-line-divider);
      }
      .naif-meter--ground .naif-meter__track {
        background: var(--nf-line-rule);
      }
      /* Never read: the unknown ring's dashed line in place of the track —
         unread data never looks empty, let alone healthy. */
      .naif-meter.naif-meter--unread .naif-meter__track {
        box-sizing: border-box;
        border-top: 1px dashed var(--nf-text-tertiary);
        background: none;
      }
      .naif-meter__fill {
        max-width: 100%;
        height: 100%;
        background: var(--nf-text-primary);
      }
      .naif-meter__fill--some {
        min-width: var(--nf-meter);
      }
      .naif-meter--quiet .naif-meter__fill {
        background: var(--nf-text-secondary);
      }
      .naif-meter--progress .naif-meter__fill {
        background: var(--nf-accent);
      }
      /* Past the threshold the fill and the value take the watch colour. */
      .naif-meter--over .naif-meter__fill {
        background: var(--nf-status-watch);
      }
      .naif-meter--over .naif-meter__value {
        color: var(--nf-status-watch);
      }
      .naif-meter.naif-meter--stale .naif-meter__fill {
        background: var(--nf-text-tertiary);
      }
      .naif-meter.naif-meter--stale .naif-meter__value {
        color: var(--nf-text-tertiary);
      }
      /* The threshold: a 1 × 10px notch across the track. */
      .naif-meter__notch {
        position: absolute;
        top: -4px;
        width: var(--nf-line);
        height: 10px;
        background: var(--nf-text-tertiary);
      }

      /* Forced colours: the track, the fill and the notch keep their shape,
         in the system's colours. */
      @media (forced-colors: active) {
        .naif-meter__track,
        .naif-meter__fill,
        .naif-meter__notch {
          forced-color-adjust: none;
        }
        .naif-meter__track {
          background: GrayText;
        }
        .naif-meter.naif-meter--unread .naif-meter__track {
          border-color: GrayText;
          background: none;
        }
        .naif-meter__fill,
        .naif-meter--quiet .naif-meter__fill,
        .naif-meter--progress .naif-meter__fill,
        .naif-meter--over .naif-meter__fill {
          background: CanvasText;
        }
        .naif-meter__notch {
          background: CanvasText;
        }
        .naif-meter.naif-meter--stale .naif-meter__value {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifMeter {
  private readonly locale = inject(LOCALE_ID);

  /** The value, a percentage; `null` when it was never read. */
  readonly value = input<number | null | undefined>(0);
  /** The threshold, 0–100: where the notch stands and the colour begins. */
  readonly threshold = input<number | null | undefined>(undefined);
  /** The measure's name, shown on the left and read as the meter's name. */
  readonly label = input('');
  /** Shows the value on the right of the label row. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** The surface the meter sits on: `sheet` (default) or `ground`. */
  readonly surface = input<NaifMeterSurface>('sheet');
  /** A quieter fill (`text-secondary`), for a datagrid's many rows. */
  readonly quiet = input(false, { transform: booleanAttribute });
  /**
   * Work under way, not a measure: the fill is the accent (spec §12 ledger,
   * "a 56px accent meter"), the colour of interaction, not of a state. It
   * stays a meter to assistive technology; work shown on its own is a
   * `naif-progress`.
   */
  readonly progress = input(false, { transform: booleanAttribute });
  /**
   * The last value from a source that stopped reporting (§19): the fill and
   * the value in the tertiary ink, past the threshold too — stale data never
   * looks live, healthy or alarming.
   */
  readonly stale = input(false, { transform: booleanAttribute });
  /** Stale: given, or inherited from around it — a stale card's context (R-41). */
  private readonly around = inject(NAIF_STALE, { optional: true });
  protected readonly old = computed(() => this.stale() || !!this.around?.());

  private readonly number = computed(
    () => new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }),
  );

  /** No reading: drawn as no value, never as zero. */
  protected readonly unread = computed(() => !Number.isFinite(this.value()));
  /** The value as read; 0 when there is none. */
  private readonly read = computed(() => (this.unread() ? 0 : (this.value() as number)));
  /** How far the fill goes: the track is 0–100. */
  protected readonly percent = computed(() => clamp(this.read()));
  private readonly limit = computed(() => {
    const threshold = this.threshold();
    return typeof threshold === 'number' && Number.isFinite(threshold) ? threshold : null;
  });
  protected readonly notch = computed(() => {
    const limit = this.limit();
    return limit === null ? null : clamp(limit);
  });
  /** Past the threshold — as read, not as drawn; never when stale or not read. */
  protected readonly over = computed(() => {
    const limit = this.limit();
    return !this.old() && !this.unread() && limit !== null && this.read() > limit;
  });
  protected readonly formatted = computed(() =>
    this.unread() ? '—' : this.number().format(this.read()),
  );
  private readonly words = inject(NAIF_TEXT);
  /** Its name; never read, the name and "Not read" (a picture has no value to say). */
  protected readonly spoken = computed(() => {
    const label = this.label();
    if (!this.unread()) return label || null;
    return label ? `${label}, ${this.words.notRead}` : this.words.notRead;
  });

  protected readonly valueText = computed(() => {
    if (this.unread()) return this.words.notRead;
    const text = `${this.formatted()}%`;
    if (this.old()) return this.words.staleValue(text);
    const limit = this.limit();
    if (limit === null) return text;
    return this.words.threshold(text, `${this.number().format(limit)}%`, this.over());
  });
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
}
