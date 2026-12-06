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
import { NaifTag } from '@akcelik/naif/tag';

/**
 * Words typed into tags, on a field's plate (UIStruct `strct-chips`,
 * decision K-51): a word and Enter — or a comma — makes a tag; Backspace in
 * an empty input takes the last one back; the input's words become a tag
 * when the field is left too. The value is `string[]`.
 *
 *   <naif-field label="Labels" hint="Enter or a comma adds a label.">
 *     <naif-chips [(ngModel)]="labels" placeholder="env:prod" />
 *   </naif-field>
 *
 * The tags are Naif's (`naif-tag removable`), each with its × named
 * "Remove env:prod"; the input is the field's control and the one tab stop
 * of the plate besides the ×s. The plate grows a line at a time as the tags
 * wrap. Off, the tags lose their ×.
 */
@Component({
  selector: 'naif-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifTag],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifChips) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifChips), multi: true },
  ],
  template: `@for (chip of value(); track $index) {
      <naif-tag class="naif-chips__tag" [removable]="!isDisabled()" (removed)="remove($index)">{{
        chip
      }}</naif-tag>
    }
    <input
      #input
      type="text"
      class="naif-input naif-chips__input"
      autocomplete="off"
      [attr.id]="id() || null"
      [attr.aria-label]="ariaLabel() || (field ? null : placeholder() || null)"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [value]="draft()"
      [placeholder]="value().length ? '' : placeholder()"
      [disabled]="isDisabled()"
      (input)="draft.set($any($event.target).value)"
      (keydown)="onKeydown($event)"
      (blur)="commitDraft(); onTouched()"
    />`,
  host: { class: 'naif-chips' },
  styles: [
    `
      /* The host gives way: the tags and the input are the plate's own row,
         which wraps and grows a line at a time. */
      .naif-chips {
        display: contents;
      }
      .naif-field__plate:has(> .naif-chips) {
        flex-wrap: wrap;
        gap: 4px 6px;
        height: auto;
        min-height: var(--naif-field-h, var(--nf-control-m));
        padding-block: 4px;
      }
      .naif-chips__tag.naif-tag {
        background: var(--nf-fill-plate-pressed);
      }
      .naif-chips__input.naif-input {
        flex: 1 1 48px;
        width: auto;
        min-width: 48px;
        align-self: center;
      }
    `,
  ],
})
export class NaifChips extends NaifFieldControl implements ControlValueAccessor {
  /** @internal */
  readonly kind = 'input' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** The input's words while there are no tags. */
  readonly placeholder = input('');
  /**
   * The input's name outside a `naif-field` (a grid cell); there the
   * placeholder stands in. In a field, the field's label names it.
   */
  readonly ariaLabel = input('');
  /** The same word may be a tag twice. */
  readonly allowDuplicates = input(false, { transform: booleanAttribute });
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The tags. */
  readonly value = signal<string[]>([]);
  /** The words being typed. */
  protected readonly draft = signal('');
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private onChange: (value: string[]) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /**
   * The input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.commitDraft();
    } else if (event.key === 'Backspace' && !this.draft() && this.value().length) {
      this.value.update((v) => v.slice(0, -1));
      this.onChange(this.value());
    }
  }

  /** The words typed become a tag — unless empty, or a twin where twins are not allowed. */
  protected commitDraft(): void {
    const tag = this.draft().trim();
    if (!tag) return;
    if (this.allowDuplicates() || !this.value().includes(tag)) {
      this.value.update((v) => [...v, tag]);
      this.onChange(this.value());
    }
    this.draft.set('');
    this.input().nativeElement.value = '';
  }

  /** Take a tag away; the focus goes back to the input. */
  remove(index: number): void {
    if (this.isDisabled()) return;
    this.value.update((v) => v.filter((_, i) => i !== index));
    this.onChange(this.value());
    this.input().nativeElement.focus({ preventScroll: true });
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string[] | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(Array.isArray(value) ? [...value] : []);
  }
  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
