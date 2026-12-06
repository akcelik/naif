import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A one-time code, one cell a character (UIStruct `strct-input-otp`,
 * decision K-50). The value is the characters joined. A character moves
 * the caret on, Backspace on an empty cell goes back, ← → move; a code
 * pasted or filled in by the system spreads over the cells.
 *
 *   <naif-field label="Code">
 *     <naif-input-otp [length]="6" [groupSize]="3" autofocus [formControl]="code" />
 *   </naif-field>
 *
 * Each cell is a plate of its own, as a field's: a deeper tone under the
 * pointer, the accent's tint under the caret, the critical tint on the
 * field's error. The cells are a group named by the field's label, each
 * cell "Character 2 of 6". The field's size is the cells' height.
 */
@Component({
  selector: 'naif-input-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifInputOtp) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifInputOtp), multi: true },
  ],
  template: `<div
    class="naif-input-otp__row"
    [class.naif-otp--fill]="fill()"
    role="group"
    dir="ltr"
    [attr.aria-label]="field?.label() || null"
  >
    @for (i of indices(); track i) {
      @if (groupSize() > 0 && i > 0 && i % groupSize() === 0) {
        <span class="naif-input-otp__sep naif-otp__sep" aria-hidden="true">–</span>
      }
      <input
        #cell
        class="naif-input-otp__cell naif-otp__box"
        inputmode="numeric"
        spellcheck="false"
        [attr.autocomplete]="i === 0 ? 'one-time-code' : 'off'"
        [attr.id]="i === 0 ? id() || null : null"
        [attr.aria-label]="words.character(i + 1, length())"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="field?.invalid() ? 'true' : null"
        [attr.aria-required]="field?.required() ? 'true' : null"
        [type]="masked() ? 'password' : 'text'"
        [value]="slots()[i] || ''"
        [disabled]="isDisabled()"
        (input)="onInput(i, $event)"
        (keydown)="onKeydown(i, $event)"
        (paste)="onPaste(i, $event)"
        (focus)="$any($event.target).select()"
        (blur)="onTouched()"
      />
    }
  </div>`,
  host: {
    class: 'naif-input-otp',
    '[class.naif-input-otp--fill]': 'fill()',
    '[attr.data-align]': 'align()',
    '[attr.data-naif-size]': '!field ? size() : null',
  },
  styles: [
    `
      .naif-input-otp {
        display: flex;
        flex: 1;
        min-width: 0;
      }
      .naif-input-otp[data-align='center'] {
        justify-content: center;
      }
      .naif-input-otp[data-align='end'] {
        justify-content: flex-end;
      }
      .naif-input-otp__row {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .naif-input-otp--fill .naif-input-otp__row {
        flex: 1;
        justify-content: space-between;
      }
      /* A cell is a field's plate, upright: as tall as the field, seven
         eighths as wide, so it reads as a cell and not a short text field. */
      .naif-input-otp__cell {
        box-sizing: border-box;
        width: calc(var(--naif-field-h, var(--nf-control-m)) * 0.875);
        height: var(--naif-field-h, var(--nf-control-m));
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
        font: var(--nf-type-value-s);
        font-family: var(--nf-font-mono);
        text-align: center;
        transition: background-color var(--nf-motion-hover);
      }
      /* Alone, the cells take the size's height (K-8: 32 or 40). */
      .naif-input-otp[data-naif-size='lg'] {
        --naif-field-h: var(--nf-control-l);
      }
      .naif-field[data-naif-size='lg'] .naif-input-otp__cell,
      .naif-input-otp[data-naif-size='lg'] .naif-input-otp__cell {
        font: var(--nf-type-value);
        font-family: var(--nf-font-mono);
      }
      /* A state shown on the field (data-naif-state) is drawn on the first cell. */
      .naif-input-otp__cell:hover,
      .naif-field[data-naif-state~='hover'] .naif-input-otp__cell:first-of-type {
        background: var(--nf-fill-plate-hover);
      }
      .naif-field--error .naif-input-otp__cell {
        background: var(--nf-fill-critical-quiet);
      }
      /* A text field's focus is the plate's tone, never a halo (K-8, K-10). */
      .naif-input-otp__cell:focus,
      .naif-field[data-naif-state~='focus'] .naif-input-otp__cell:first-of-type {
        outline: none;
        box-shadow: none;
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-input-otp__cell:disabled {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        opacity: 1;
      }
      .naif-input-otp__sep {
        color: var(--nf-text-tertiary);
      }
      @media (forced-colors: active) {
        .naif-input-otp__cell {
          border: 1px solid CanvasText;
        }
        .naif-input-otp__cell:focus,
        .naif-field[data-naif-state~='focus'] .naif-input-otp__cell:first-of-type {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
        .naif-input-otp__cell:disabled {
          border-color: GrayText;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-input-otp__cell {
          transition: none;
        }
      }
    `,
  ],
})
export class NaifInputOtp extends NaifFieldControl implements ControlValueAccessor {
  private readonly cells = viewChildren<ElementRef<HTMLInputElement>>('cell');
  protected readonly words = inject(NAIF_TEXT);

  /** @internal */
  readonly kind = 'input' as const;
  /** @internal */
  override readonly ownsPlate = true;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** How many characters. */
  readonly length = input(6);
  /** Each character as a dot, as a password. */
  readonly masked = input(false, { transform: booleanAttribute });
  /** The first cell takes the focus when it is drawn: the step that asks for a code. */
  readonly autofocus = input(false, { transform: booleanAttribute });
  /** A dash every so many cells (0: none): `3` draws "123 – 456", as an authenticator shows it. */
  readonly groupSize = input(0);
  /** The cells spread over the field's width. */
  readonly fill = input(false, { transform: booleanAttribute });
  /** Where the cells stand in the field's width. */
  readonly align = input<'start' | 'center' | 'end'>('start');
  /** The cells' height (`md` 32, `lg` 40 px); in a field, the field's `size` wins. */
  readonly size = input<'md' | 'lg'>('md');
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** One character a cell. */
  readonly slots = signal<string[]>([]);
  private readonly formsDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  protected readonly indices = computed(() => Array.from({ length: this.length() }, (_, i) => i));

  /**
   * The first cell: the field's label is for it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return (this.cells()[0]?.nativeElement ?? this.host) as NaifFieldElement;
  }

  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    super();
    afterNextRender(() => {
      if (this.autofocus()) this.focus(0);
    });
  }

  /** The caret to a cell: back to the first after a code is refused. */
  focus(index = 0): void {
    this.cells()[Math.max(0, Math.min(index, this.length() - 1))]?.nativeElement.focus();
  }

  /** A character typed into cell `i`. */
  onInput(i: number, event: Event): void {
    const typed = (event.target as HTMLInputElement).value.replace(/\s/g, '');
    // More than one character: the system filled the code in. Spread it.
    if (typed.length > 1) return this.spread(i, typed);
    this.setSlot(i, typed);
    (event.target as HTMLInputElement).value = typed;
    if (typed) this.focus(i + 1);
    this.emit();
  }

  /** The keys of cell `i`: Backspace, the arrows, Home and End. */
  onKeydown(i: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.slots()[i] && i > 0) {
      event.preventDefault();
      this.setSlot(i - 1, '');
      this.focus(i - 1);
      this.emit();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focus(i - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focus(i + 1);
    }
  }

  protected onPaste(i: number, event: ClipboardEvent): void {
    event.preventDefault();
    const text = (event.clipboardData?.getData('text') ?? '').replace(/\s/g, '');
    if (text) this.spread(i === 0 ? 0 : i, text);
  }

  private spread(from: number, text: string): void {
    const next = this.padded();
    const start = text.length >= this.length() ? 0 : from;
    [...text].slice(0, this.length() - start).forEach((ch, k) => (next[start + k] = ch));
    this.slots.set(next);
    this.cells().forEach((cell, k) => (cell.nativeElement.value = next[k] ?? ''));
    this.focus(Math.min(start + text.length, this.length() - 1));
    this.emit();
  }

  private padded(): string[] {
    return Array.from({ length: this.length() }, (_, k) => this.slots()[k] ?? '');
  }

  private setSlot(i: number, ch: string): void {
    if (i < 0 || i >= this.length()) return;
    const next = this.padded();
    next[i] = ch;
    this.slots.set(next);
  }

  private emit(): void {
    this.onChange(this.slots().join(''));
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    const v = value ?? '';
    this.slots.set(Array.from({ length: this.length() }, (_, i) => v[i] ?? ''));
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
