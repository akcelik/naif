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
import { NaifButton } from '@akcelik/naif/button';
import { ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES, type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A number on a field's plate with − and + (UIStruct `strct-number`,
 * decision K-50). The value is `number | null` (null: empty). Typing is
 * free ("-" and "1." are kept while typed); the value is held to `min` and
 * `max` when the field is left, and at once by the buttons and the keys.
 *
 *   <naif-field label="Virtual processors">
 *     <naif-number [min]="1" [max]="64" [step]="2" [(ngModel)]="vcpus" />
 *   </naif-field>
 *   <naif-field label="Memory" unit="GB"><naif-number [min]="1" [(ngModel)]="gb" /></naif-field>
 *
 * Outside a field it is a plate of its own (name it with `ariaLabel`);
 * `size` is the controls' three.
 *
 * The input is a `spinbutton`: ↑ ↓ step, Page Up and Page Down ten steps,
 * Home and End go to `min` and `max`. The number and its unit stand
 * together, − and + after them; the buttons are for the pointer and stay
 * out of the tab order, as the keys do the same.
 */
@Component({
  selector: 'naif-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifNumber) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifNumber), multi: true },
  ],
  template: `<input
      #input
      type="text"
      inputmode="decimal"
      role="spinbutton"
      autocomplete="off"
      class="naif-input naif-number__input"
      [attr.id]="id() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [placeholder]="placeholder()"
      [value]="typed()"
      [disabled]="isDisabled()"
      (input)="onInput($event)"
      (keydown)="onKeydown($event)"
      (blur)="onBlur()"
    />
    <span class="naif-number__steps">
      <button
        naif-button
        variant="flat"
        iconOnly
        icon="minus"
        tabindex="-1"
        [size]="buttonSize()"
        [attr.aria-label]="decrementLabel() || words.decrement"
        [disabled]="isDisabled() || atMin()"
        (click)="stepBy(-1)"
      ></button>
      <button
        naif-button
        variant="flat"
        iconOnly
        icon="plus"
        tabindex="-1"
        [size]="buttonSize()"
        [attr.aria-label]="incrementLabel() || words.increment"
        [disabled]="isDisabled() || atMax()"
        (click)="stepBy(1)"
      ></button>
    </span>`,
  host: {
    class: 'naif-number',
    '[class.naif-alone]': '!field',
    '[class.naif-alone--off]': '!field && isDisabled()',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
  },
  styles: [
    NAIF_PLATE_STYLES,
    `
      /* A number and its unit read left to right in every language (§9):
         the plate's row is laid left to right round a number. */
      .naif-field__plate:has(> .naif-number),
      .naif-number.naif-alone {
        direction: ltr;
      }
      /* The host gives way, so the number, the field's unit and the steps
         are one row on the plate; the steps come last, after the unit. */
      .naif-number {
        display: contents;
      }
      .naif-number.naif-alone {
        display: flex;
      }
      .naif-number__input {
        text-align: end;
      }
      .naif-number__steps {
        display: flex;
        flex: none;
        order: 1;
        margin-inline-end: -6px;
      }
    `,
  ],
})
export class NaifNumber extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  protected readonly words = inject(NAIF_TEXT);

  /** @internal */
  readonly kind = 'input' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /**
   * The plate's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /** The least value; null: none. */
  readonly min = input<number | null>(null);
  /** The greatest value; null: none. */
  readonly max = input<number | null>(null);
  /** One step of the buttons and the arrow keys; Page Up and Page Down take ten. */
  readonly step = input(1);
  /** Placeholder text when empty. */
  readonly placeholder = input('');
  /** The name, for a number outside a `naif-field` (in a grid cell). */
  readonly ariaLabel = input('');
  /** The + button's name. Empty: the words' ("Increment"). */
  readonly incrementLabel = input('');
  /** The − button's name. Empty: the words' ("Decrement"). */
  readonly decrementLabel = input('');
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The value; null when empty. */
  readonly value = signal<number | null>(null);
  /** What the field holds while typed, perhaps not yet a number. */
  protected readonly typed = signal('');
  private readonly formsDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  protected readonly buttonSize = computed(() =>
    (this.field ? this.field.shownSize() : this.aloneSize()) === 'lg' ? 'md' : 'sm',
  );
  protected readonly atMin = computed(() => {
    const value = this.value();
    const min = this.min();
    return value !== null && min !== null && value <= min;
  });
  protected readonly atMax = computed(() => {
    const value = this.value();
    const max = this.max();
    return value !== null && max !== null && value >= max;
  });

  /**
   * The input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.typed.set(raw);
    const trimmed = raw.trim();
    if (trimmed === '') {
      this.value.set(null);
      this.onChange(null);
      return;
    }
    const parsed = Number(trimmed);
    // "-", "1." and "2e" are on their way to a number: keep the text, hold the value.
    if (Number.isFinite(parsed)) {
      this.value.set(parsed);
      this.onChange(parsed);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const go = (fn: () => void): void => {
      event.preventDefault();
      fn();
    };
    switch (event.key) {
      case 'ArrowUp':
        return go(() => this.stepBy(1));
      case 'ArrowDown':
        return go(() => this.stepBy(-1));
      case 'PageUp':
        return go(() => this.stepBy(1, 10));
      case 'PageDown':
        return go(() => this.stepBy(-1, 10));
      case 'Home': {
        const min = this.min();
        if (min !== null) go(() => this.commit(min));
        return;
      }
      case 'End': {
        const max = this.max();
        if (max !== null) go(() => this.commit(max));
        return;
      }
    }
  }

  /** Leaving the field: what was typed becomes a number in bounds, or what was there before. */
  protected onBlur(): void {
    const trimmed = this.typed().trim();
    if (trimmed === '') {
      if (this.value() !== null) {
        this.value.set(null);
        this.onChange(null);
      }
      this.show('');
    } else {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) {
        const held = this.clamp(parsed);
        this.value.set(held);
        if (held !== parsed) this.onChange(held);
        this.show(String(held));
      } else {
        this.show(this.value() === null ? '' : String(this.value()));
      }
    }
    this.onTouched();
  }

  /** A step of the buttons or the keys; an empty field lands on `min`, or 0. */
  protected stepBy(direction: 1 | -1, times = 1): void {
    if (this.isDisabled()) return;
    const value = this.value();
    this.commit(value === null ? (this.min() ?? 0) : value + direction * times * this.step());
  }

  private commit(n: number): void {
    const held = this.clamp(this.trim(n));
    this.value.set(held);
    this.show(String(held));
    this.onChange(held);
    this.onTouched();
  }

  /** Writes the text on the input too: the binding skips a text it last wrote. */
  private show(text: string): void {
    this.typed.set(text);
    this.input().nativeElement.value = text;
  }

  private clamp(n: number): number {
    const min = this.min();
    const max = this.max();
    if (min !== null && n < min) return min;
    if (max !== null && n > max) return max;
    return n;
  }

  /** The dust of decimal steps (0.1 + 0.2), not a snap to the step's grid. */
  private trim(n: number): number {
    const step = this.step();
    if (!Number.isFinite(step) || step <= 0) return n;
    const decimals = (String(step).split('.')[1] ?? '').length;
    return Number(n.toFixed(Math.min(decimals + 2, 12)));
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: number | null): void {
    if (this.lifetime.destroyed) return;
    const parsed = value === null || value === undefined ? null : Number(value);
    const held = parsed !== null && Number.isFinite(parsed) ? this.clamp(parsed) : null;
    this.value.set(held);
    this.typed.set(held === null ? '' : String(held));
  }
  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
