import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * Words edited where they stand (UIStruct `strct-inline-edit`, decision
 * K-51): a name in a heading, a note in a cell. Reading, the value is a
 * flat button — the plate comes with the pointer, a pencil beside it —
 * and a press on either opens a field in its place; Enter or leaving the
 * field saves, Esc puts it back. What was saved is said politely. The value
 * is a string, a form's too.
 *
 *   <naif-inline-edit [(ngModel)]="vm.description" placeholder="No description" />
 *
 * A property sheet's row edits in place too (`div[naifDesc] editable`),
 * with Save and Cancel; this is the bare form, for words outside a sheet.
 * `editing` opens it from the page. Off, it only reads.
 *
 * `data-naif-state="hover|focus"` shows a state without the pointer or the
 * keyboard — for documentation only.
 */
@Component({
  selector: 'naif-inline-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifField, NaifInput],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifInlineEdit), multi: true },
  ],
  template: `@if (editing()) {
      <naif-field class="naif-inline-edit__field" size="sm" labelHidden [label]="shownEditLabel()">
        <input
          naif-input
          class="naif-inline-edit__input"
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          (keydown)="onInputKey($event)"
          (blur)="commit()"
        />
      </naif-field>
    } @else {
      <button
        type="button"
        class="naif-inline-edit__value"
        [class.naif-inline-edit__value--empty]="!value()"
        [disabled]="isDisabled()"
        [attr.aria-label]="shown() ? null : shownEditLabel()"
        (click)="startEdit()"
      >
        {{ shown() }}
      </button>
      @if (!isDisabled()) {
        <button
          naif-button
          class="naif-inline-edit__pencil"
          variant="flat"
          size="sm"
          iconOnly
          icon="pencil"
          tabindex="-1"
          [attr.aria-label]="shownEditLabel()"
          (click)="startEdit()"
        ></button>
      }
    }
    <span class="naif-inline-edit__said" aria-live="polite">{{ said() }}</span>`,
  host: {
    class: 'naif-inline-edit',
    '[class.naif-inline-edit--editing]': 'editing()',
  },
  styles: [
    `
      .naif-inline-edit {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        min-width: 0;
        max-width: 100%;
        vertical-align: middle;
      }
      /* Reading: the words with no plate; the pointer brings one, the
         keyboard the soft halo (K-10). The words never move. */
      .naif-inline-edit__value {
        min-width: 0;
        max-width: 100%;
        margin: 0;
        padding: 2px 6px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-primary);
        font: inherit;
        letter-spacing: inherit;
        text-align: start;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: text;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-inline-edit__value:not(:disabled):is(:hover, [data-naif-state~='hover'] > *) {
        background: var(--nf-fill-plate);
      }
      .naif-inline-edit__value:is(:focus-visible, [data-naif-state~='focus'] > *) {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-inline-edit__value:disabled {
        cursor: default;
      }
      .naif-inline-edit__value--empty {
        color: var(--nf-text-tertiary);
      }
      /* The pencil, for the pointer: there while the words are under it or
         in focus, out of the tab order (the words open the field). */
      .naif-inline-edit__pencil.naif-button {
        flex: none;
        visibility: hidden;
      }
      .naif-inline-edit:is(:hover, :focus-within, [data-naif-state]) .naif-inline-edit__pencil {
        visibility: visible;
      }
      .naif-inline-edit__field {
        flex: 1 1 auto;
        min-width: 16ch;
      }
      .naif-inline-edit__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .naif-inline-edit__value:not(:disabled):is(:hover, [data-naif-state~='hover'] > *) {
          outline: 1px solid CanvasText;
        }
        .naif-inline-edit__value:is(:focus-visible, [data-naif-state~='focus'] > *) {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifInlineEdit implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);

  /** Unavailable: it only reads. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * The words shown, quiet, while the value is empty; unset: the words'
   * ("Empty"); `''`: none, as UIStruct drew. The button then takes the
   * pencil's name, so it is never nameless.
   */
  readonly placeholder = input<string>();
  /** The pencil's and the field's name; empty: the words' ("Edit"). */
  readonly editLabel = input('');
  /** What is said once saved; empty: the words' ("Changed to …", "Value cleared"). */
  readonly announcement = input<((value: string) => string) | null>(null);
  /** Open for editing. Two-way: the page may open it. */
  readonly editing = model(false);

  /** The saved value. */
  readonly value = signal('');
  /** The words being typed: the value at the moment it opened. */
  protected readonly draft = linkedSignal({
    source: this.editing,
    computation: (open) => (open ? untracked(() => this.value()) : ''),
  });
  /** The last thing said, in the live region. */
  protected readonly said = signal('');
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  protected readonly shownEditLabel = computed(() => this.editLabel() || this.words.edit);
  /** The button's words: the value, else the placeholder. */
  protected readonly shown = computed(
    () => this.value() || (this.placeholder() ?? this.words.empty),
  );

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /** Open the field, the value in it and chosen. */
  protected startEdit(): void {
    if (this.isDisabled() || this.editing()) return;
    this.editing.set(true);
    afterNextRender(
      () => {
        const input = this.host.querySelector<HTMLInputElement>('.naif-inline-edit__input');
        input?.focus();
        input?.select();
      },
      { injector: this.injector },
    );
  }

  /** Enter saves; Esc puts it back, and stops there (a dialog round it stays). */
  protected onInputKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      // Out of editing first: the blur that follows finds it closed and saves nothing.
      this.editing.set(false);
      this.onTouched();
      this.backToWords();
    }
  }

  /** Save what was typed — Enter, or the field left. Nothing once it is closed. */
  protected commit(): void {
    if (!this.editing()) return;
    const text = this.draft();
    this.value.set(text);
    this.onChange(text);
    this.onTouched();
    this.editing.set(false);
    const say = this.announcement();
    this.said.set(say ? say(text) : text ? this.words.changedTo(text) : this.words.valueCleared);
    this.backToWords();
  }

  /** The focus back on the words, once they are drawn again. */
  private backToWords(): void {
    afterNextRender(
      () => this.host.querySelector<HTMLElement>('.naif-inline-edit__value')?.focus(),
      { injector: this.injector },
    );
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
