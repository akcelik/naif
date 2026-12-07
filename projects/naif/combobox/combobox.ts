import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES, type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import {
  NAIF_LISTBOX_STYLES,
  NaifOption,
  naifOptionOff,
  naifOptionRows,
  naifSameValue,
} from './option';

let nextCombobox = 0;

/**
 * A select you type in to narrow (UIStruct `strct-combobox`, K-61): an
 * editable combobox over an `options` array. The words typed filter the
 * list, and what they found is set in the words' weight; ↑ ↓ move (past
 * the unavailable, round at the ends), Home/End jump, Enter chooses, Esc
 * closes, Tab moves on. The input sits on a field's plate, or on a plate of
 * its own outside one (name it with `ariaLabel`); the list is the select's
 * layer.
 *
 *   <naif-field label="Host">
 *     <naif-combobox [options]="hosts" [(ngModel)]="host" placeholder="Pick a host" />
 *   </naif-field>
 *   <naif-combobox ariaLabel="Tags" [options]="tags" multiple clearable [formControl]="picked" />
 *
 * `clearable` adds an × that empties the choice. `multiple` makes the value
 * an array, drawn as chips on the plate; the list stays open while picking,
 * and Backspace in an empty input takes the last chip off. Options may carry
 * a `group` (a header), `disabled`, an `icon` and a `description`.
 * `allowCustomValue` offers what was typed as a value of its own ("Use
 * "db-99"") while no option's words match it. While `loading`, the panel
 * draws the 2 px loading line and says so; no skeleton (K-61).
 */
@Component({
  selector: 'naif-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifLoadingLine],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifCombobox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifCombobox), multi: true },
  ],
  template: `@if (multiple()) {
      @for (picked of values(); track $index) {
        <span class="naif-combobox__chip">
          @if (optionOf(picked)?.icon; as glyph) {
            <naif-icon class="naif-combobox__chip-icon" [name]="glyph" [size]="12" />
          }
          <span class="naif-combobox__chip-label">{{ labelOf(picked) }}</span>
          <button
            type="button"
            class="naif-combobox__chip-remove"
            [attr.aria-label]="removeName(picked)"
            [disabled]="isDisabled()"
            (click)="removeValue(picked, $event)"
          >
            <naif-icon name="close" [size]="12" />
          </button>
        </span>
      }
    }
    <input
      #input
      type="text"
      role="combobox"
      class="naif-combobox__input"
      autocomplete="off"
      spellcheck="false"
      aria-autocomplete="list"
      [attr.id]="id() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="activeId()"
      [placeholder]="multiple() && values().length ? '' : placeholder()"
      [value]="query()"
      [disabled]="isDisabled()"
      (focus)="openList()"
      (click)="openList()"
      (input)="onType($event)"
      (keydown)="onKeydown($event)"
      (blur)="onTouched()"
    />
    @if (clearable() && hasSelection() && !isDisabled()) {
      <button
        naif-button
        class="naif-combobox__clear"
        type="button"
        variant="flat"
        iconOnly
        icon="close"
        [size]="large() ? 'md' : 'sm'"
        [attr.aria-label]="clearLabel() || words.clearSelection"
        (click)="clear($event)"
      ></button>
    }
    <naif-icon class="naif-combobox__chevron" name="chev-d" [size]="12" />
    <div #panel class="naif-layer naif-combobox__panel" hidden>
      <div class="naif-combobox__sheet">
        @if (loading()) {
          <naif-loading-line
            class="naif-combobox__loading"
            active
            [delayed]="false"
            [label]="words.loading"
          />
        }
        <div
          #list
          class="naif-combobox__list"
          role="listbox"
          [id]="listId"
          [attr.aria-label]="shownListLabel()"
          [attr.aria-multiselectable]="multiple() ? 'true' : null"
          [attr.aria-busy]="loading() ? 'true' : null"
          (mousedown)="$event.preventDefault()"
        >
          @if (!loading()) {
            @for (row of rows(); track row.key) {
              @if (row.option; as option) {
                <div
                  class="naif-listbox__option"
                  role="option"
                  [id]="listId + '-' + row.index"
                  [class.naif-listbox__option--selected]="isSelected(option.value)"
                  [class.naif-listbox__option--active]="open() && row.index === activeIndex()"
                  [class.naif-listbox__option--described]="!!option.description"
                  [attr.aria-selected]="isSelected(option.value) ? 'true' : 'false'"
                  [attr.aria-disabled]="off(option) ? 'true' : null"
                  (mousedown)="select(option, $event)"
                  (mousemove)="!off(option) && activeIndex.set(row.index)"
                >
                  @if (option.icon) {
                    <naif-icon class="naif-listbox__icon" [name]="option.icon" [size]="14" />
                  }
                  @let parts = segments(option.label);
                  <span class="naif-listbox__text">
                    <span class="naif-listbox__label"
                      >{{ parts.pre }}<span class="naif-listbox__match">{{ parts.match }}</span
                      >{{ parts.post }}</span
                    >
                    @if (option.description) {
                      <span class="naif-listbox__description">{{ option.description }}</span>
                    }
                  </span>
                  @if (option.disabled && option.disabledReason) {
                    <span class="naif-listbox__reason">{{ option.disabledReason }}</span>
                  }
                  @if (isSelected(option.value)) {
                    <naif-icon class="naif-listbox__check" name="check" [size]="14" />
                  }
                </div>
              } @else {
                <div class="naif-listbox__group" role="presentation">{{ row.header }}</div>
              }
            }
            @if (customRow(); as typed) {
              <div
                class="naif-listbox__option naif-combobox__custom"
                role="option"
                aria-selected="false"
                [id]="listId + '-' + filtered().length"
                [class.naif-listbox__option--active]="open() && activeIndex() === filtered().length"
                (mousedown)="commitCustom($event)"
                (mousemove)="activeIndex.set(filtered().length)"
              >
                <naif-icon class="naif-listbox__icon" name="plus" [size]="14" />
                <span class="naif-listbox__text">
                  <span class="naif-listbox__label">{{ customLine(typed) }}</span>
                </span>
              </div>
            }
          }
        </div>
        <p class="naif-listbox__empty" aria-live="polite">{{ emptyLine() }}</p>
      </div>
    </div>`,
  host: {
    class: 'naif-combobox',
    '[class.naif-combobox--open]': 'open()',
    '[class.naif-combobox--multiple]': 'multiple()',
    '[class.naif-alone]': '!field',
    '[class.naif-alone--off]': '!field && isDisabled()',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_PLATE_STYLES,
    NAIF_LAYER_STYLES,
    NAIF_LISTBOX_STYLES,
    `
      /* On a field's plate the host gives way: chips, input, × and chevron
         are the plate's own row. Alone, the host is the plate. */
      .naif-combobox {
        display: contents;
      }
      .naif-combobox.naif-alone {
        display: flex;
      }
      .naif-combobox__input {
        flex: 1;
        align-self: stretch;
        min-width: 60px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
      }
      /* A text field's focus is the plate's tone (K-8). */
      .naif-combobox__input:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-combobox__input::placeholder {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
        opacity: 1;
      }
      .naif-combobox__input:disabled {
        opacity: 1;
        -webkit-text-fill-color: currentColor;
      }
      .naif-combobox__chevron {
        flex: none;
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
        pointer-events: none;
      }
      .naif-combobox--open .naif-combobox__chevron {
        transform: rotate(180deg);
      }
      .naif-combobox__clear.naif-button {
        flex: none;
        margin-inline-end: -6px;
      }

      /* Multiple: the chips wrap on the plate, which grows with them. */
      .naif-field__plate:has(> .naif-combobox--multiple),
      .naif-combobox--multiple.naif-alone {
        flex-wrap: wrap;
        gap: 4px 8px;
        height: auto;
        min-height: var(--naif-field-h, var(--naif-control-h, var(--nf-control-m)));
        padding-block: 4px;
      }
      .naif-combobox__chip {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        padding-block: 2px;
        padding-inline: 8px 2px;
        background: var(--nf-fill-plate-pressed);
        color: var(--nf-text-primary);
        font: var(--nf-type-small);
        white-space: nowrap;
      }
      .naif-combobox__chip-icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-combobox__chip-label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* The chip's ×: a tag's — 16 px, ghost, the tone under the pointer. */
      .naif-combobox__chip-remove {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-icon);
        height: var(--nf-icon);
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-combobox__chip-remove:hover {
        background: var(--nf-fill-plate-hover);
        color: var(--nf-text-primary);
      }
      .naif-combobox__chip-remove:focus-visible {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-combobox__chip-remove:disabled {
        color: var(--nf-text-disabled);
        cursor: default;
      }

      /* The panel: the select's layer, the list scrolling past 320 px. */
      .naif-combobox__sheet {
        position: relative;
        display: flex;
        flex-direction: column;
        max-height: var(--nf-listbox-max-h);
      }
      .naif-combobox__list {
        flex: 0 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 4px 0;
      }
      .naif-combobox__loading.naif-loading-line {
        position: absolute;
        inset-inline: 0;
        top: 0;
      }
      .naif-combobox__custom {
        color: var(--nf-text-secondary);
      }

      @media (forced-colors: active) {
        .naif-combobox__chip {
          border: 1px solid CanvasText;
        }
        .naif-combobox__chip-remove:hover {
          outline: 1px solid Highlight;
        }
        .naif-combobox__chip-remove:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -3px;
        }
      }
    `,
  ],
})
export class NaifCombobox<T = unknown> extends NaifFieldControl implements ControlValueAccessor {
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  private readonly uid = `naif-combobox-${nextCombobox++}`;
  /**
   * The listbox's id: the input's `aria-controls`.
   * @internal
   */
  readonly listId = `${this.uid}-listbox`;
  /** @internal */
  readonly kind = 'combobox' as const;
  /** The field's id, describedby and invalid go on the input, not on this host. */
  protected override readonly wiresHost = false;

  /** The choices; `disabled` greys one out, `group` draws a header. */
  readonly options = input<readonly NaifOption<T>[]>([]);
  /** The input's words while nothing is typed or chosen. */
  readonly placeholder = input('');
  /** The input's name where no field's label gives one. */
  readonly ariaLabel = input<string | null>(null);
  /** The options are on their way: the panel draws the loading line and says so. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** An × that empties the choice. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /**
   * Many: the value is an array, the picks are chips on the plate, and the
   * list stays open while picking.
   */
  readonly multiple = input(false, { transform: booleanAttribute });
  /**
   * The line when the words typed match nothing; unset: the words' ("No
   * match"); `''`: no line, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** The ×'s name; empty: the words' ("Clear selection"). */
  readonly clearLabel = input('');
  /** The start of a chip's × name, before its words ("Remove"); empty: the words'. */
  readonly removeLabel = input('');
  /**
   * What was typed may be the value itself: while no option's words match
   * it, a last row offers it ("Use "db-99"") — appended in `multiple`.
   */
  readonly allowCustomValue = input(false, { transform: booleanAttribute });
  /** The verb of that row ("Use"); empty: the words'. */
  readonly customText = input('');
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** How an option's value is matched to the value; `===` by default (objects: compare ids). */
  readonly compareWith = input<(a: T, b: T) => boolean>((a, b) => a === b);
  /**
   * The plate's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  protected readonly words = inject(NAIF_TEXT);

  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  /** The words in the input: what is typed, or the chosen option's. */
  readonly query = signal('');
  /** The chosen value; `null` for none. */
  readonly value = signal<T | null>(null);
  /** The chosen values, in `multiple`. */
  readonly values = signal<T[]>([]);
  /** Whether the list is open. */
  readonly open = signal(false);
  /** The row the keyboard is on: an option's place in the filtered list, or the custom row. */
  readonly activeIndex = signal(0);
  private readonly formDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** @internal */
  override readonly inactive = this.isDisabled;
  /** Typing a filter not yet chosen from. */
  private readonly dirty = signal(false);

  protected readonly filtered = computed(() => {
    const query = this.dirty() ? this.lower(this.query().trim()) : '';
    if (!query) return this.options();
    return this.options().filter((o) => this.lower(o.label).includes(query));
  });
  /** The rows drawn: group headers among the filtered options, placed by their filtered order. */
  protected readonly rows = computed(() => naifOptionRows(this.filtered()));
  /** What was typed, as a value of its own: while nothing matches it exactly and it is not picked. */
  protected readonly customRow = computed(() => {
    if (!this.allowCustomValue() || !this.dirty()) return null;
    const typed = this.query().trim();
    if (!typed) return null;
    const lower = this.lower(typed);
    if (this.options().some((o) => this.lower(o.label) === lower)) return null;
    if (this.multiple() && this.values().some((v) => this.compareWith()(v, typed as T)))
      return null;
    return typed;
  });
  /** The rows the keys reach: the options, then the custom row. */
  protected readonly navCount = computed(() => this.filtered().length + (this.customRow() ? 1 : 0));
  protected readonly activeId = computed(() =>
    this.open() && !this.loading() && this.navCount() && this.activeIndex() < this.navCount()
      ? `${this.listId}-${this.activeIndex()}`
      : null,
  );
  protected readonly hasSelection = computed(() =>
    this.multiple() ? this.values().length > 0 : this.value() !== null,
  );
  protected readonly emptyLine = computed(() => {
    if (this.loading()) return this.words.loading;
    if (this.filtered().length || this.customRow()) return '';
    return this.options().length
      ? (this.emptyText() ?? this.words.noMatch)
      : (this.emptyText() ?? this.words.noOptions);
  });
  protected readonly shownListLabel = computed(
    () => this.field?.label() || this.ariaLabel() || null,
  );
  /** A 40 px plate takes the larger ×. */
  protected readonly large = computed(
    () => (this.field ? this.field.shownSize() : this.aloneSize()) === 'lg',
  );

  private layer: NaifLayer | null = null;
  private onChange: (value: unknown) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /**
   * The input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.inputEl().nativeElement;
  }

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => {
      this.close();
      this.layer?.destroy();
    });
    // Made unavailable while open: close.
    effect(() => {
      if (this.isDisabled()) untracked(() => this.close());
    });
    // New options may name the chosen value: say it in the input.
    effect(() => {
      this.options();
      untracked(() => {
        if (!this.dirty()) this.syncQueryToValue();
      });
    });
  }

  /** @internal */
  protected override standsAlone(): boolean {
    return !!this.ariaLabel() || super.standsAlone();
  }

  /** True when this value is chosen. */
  protected isSelected(value: T): boolean {
    const same = this.compareWith();
    const current = this.value();
    return this.multiple()
      ? this.values().some((v) => same(v, value))
      : naifSameValue(same, current, value);
  }

  protected off(option: NaifOption<T>): boolean {
    return naifOptionOff(option);
  }

  /** The option holding a value; a `null` value finds a "None" option, as UIStruct's did. */
  protected optionOf(value: T | null): NaifOption<T> | undefined {
    return this.options().find((o) => naifSameValue(this.compareWith(), o.value, value));
  }

  protected labelOf(value: T): string {
    return this.optionOf(value)?.label ?? String(value);
  }

  protected removeName(value: T): string {
    const label = this.labelOf(value);
    return this.removeLabel() ? `${this.removeLabel()} ${label}` : this.words.remove(label);
  }

  protected customLine(typed: string): string {
    return this.customText() ? `${this.customText()} "${typed}"` : this.words.useValue(typed);
  }

  /** Where the typed words are found in an option's: before, the words, after. */
  protected segments(label: string): { pre: string; match: string; post: string } {
    const query = this.dirty() ? this.lower(this.query().trim()) : '';
    const at = query ? this.lower(label).indexOf(query) : -1;
    if (at < 0) return { pre: label, match: '', post: '' };
    return {
      pre: label.slice(0, at),
      match: label.slice(at, at + query.length),
      post: label.slice(at + query.length),
    };
  }

  /** Open the list, on the chosen option, else the first that may be chosen. */
  openList(): void {
    if (this.isDisabled()) return;
    if (!this.open()) {
      const panel = this.panel().nativeElement;
      this.layer ??= new NaifLayer(panel, {
        anchor: () => (this.field ? this.host.parentElement : this.host),
        placement: { matchWidth: true },
        inside: () => [this.host, ...this.labels()],
        dismiss: () => this.close(),
      });
      this.open.set(true);
      this.layer.open();
    }
    this.activeIndex.set(this.initialIndex());
    this.scrollActiveIntoView();
  }

  /** Words typed: filter the list. */
  onType(event: Event): void {
    this.dirty.set(true);
    this.query.set((event.target as HTMLInputElement).value);
    if (!this.open()) this.openList();
    this.activeIndex.set(this.firstEnabled(0));
    afterNextRender(() => this.layer?.reposition(), { injector: this.injector });
  }

  /** The keys of the input. */
  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open()) return this.openList();
        this.move(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) return this.openList();
        this.move(-1);
        return;
      case 'Home':
      case 'End':
        if (!this.open()) return;
        event.preventDefault();
        this.activeIndex.set(event.key === 'Home' ? this.firstEnabled(0) : this.lastEnabled());
        this.scrollActiveIntoView();
        return;
      case 'Enter': {
        if (!this.open()) return;
        event.preventDefault();
        const i = this.activeIndex();
        if (i >= this.filtered().length) {
          this.commitCustom();
          return;
        }
        const option = this.filtered()[i];
        if (option && !naifOptionOff(option)) this.commit(option);
        return;
      }
      case 'Backspace':
        if (this.multiple() && !this.query() && this.values().length)
          this.removeValue(this.values()[this.values().length - 1]);
        return;
      case 'Tab':
        this.close();
        return;
      case 'Escape':
        if (!this.open()) return;
        event.preventDefault();
        // Used here: a dialog round the combobox must not close with the list.
        event.stopPropagation();
        this.close();
        return;
    }
  }

  /** A press on an option chooses it; the focus stays in the input. */
  select(option: NaifOption<T>, event: Event): void {
    event.preventDefault();
    if (naifOptionOff(option)) return;
    this.commit(option);
  }

  /** Take the typed words as the value (`allowCustomValue`). */
  protected commitCustom(event?: Event): void {
    event?.preventDefault();
    const typed = this.customRow();
    if (!typed) return;
    const value = typed as T;
    if (this.multiple()) {
      const next = [...this.values(), value];
      this.values.set(next);
      this.query.set('');
      this.dirty.set(false);
      this.onChange([...next]);
      this.onTouched();
      return;
    }
    this.value.set(value);
    this.query.set(typed);
    this.dirty.set(false);
    this.close();
    this.onChange(value);
    this.onTouched();
  }

  protected removeValue(value: T, event?: Event): void {
    event?.stopPropagation();
    const same = this.compareWith();
    const next = this.values().filter((v) => !same(v, value));
    this.values.set(next);
    this.onChange([...next]);
    this.onTouched();
    // The chip's × goes with its chip: the focus stays in the control.
    if (event) this.inputEl().nativeElement.focus();
  }

  protected clear(event: Event): void {
    event.stopPropagation();
    if (this.multiple()) {
      this.values.set([]);
      this.onChange([]);
    } else {
      this.value.set(null);
      this.onChange(null);
    }
    this.query.set('');
    this.dirty.set(false);
    this.onTouched();
    this.inputEl().nativeElement.focus();
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    if (to) this.close();
  }

  private commit(option: NaifOption<T>): void {
    if (this.multiple()) {
      const same = this.compareWith();
      const next = this.values().some((v) => same(v, option.value))
        ? this.values().filter((v) => !same(v, option.value))
        : [...this.values(), option.value];
      this.values.set(next);
      this.query.set('');
      this.dirty.set(false);
      this.activeIndex.set(this.filtered().indexOf(option));
      this.onChange([...next]);
      this.onTouched();
      return; // the list stays open while picking
    }
    this.value.set(option.value);
    this.query.set(option.label);
    this.dirty.set(false);
    this.close();
    this.onChange(option.value);
    this.onTouched();
  }

  private close(): void {
    if (this.open()) {
      this.layer?.close();
      this.open.set(false);
    }
    this.dirty.set(false);
    this.syncQueryToValue();
  }

  private move(step: number): void {
    const options = this.filtered();
    const count = this.navCount();
    if (!count) return;
    let i = this.activeIndex();
    let guard = count;
    do {
      i = (i + step + count) % count;
      // The custom row, past the options, may always be chosen.
    } while (i < options.length && naifOptionOff(options[i]) && --guard > 0);
    this.activeIndex.set(i);
    this.scrollActiveIntoView();
  }

  private firstEnabled(from: number): number {
    const options = this.filtered();
    for (let i = from; i < options.length; i++) if (!naifOptionOff(options[i])) return i;
    return this.customRow() ? options.length : 0;
  }

  private lastEnabled(): number {
    const options = this.filtered();
    if (this.customRow()) return options.length;
    for (let i = options.length - 1; i >= 0; i--) if (!naifOptionOff(options[i])) return i;
    return 0;
  }

  private initialIndex(): number {
    const at = this.filtered().findIndex((o) => this.isSelected(o.value) && !naifOptionOff(o));
    return at < 0 ? this.firstEnabled(0) : at;
  }

  /** Keep the active row in sight inside the list, never by scrolling the page. */
  private scrollActiveIntoView(): void {
    afterNextRender(
      () => {
        const list = this.list().nativeElement;
        const el = list.ownerDocument.getElementById(`${this.listId}-${this.activeIndex()}`);
        if (!el) return;
        const top = el.offsetTop - list.offsetTop;
        const bottom = top + el.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight)
          list.scrollTop = bottom - list.clientHeight;
      },
      { injector: this.injector },
    );
  }

  private syncQueryToValue(): void {
    if (this.multiple()) {
      this.query.set('');
      return;
    }
    const value = this.value();
    // A null value says the words of the option that holds it (a "None"),
    // else nothing. A value of its own matches no option: its words are itself.
    const option = this.optionOf(value);
    this.query.set(
      option ? option.label : value === null || value === undefined ? '' : String(value),
    );
  }

  /** The labels of the input — the field's. */
  private labels(): HTMLLabelElement[] {
    return [...(this.inputEl().nativeElement.labels ?? [])];
  }

  private lower(text: string): string {
    return text.toLocaleLowerCase(this.locale);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: unknown): void {
    if (this.lifetime.destroyed) return;
    if (this.multiple()) {
      this.values.set(Array.isArray(value) ? (value as T[]) : []);
      return;
    }
    this.value.set((value ?? null) as T | null);
    this.syncQueryToValue();
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
