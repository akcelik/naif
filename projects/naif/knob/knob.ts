import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';

/**
 * The dial's colour words (UIStruct `StrctKnobStatus`): `accent` is the
 * interaction's own blue; a status word draws the arc in its status ink.
 */
export type NaifKnobStatus = 'accent' | 'success' | 'warning' | 'critical';

/** Of a full turn, the share the dial's arc takes: 270°, from lower left to lower right. */
const SWEEP = 0.75;
/** A drag this many pixels up or down crosses the whole range. */
const DRAG_SPAN = 150;
/** Half the length of the tick that marks the value, across the arc. */
const TICK = 5;

/**
 * A rotary dial (UIStruct `strct-knob`, decision K-56). The value is a
 * number between `min` and `max`, held to `step`.
 *
 *   <naif-field label="Fan speed">
 *     <naif-knob [min]="0" [max]="100" [step]="5" [formControl]="fan" />
 *   </naif-field>
 *   <naif-knob label="CPU weight" [max]="10000" [step]="100" [formControl]="weight" />
 *
 * A drag up or down turns it (150 px cross the range), as does the wheel
 * over it; ↑ → step up, ↓ ← step down, Page Up and Page Down ten steps,
 * Home and End go to `min` and `max`. Clockwise is more in every language.
 *
 * Drawn as the range is: no plate, a 2 px arc of 270° in the track's tone,
 * the accent's 2 px arc up to the value and a 2 px tick across it where the
 * value stands; the number in the middle, `label` under the dial. `status`
 * draws the arc and the tick in a status ink (`success` the ok tone,
 * `warning` the watch tone, `critical` the critical tone) where the value
 * means one; UIStruct's `thickness` is taken and not drawn: the arc is the
 * meter's 2 px line (K-61 rule 5). Behind the drawing
 * is the native range input, so the field's label names it and a screen
 * reader hears a slider; the dial only draws it.
 */
@Component({
  selector: 'naif-knob',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifKnob) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifKnob), multi: true },
  ],
  template: `<div
      class="naif-knob__dial"
      [style.width.px]="size()"
      [style.height.px]="size()"
      (pointerdown)="onPointerDown($event)"
      (wheel)="onWheel($event)"
    >
      <svg
        class="naif-knob__svg"
        aria-hidden="true"
        [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      >
        <g [attr.transform]="'rotate(135 ' + half() + ' ' + half() + ')'">
          <circle
            class="naif-knob__track"
            [attr.cx]="half()"
            [attr.cy]="half()"
            [attr.r]="radius()"
            [attr.stroke-dasharray]="trackDash()"
          />
          <circle
            class="naif-knob__value"
            [attr.cx]="half()"
            [attr.cy]="half()"
            [attr.r]="radius()"
            [attr.stroke-dasharray]="valueDash()"
          />
        </g>
        <line
          class="naif-knob__tick"
          [attr.x1]="tick().x1"
          [attr.y1]="tick().y1"
          [attr.x2]="tick().x2"
          [attr.y2]="tick().y2"
        />
      </svg>
      <input
        #input
        type="range"
        class="naif-knob__input"
        dir="ltr"
        [attr.id]="id() || null"
        [attr.aria-label]="field ? null : label() || null"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="field?.error() ? 'true' : null"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="value()"
        [disabled]="isDisabled()"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      />
      <span class="naif-knob__center" aria-hidden="true">
        <span class="naif-knob__num" dir="ltr">{{ shown() }}</span>
      </span>
    </div>
    @if (label()) {
      <span class="naif-knob__label" aria-hidden="true">{{ label() }}</span>
    }`,
  host: {
    class: 'naif-knob',
    '[class.naif-knob--off]': 'isDisabled()',
    '[attr.data-naif-status]': "status() === 'accent' ? null : status()",
  },
  styles: [
    `
      .naif-knob {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        vertical-align: top;
      }
      .naif-knob__dial {
        position: relative;
        flex: none;
        cursor: ns-resize;
        touch-action: none;
      }
      .naif-knob__svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .naif-knob__track,
      .naif-knob__value {
        fill: none;
        stroke-width: var(--nf-meter);
      }
      /* The track is the range's: a 2 px line in the control's tone. */
      .naif-knob__track {
        stroke: var(--nf-line-control);
      }
      /* The part up to the value and the tick: the accent, as the range's. */
      .naif-knob__value,
      .naif-knob__tick {
        stroke: var(--nf-accent);
      }
      .naif-knob__tick {
        stroke-width: var(--nf-meter);
      }
      .naif-knob__dial:hover .naif-knob__value,
      .naif-knob__dial:hover .naif-knob__tick,
      .naif-field[data-naif-state~='hover'] .naif-knob__value,
      .naif-field[data-naif-state~='hover'] .naif-knob__tick {
        stroke: var(--nf-accent-hover);
      }
      /* The native input lies over the dial for a screen reader's touch;
         the pointer is the dial's. */
      .naif-knob__input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        pointer-events: none;
      }
      /* The dial stands alone: the keyboard's focus is the halo round it (K-10). */
      .naif-knob__dial:has(.naif-knob__input:focus-visible),
      .naif-field[data-naif-state~='focus'] .naif-knob__dial {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-knob__center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        pointer-events: none;
      }
      .naif-knob__num {
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
        line-height: 1;
        color: var(--nf-text-primary);
      }
      .naif-knob__label {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      /* A status word: the arc and the tick in its ink, hover or not. */
      .naif-knob[data-naif-status='success'] :is(.naif-knob__value, .naif-knob__tick) {
        stroke: var(--nf-status-ok);
      }
      .naif-knob[data-naif-status='warning'] :is(.naif-knob__value, .naif-knob__tick) {
        stroke: var(--nf-status-watch);
      }
      .naif-knob[data-naif-status='critical'] :is(.naif-knob__value, .naif-knob__tick) {
        stroke: var(--nf-status-critical);
      }
      /* The field's error: the arc and the tick take the critical tone,
         over a status word. */
      .naif-field--error .naif-knob :is(.naif-knob__value, .naif-knob__tick) {
        stroke: var(--nf-status-critical);
      }
      .naif-knob--off .naif-knob__dial {
        cursor: default;
      }
      .naif-knob.naif-knob--off :is(.naif-knob__value, .naif-knob__tick),
      .naif-knob--off .naif-knob__dial:hover .naif-knob__value,
      .naif-knob--off .naif-knob__dial:hover .naif-knob__tick {
        stroke: var(--nf-text-disabled);
      }
      .naif-knob--off .naif-knob__num,
      .naif-knob--off .naif-knob__label {
        color: var(--nf-text-disabled);
      }
      @media (forced-colors: active) {
        .naif-knob__svg {
          forced-color-adjust: none;
        }
        .naif-knob__track {
          stroke: CanvasText;
        }
        .naif-knob__value,
        .naif-knob__tick,
        .naif-knob[data-naif-status] :is(.naif-knob__value, .naif-knob__tick) {
          stroke: Highlight;
        }
        .naif-knob.naif-knob--off :is(.naif-knob__value, .naif-knob__tick) {
          stroke: GrayText;
        }
        .naif-knob__dial:has(.naif-knob__input:focus-visible) {
          outline: 2px solid CanvasText;
        }
      }
    `,
  ],
})
export class NaifKnob extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly locale = inject(LOCALE_ID);

  /** @internal */
  readonly kind = 'input' as const;
  /** @internal */
  override readonly ownsPlate = true;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** The least value. */
  readonly min = input(0);
  /** The greatest value. */
  readonly max = input(100);
  /** One step of the keys and the wheel; a drag snaps to it. */
  readonly step = input(1);
  /** The dial's width and height, in px. */
  readonly size = input(96);
  /** UIStruct's ring width in px. Taken, not drawn: the arc is the meter's 2 px line. */
  readonly thickness = input(9);
  /** The arc's colour word: `accent`, the interaction's, or the status the value means. */
  readonly status = input<NaifKnobStatus>('accent');
  /** The dial's name outside a field, written under it ("CPU weight"). */
  readonly label = input('');

  /** @internal Outside a field, its label names it. */
  protected override standsAlone(): boolean {
    return !!this.label();
  }
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The value. */
  readonly value = signal(0);
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());

  protected readonly half = computed(() => this.size() / 2);
  /** The arc keeps the tick's half and the halo inside the dial. */
  protected readonly radius = computed(() => Math.max(1, this.size() / 2 - TICK - 2));
  private readonly circumference = computed(() => 2 * Math.PI * this.radius());
  /** How far the value is along the arc, 0 to 1. */
  private readonly part = computed(() => {
    const span = this.max() - this.min();
    return span <= 0 ? 0 : Math.min(1, Math.max(0, (this.value() - this.min()) / span));
  });
  protected readonly trackDash = computed(() => {
    const c = this.circumference();
    return `${round(SWEEP * c)} ${round(c)}`;
  });
  protected readonly valueDash = computed(() => {
    const c = this.circumference();
    return `${round(this.part() * SWEEP * c)} ${round(c)}`;
  });
  /** The tick across the arc where the value stands. */
  protected readonly tick = computed(() => {
    const angle = ((135 + this.part() * 270) * Math.PI) / 180;
    const h = this.half();
    const r = this.radius();
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x1: round(h + (r - TICK) * cos),
      y1: round(h + (r - TICK) * sin),
      x2: round(h + (r + TICK) * cos),
      y2: round(h + (r + TICK) * sin),
    };
  });
  private readonly decimals = computed(() => {
    const step = this.step();
    return Number.isFinite(step) ? (String(step).split('.')[1] ?? '').length : 0;
  });
  protected readonly shown = computed(() =>
    new Intl.NumberFormat(this.locale, { maximumFractionDigits: this.decimals() }).format(
      this.value(),
    ),
  );

  /**
   * The native range input: the field's label is for it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: number) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  private dragStartY = 0;
  private dragStartValue = 0;
  private readonly onMove = (event: PointerEvent): void => {
    const span = this.max() - this.min();
    this.setValue(this.dragStartValue + ((this.dragStartY - event.clientY) / DRAG_SPAN) * span);
  };
  private readonly onUp = (): void => {
    this.endDrag();
    this.onTouched();
  };

  constructor() {
    super();
    // A drag the component does not outlive lets go of the window.
    inject(DestroyRef).onDestroy(() => this.endDrag());
  }

  private endDrag(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.isDisabled()) return;
    event.preventDefault();
    this.input().nativeElement.focus({ preventScroll: true });
    this.dragStartY = event.clientY;
    this.dragStartValue = this.value();
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
  }

  protected onWheel(event: WheelEvent): void {
    if (this.isDisabled()) return;
    event.preventDefault();
    this.setValue(this.value() + (event.deltaY < 0 ? this.step() : -this.step()));
    this.onTouched();
  }

  protected onInput(event: Event): void {
    this.setValue(Number((event.target as HTMLInputElement).value));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const step = this.step();
    let next: number;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        next = this.value() + step;
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        next = this.value() - step;
        break;
      case 'PageUp':
        next = this.value() + step * 10;
        break;
      case 'PageDown':
        next = this.value() - step * 10;
        break;
      case 'Home':
        next = this.min();
        break;
      case 'End':
        next = this.max();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.setValue(next);
    this.onTouched();
  }

  private setValue(raw: number): void {
    const step = this.step();
    const snapped =
      Number.isFinite(step) && step > 0
        ? this.min() + Math.round((raw - this.min()) / step) * step
        : raw;
    const held = this.clamp(Number(snapped.toFixed(Math.min(this.decimals() + 2, 12))));
    // The native input moved on its own; it is told where the value is.
    this.input().nativeElement.value = String(held);
    if (held !== this.value()) {
      this.value.set(held);
      this.onChange(held);
    }
  }

  private clamp(n: number): number {
    return Math.max(this.min(), Math.min(this.max(), n));
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: number | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(this.clamp(Number(value) || 0));
  }
  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
