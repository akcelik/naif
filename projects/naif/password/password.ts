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
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A new password's strength, 0 to 4: length, both cases, a digit, a sign. */
export function naifPasswordScore(value: string): number {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  return score;
}

/**
 * A password on a field's plate (UIStruct `strct-password`, decision K-50):
 * the eye shows what was typed while it is pressed, the plate says when
 * Caps Lock is on, and `meter` draws a new password's strength — a word
 * and a 2 px line along the plate's foot.
 *
 *   <naif-field label="Password">
 *     <naif-password formControlName="password" autocomplete="current-password" />
 *   </naif-field>
 *   <naif-field label="New password">
 *     <naif-password [(ngModel)]="next" meter autocomplete="new-password" />
 *   </naif-field>
 *
 * Caps Lock is read from the keys typed into the field: a browser cannot
 * be asked for it, only told by a key, so nothing is said before a key.
 */
@Component({
  selector: 'naif-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifTooltip],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifPassword) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifPassword), multi: true },
  ],
  template: `<input
      #input
      class="naif-input naif-password__input"
      spellcheck="false"
      autocapitalize="off"
      [attr.id]="id() || null"
      [type]="revealed() ? 'text' : 'password'"
      [placeholder]="placeholder()"
      [value]="value()"
      [disabled]="isDisabled()"
      [attr.autocomplete]="autocomplete()"
      [attr.aria-describedby]="inputDescribedBy()"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      (input)="onInput($event)"
      (keydown)="onKey($event)"
      (keyup)="onKey($event)"
      (blur)="onTouched()"
    />
    <span class="naif-password__caps" role="status" [id]="capsId">
      @if (capsOn()) {
        <naif-icon name="lock" [size]="12" />{{ capsText() }}
      }
    </span>
    @if (meter()) {
      <span
        class="naif-password__strength naif-password__strength--{{ tone() }}"
        aria-live="polite"
        [id]="strengthId"
        >{{ value() ? level() : '' }}</span
      >
      @if (value()) {
        <span class="naif-password__meter" aria-hidden="true"
          ><span
            class="naif-password__fill naif-password__fill--{{ tone() }}"
            [style.width.%]="filled()"
          ></span
        ></span>
      }
    }
    <button
      naif-button
      class="naif-password__eye"
      variant="flat"
      iconOnly
      [size]="field?.shownSize() === 'lg' || size() === 'lg' ? 'md' : 'sm'"
      [icon]="revealed() ? 'eye-off' : 'eye'"
      [attr.aria-label]="eyeLabel()"
      [attr.aria-pressed]="revealed() ? 'true' : 'false'"
      [naifTooltip]="eyeLabel()"
      [disabled]="isDisabled()"
      (click)="revealed.set(!revealed())"
    ></button>`,
  host: { class: 'naif-password' },
  styles: [
    `
      /* The host gives way: the input, the notes and the eye are the
         plate's own row, as an input and its unit are. */
      .naif-password {
        display: contents;
      }
      .naif-password__caps,
      .naif-password__strength {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 4px;
        font: var(--nf-type-meta);
        white-space: nowrap;
      }
      .naif-password__caps {
        color: var(--nf-status-watch);
      }
      .naif-password__caps:empty,
      .naif-password__strength:empty {
        display: none;
      }
      .naif-password__strength--critical {
        color: var(--nf-status-critical);
      }
      .naif-password__strength--warning {
        color: var(--nf-status-watch);
      }
      .naif-password__strength--success {
        color: var(--nf-status-ok);
      }
      /* The strength's line runs along the plate's foot, 2 px, as a meter's. */
      .naif-password__meter {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
        height: var(--nf-meter);
        pointer-events: none;
      }
      .naif-password__fill {
        display: block;
        height: 100%;
      }
      .naif-password__fill--critical {
        background: var(--nf-status-critical);
      }
      .naif-password__fill--warning {
        background: var(--nf-status-watch);
      }
      .naif-password__fill--success {
        background: var(--nf-status-ok);
      }
      .naif-password__eye.naif-button {
        flex: none;
        margin-inline-end: -6px;
      }
      @media (forced-colors: active) {
        .naif-password__fill {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifPassword extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly text = inject(NAIF_TEXT);
  private static next = 0;
  private readonly uid = `naif-password-${NaifPassword.next++}`;
  protected readonly capsId = `${this.uid}-caps`;
  protected readonly strengthId = `${this.uid}-strength`;

  /** @internal */
  readonly kind = 'input' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /**
   * The plate's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /** Placeholder text when empty. */
  readonly placeholder = input('');
  /** Draw a new password's strength: a word and a line along the plate's foot. */
  readonly meter = input(false, { transform: booleanAttribute });
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The strength's words, weakest to strongest. Empty: the words'. */
  readonly strengthLabels = input<readonly string[]>([]);
  /** The eye's name. Empty: the words' ("Show password"). */
  readonly showLabel = input('');
  /** Kept for UIStruct's API: the eye keeps one name and says it is pressed. */
  readonly hideLabel = input('');
  /** Lets a password manager fill it: `current-password` or `new-password`. */
  readonly autocomplete = input('current-password');
  /**
   * What the plate says while Caps Lock is on. Unset: the words'; `''`: no
   * warning at all, UIStruct's way to turn it off.
   */
  readonly capsLockText = input<string>();
  /** Caps Lock went on or off, read from a key typed into the field. */
  readonly capsLock = output<boolean>();

  /** What is typed. */
  readonly value = signal('');
  /** Whether what is typed is shown. */
  readonly revealed = signal(false);
  private readonly formsDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  private readonly caps = signal(false);
  protected readonly capsText = computed(() => this.capsLockText() ?? this.text.capsLock);
  protected readonly capsOn = computed(() => this.caps() && !!this.capsText());
  protected readonly eyeLabel = computed(() => this.showLabel() || this.text.showPassword);

  protected readonly score = computed(() => naifPasswordScore(this.value()));
  protected readonly filled = computed(() => Math.max(1, this.score()) * 25);
  protected readonly tone = computed(() => {
    const score = this.score();
    return score <= 1 ? 'critical' : score === 2 ? 'warning' : 'success';
  });
  protected readonly level = computed(() => {
    const labels = this.strengthLabels().length ? this.strengthLabels() : this.text.strength;
    return labels[Math.max(0, Math.min(this.score() - 1, labels.length - 1))] ?? '';
  });
  protected readonly inputDescribedBy = computed(
    () =>
      [this.describedBy(), this.capsOn() ? this.capsId : '', this.meter() ? this.strengthId : '']
        .filter(Boolean)
        .join(' ') || null,
  );

  /**
   * The input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /** The words typed: the value, the strength and the form. */
  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  protected onKey(event: KeyboardEvent): void {
    if (typeof event.getModifierState !== 'function') return;
    const on = event.getModifierState('CapsLock');
    if (on === this.caps()) return;
    this.caps.set(on);
    this.capsLock.emit(on);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(value ?? '');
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
