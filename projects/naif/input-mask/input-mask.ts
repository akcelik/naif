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
import { type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';

/** Masks for the fields an infrastructure console asks for most. */
export const NAIF_MASKS = {
  phoneTr: '(999) 999 99 99',
  nationalIdTr: '99999999999',
  creditCard: '9999 9999 9999 9999',
  /** A MAC address: six hex octets, 00:1B:44:11:3A:B7. */
  mac: 'HH:HH:HH:HH:HH:HH',
  /** A Fibre Channel WWPN: eight hex octets, 20:00:00:25:B5:1A:00:0F. */
  wwpn: 'HH:HH:HH:HH:HH:HH:HH:HH',
} as const;

const TOKENS: Record<string, RegExp> = {
  '9': /[0-9]/,
  A: /[a-zA-Z]/,
  H: /[0-9a-fA-F]/,
  '*': /[0-9a-zA-Z]/,
};

/**
 * Fits what is typed to a mask: `9` a digit, `A` a letter, `H` a hex digit,
 * `*` either; any other character is written by the mask itself. What does
 * not fit is dropped.
 */
export function naifMask(raw: string, mask: string, uppercase = false): string {
  const data = [...raw].filter((ch) => /[0-9a-zA-Z]/.test(ch));
  let out = '';
  let di = 0;
  for (let mi = 0; mi < mask.length && di < data.length;) {
    const token = TOKENS[mask[mi]];
    if (!token) {
      out += mask[mi++];
    } else if (token.test(data[di])) {
      out += uppercase ? data[di].toUpperCase() : data[di];
      mi++;
      di++;
    } else {
      di++;
    }
  }
  return out;
}

/**
 * A text field that keeps a shape (UIStruct `strct-input-mask`, decision
 * K-50): the value is the formatted text, written as typed.
 *
 *   <naif-field label="MAC address">
 *     <naif-input-mask [mask]="masks.mac" uppercase [(ngModel)]="mac" />
 *   </naif-field>
 *
 * Its placeholder is the mask unless given; the value reads left to right
 * in every language, as a number and an identifier do.
 */
@Component({
  selector: 'naif-input-mask',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifInputMask) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifInputMask), multi: true },
  ],
  template: `<input
    #input
    type="text"
    dir="ltr"
    spellcheck="false"
    autocomplete="off"
    class="naif-input naif-input-mask__input"
    [attr.id]="id() || null"
    [attr.aria-describedby]="describedBy()"
    [attr.aria-invalid]="field?.invalid() ? 'true' : null"
    [attr.aria-required]="field?.required() ? 'true' : null"
    [placeholder]="placeholder() || mask()"
    [value]="display()"
    [disabled]="isDisabled()"
    (input)="onInput($event)"
    (blur)="onTouched()"
  />`,
  host: { class: 'naif-input-mask' },
  styles: [
    `
      .naif-input-mask {
        display: contents;
      }
    `,
  ],
})
export class NaifInputMask extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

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
  /** The shape: `9` a digit, `A` a letter, `H` a hex digit, `*` either; the rest is written. */
  readonly mask = input.required<string>();
  /** Placeholder text when empty. Empty: the mask. */
  readonly placeholder = input('');
  /** Letters in capitals, as a MAC address is written. */
  readonly uppercase = input(false, { transform: booleanAttribute });
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The formatted text. */
  readonly display = signal('');
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());

  /**
   * The input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const formatted = naifMask(el.value, this.mask(), this.uppercase());
    this.display.set(formatted);
    el.value = formatted;
    this.onChange(formatted);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    this.display.set(naifMask(value ?? '', this.mask(), this.uppercase()));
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
