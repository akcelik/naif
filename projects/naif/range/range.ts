import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
 * A slider on the native range input (UIStruct `strct-range`, decision
 * K-50). The value is a number.
 *
 *   <naif-field label="Rebalance above">
 *     <naif-range [min]="5" [max]="50" [step]="5" showValue [valueFormat]="pct" [(ngModel)]="spread" />
 *   </naif-field>
 *
 * The track is a 2 px line, the part up to the value the accent's, the
 * knob a 10 px square as a switch's. The keys are the platform's: ← → ↑ ↓
 * step, Page Up and Page Down, Home and End. `valueFormat` writes the value
 * shown and the one a screen reader says ("20%", "4 GB"); the model stays
 * the number.
 */
@Component({
  selector: 'naif-range',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifRange) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifRange), multi: true },
  ],
  template: `<span class="naif-range__track">
      <span class="naif-range__fill" aria-hidden="true" [style.--naif-range-fill]="part()"></span>
      <input
        #input
        type="range"
        class="naif-range__input"
        [attr.id]="id() || null"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="field?.invalid() ? 'true' : null"
        [attr.aria-valuetext]="valueFormat() ? valueText() : null"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="value()"
        [disabled]="isDisabled()"
        (input)="onInput($event)"
        (blur)="onTouched()"
      />
    </span>
    @if (showValue()) {
      <span class="naif-range__value" aria-hidden="true">{{ valueText() }}</span>
    }`,
  host: { class: 'naif-range', '[class.naif-range--off]': 'isDisabled()' },
  styles: [
    `
      .naif-range {
        display: flex;
        flex: 1;
        align-items: center;
        gap: 12px;
        min-width: 0;
        height: var(--naif-field-h, var(--nf-control-m));
      }
      .naif-range__track {
        position: relative;
        display: flex;
        flex: 1;
        align-items: center;
        min-width: 0;
        height: 100%;
      }
      /* The part up to the value: from the knob's middle at the least value
         to its middle at the greatest, so it ends under the knob. */
      .naif-range__fill {
        position: absolute;
        inset-inline-start: 0;
        top: 50%;
        width: calc((100% - 10px) * var(--naif-range-fill, 0) + 5px);
        height: var(--nf-meter);
        margin-top: calc(var(--nf-meter) / -2);
        background: var(--nf-accent);
        pointer-events: none;
      }
      .naif-range__input {
        flex: 1;
        min-width: 0;
        height: 100%;
        margin: 0;
        background: transparent;
        appearance: none;
        cursor: pointer;
      }
      /* The focus is on the knob, not round the whole track. */
      .naif-range__input:focus-visible {
        outline: 1px solid transparent;
        box-shadow: none;
      }
      .naif-range__input::-webkit-slider-runnable-track {
        height: var(--nf-meter);
        background: var(--nf-line-control);
      }
      .naif-range__input::-moz-range-track {
        height: var(--nf-meter);
        background: var(--nf-line-control);
      }
      .naif-range__input::-moz-range-progress {
        background: transparent;
      }
      .naif-range__input::-webkit-slider-thumb {
        position: relative;
        width: 10px;
        height: 10px;
        margin-top: -4px;
        border: 0;
        border-radius: 0;
        background: var(--nf-accent);
        appearance: none;
      }
      .naif-range__input::-moz-range-thumb {
        width: 10px;
        height: 10px;
        border: 0;
        border-radius: 0;
        background: var(--nf-accent);
      }
      .naif-range__input:hover::-webkit-slider-thumb,
      .naif-field[data-naif-state~='hover'] .naif-range__input::-webkit-slider-thumb {
        background: var(--nf-accent-hover);
      }
      .naif-range__input:hover::-moz-range-thumb,
      .naif-field[data-naif-state~='hover'] .naif-range__input::-moz-range-thumb {
        background: var(--nf-accent-hover);
      }
      .naif-range__input:focus-visible::-webkit-slider-thumb,
      .naif-field[data-naif-state~='focus'] .naif-range__input::-webkit-slider-thumb {
        box-shadow: var(--nf-focus-halo);
      }
      .naif-range__input:focus-visible::-moz-range-thumb,
      .naif-field[data-naif-state~='focus'] .naif-range__input::-moz-range-thumb {
        box-shadow: var(--nf-focus-halo);
      }
      /* The field's error: the part up to the value and the knob take the critical tone. */
      .naif-field--error .naif-range__fill {
        background: var(--nf-status-critical);
      }
      .naif-field--error .naif-range__input::-webkit-slider-thumb {
        background: var(--nf-status-critical);
      }
      .naif-field--error .naif-range__input::-moz-range-thumb {
        background: var(--nf-status-critical);
      }
      .naif-range__value {
        flex: none;
        min-width: 4ch;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
        text-align: end;
      }
      .naif-range--off .naif-range__fill {
        background: var(--nf-text-disabled);
      }
      .naif-range--off .naif-range__input {
        cursor: default;
      }
      .naif-range--off .naif-range__input::-webkit-slider-thumb {
        background: var(--nf-text-disabled);
      }
      .naif-range--off .naif-range__input::-moz-range-thumb {
        background: var(--nf-text-disabled);
      }
      .naif-range--off .naif-range__value {
        color: var(--nf-text-disabled);
      }
      @media (forced-colors: active) {
        .naif-range__fill,
        .naif-range__input::-webkit-slider-thumb,
        .naif-range__input::-moz-range-thumb {
          forced-color-adjust: none;
          background: Highlight;
        }
        .naif-range__input::-webkit-slider-runnable-track {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-range__input::-moz-range-track {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-range__input:focus-visible::-webkit-slider-thumb {
          outline: 2px solid CanvasText;
        }
        .naif-range__input:focus-visible::-moz-range-thumb {
          outline: 2px solid CanvasText;
        }
      }
    `,
  ],
})
export class NaifRange extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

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
  /** One step. */
  readonly step = input(1);
  /** The value written after the track. */
  readonly showValue = input(false, { transform: booleanAttribute });
  /** How the value reads: "20%", "4 GB". The model stays the number. */
  readonly valueFormat = input<((value: number) => string) | null>(null);
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The value. */
  readonly value = signal(0);
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  protected readonly valueText = computed(() => {
    const format = this.valueFormat();
    return format ? format(this.value()) : String(this.value());
  });
  /** How far the value is along the track, 0 to 1. */
  protected readonly part = computed(() => {
    const span = this.max() - this.min();
    return span <= 0 ? 0 : Math.min(1, Math.max(0, (this.value() - this.min()) / span));
  });

  /**
   * The native input: the field's label is for it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: number) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected onInput(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.value.set(value);
    this.onChange(value);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: number | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(Number(value) || 0);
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
