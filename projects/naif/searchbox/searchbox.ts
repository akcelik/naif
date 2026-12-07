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
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES, type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A search on a field's plate (UIStruct `strct-searchbox`, decision K-51):
 * the field's search — the 14 px lens, `Esc` clears — with what UIStruct's
 * box had besides: an × that clears, a key hint ("Ctrl K") that steps
 * aside while typing, `(search)` on Enter, and a button form that only
 * opens something else (a command palette).
 *
 *   <naif-field label="Search" labelHidden>
 *     <naif-searchbox [(value)]="q" (search)="run($event)" placeholder="Search VMs" />
 *   </naif-field>
 *   <naif-field label="Search" labelHidden>
 *     <naif-searchbox trigger hint="Ctrl K" (activated)="palette.open()" />
 *   </naif-field>
 *
 * Outside a field it is a plate of its own, with its own lens (name it
 * with `ariaLabel`); `size` is the controls' three.
 *
 *   <naif-searchbox ariaLabel="Filter hosts" size="sm" [(value)]="q" />
 *
 * The value is the text: two-way `value`, or a form's. Esc with words
 * clears them and stops there; with none it goes on to whatever listens
 * above (a dialog). As a button, its name is what it shows — the
 * placeholder and the hint — then `ariaLabel`'s extra words (WCAG 2.5.3).
 */
@Component({
  selector: 'naif-searchbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifSearchbox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifSearchbox), multi: true },
  ],
  template: `@if (trigger()) {
      <button
        #control
        type="button"
        class="naif-searchbox__trigger"
        [attr.id]="id() || null"
        [attr.aria-label]="triggerName()"
        [attr.aria-describedby]="describedBy()"
        [disabled]="isDisabled()"
        (click)="activated.emit()"
      >
        <naif-icon class="naif-searchbox__icon" name="search" [size]="14" />
        <span class="naif-searchbox__label">{{ shownPlaceholder() }}</span>
        @if (hint()) {
          <!-- A kept space: the words and the key read as the name begins ("Search Ctrl K"). -->
          &ngsp;<kbd class="naif-searchbox__hint">{{ hint() }}</kbd>
        }
      </button>
    } @else {
      @if (!field) {
        <naif-icon class="naif-searchbox__lens" name="search" [size]="14" />
      }
      <input
        #control
        type="search"
        role="searchbox"
        class="naif-input naif-searchbox__input"
        autocomplete="off"
        [attr.id]="id() || null"
        [attr.aria-label]="ariaLabel() || (field ? null : shownPlaceholder())"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="field?.invalid() ? 'true' : null"
        [attr.aria-required]="field?.required() ? 'true' : null"
        [placeholder]="shownPlaceholder()"
        [disabled]="isDisabled()"
        [value]="value()"
        (input)="onInput($event)"
        (keydown.enter)="search.emit(value())"
        (search)="$event.stopPropagation()"
        (keydown.escape)="onEscape($event)"
        (focus)="focused.set(true)"
        (blur)="focused.set(false); onTouched()"
      />
      @if (clearable() && value() && !isDisabled()) {
        <button
          naif-button
          class="naif-searchbox__clear"
          variant="flat"
          iconOnly
          icon="close"
          [size]="large() ? 'md' : 'sm'"
          [attr.aria-label]="clearLabel() || words.clearSearch"
          (click)="clear(); focus()"
        ></button>
      } @else if (hint() && !focused()) {
        <kbd class="naif-searchbox__hint" aria-hidden="true">{{ hint() }}</kbd>
      }
    }`,
  host: {
    class: 'naif-searchbox',
    '[class.naif-alone]': '!field',
    '[class.naif-alone--off]': '!field && isDisabled()',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
  },
  styles: [
    NAIF_PLATE_STYLES,
    `
      /* The host gives way: the input, the × and the hint are the plate's
         own row, after the field's lens. Alone, the host is the plate. */
      .naif-searchbox {
        display: contents;
      }
      .naif-searchbox.naif-alone {
        display: flex;
      }
      .naif-searchbox__lens {
        flex: none;
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      .naif-searchbox__clear.naif-button {
        flex: none;
        margin-inline-end: -6px;
      }
      /* The key hint: a key, so mono 12 like a menu's shortcut — and still
         no frame (K-8). */
      .naif-searchbox__hint {
        flex: none;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
        white-space: nowrap;
      }
      /* The button form spans the plate, as a combobox's trigger does; its
         lens and words in the field's quiet ink. */
      .naif-searchbox__trigger {
        display: flex;
        flex: 1;
        align-items: center;
        align-self: stretch;
        gap: 8px;
        min-width: 0;
        margin: 0 -10px;
        padding: 0 10px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
        font: inherit;
        letter-spacing: inherit;
        text-align: start;
        cursor: pointer;
      }
      .naif-searchbox__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-searchbox__trigger:disabled {
        cursor: default;
      }
      .naif-searchbox__label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `,
  ],
})
export class NaifSearchbox extends NaifFieldControl implements ControlValueAccessor {
  protected readonly words = inject(NAIF_TEXT);

  /**
   * The lens is the field's for the input; the button draws its own.
   * @internal
   */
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
  /** The words in the empty box, and the button's words; empty: the words' ("Search"). */
  readonly placeholder = input('');
  /** A key hint ("Ctrl K"); it steps aside while typing. */
  readonly hint = input('');
  /** A button that only says it was pressed (`activated`) — a palette's opener. */
  readonly trigger = input(false, { transform: booleanAttribute });
  /** An × clears the words. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /**
   * The input's name outside a field; as a button, words said after what it
   * shows ("Search Ctrl K, Ctrl or Cmd K"). One that starts with the
   * button's words is its whole name.
   */
  readonly ariaLabel = input('');
  /** The ×'s name; empty: the words' ("Clear search"). */
  readonly clearLabel = input('');
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The text, two-way; a form's value too. */
  readonly value = model('');
  /**
   * Enter: search for the text. UIStruct's name (K-60); the input's own
   * native `search` event is stopped inside, so a listener here hears this
   * output only.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name; the native event is stopped in the box
  readonly search = output<string>();
  /** The button form was pressed. */
  readonly activated = output<void>();

  protected readonly focused = signal(false);
  private readonly formsDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** A 40 px plate takes the larger ×. */
  protected readonly large = computed(
    () => (this.field ? this.field.shownSize() : this.aloneSize()) === 'lg',
  );
  protected readonly shownPlaceholder = computed(() => this.placeholder() || this.words.search);
  /** The button's name: what it shows first, then the extra words. */
  protected readonly triggerName = computed(() => {
    const label = this.shownPlaceholder().trim();
    const extra = this.ariaLabel().trim();
    if (extra && label && extra.toLowerCase().startsWith(label.toLowerCase())) return extra;
    const visible = [label, this.hint().trim()].filter(Boolean).join(' ');
    return [visible, extra].filter(Boolean).join(', ');
  });

  private readonly control = viewChild<ElementRef<HTMLInputElement | HTMLButtonElement>>('control');
  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /**
   * The input, or the button: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    // The input or the button is drawn in a block, after the field first
    // asks; until then the host stands in, and the field asks again.
    return this.control()?.nativeElement ?? (this.host as unknown as NaifFieldElement);
  }

  /**
   * Empty the text — the input's too, at once: a dialog gives Esc to a
   * search box that still shows words, so a second Esc before the next
   * change detection would otherwise not reach the dialog.
   */
  clear(): void {
    if (!this.value()) return;
    this.value.set('');
    const control = this.control()?.nativeElement;
    if (control instanceof HTMLInputElement) control.value = '';
    this.onChange('');
  }

  /** Give the box the focus — from a page's own shortcut. */
  focus(): void {
    this.control()?.nativeElement.focus();
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.value.set(text);
    this.onChange(text);
  }

  /** Esc with words clears them and is used; with none it goes on. */
  protected onEscape(event: Event): void {
    if (!this.value()) return;
    event.preventDefault();
    event.stopPropagation();
    this.clear();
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
