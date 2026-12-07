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
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES, type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import {
  NAIF_LISTBOX_STYLES,
  NaifOption,
  naifOptionOff,
  naifOptionRows,
  naifSameValue,
} from './option';

let nextSelect = 0;

/** Where the list starts when it opens: on the chosen option, else the first or the last. */
type NaifSelectStart = 'chosen' | 'chosen-or-last' | 'first' | 'last';

/** Type-ahead forgets what was typed after this long, in ms. */
const TYPEAHEAD_MS = 500;

/**
 * A select with Naif's own panel (UIStruct `strct-select`, K-61; spec §17,
 * decisions K-8 and K-9): a select-only combobox fed by an `options` array.
 * The trigger is a native button on a field's plate, the field's size, with
 * the chosen option's words and a 12px chevron; the panel is a layer — a
 * sheet lifted by its shadow, no edge — opened 6px below at least the trigger's
 * width, turned above at the bottom of the screen. While it is open the
 * plate takes the focus tone and the chevron turns up. Outside a field it
 * draws the plate itself; name it with `ariaLabel`.
 *
 *   <naif-field label="On owner failure">
 *     <naif-select [options]="policies" [(ngModel)]="policy" placeholder="Choose a policy" />
 *   </naif-field>
 *   <naif-select ariaLabel="Region" [options]="regions" [formControl]="region" />
 *
 * The native `select[naif-input]` stays the simpler choice where the
 * platform's list will do. This one is the combobox pattern: the trigger is
 * `role="combobox"` with `aria-expanded`, `aria-controls` and, while open,
 * `aria-activedescendant`; focus stays on it while the arrows move through a
 * `role="listbox"` of `role="option"`s.
 *
 * Keyboard. On the trigger: ↓, Enter, Space and Alt+↓ open on the chosen
 * option (else the first), ↑ on the chosen option (else the last), Home and
 * End on the first and the last, a letter on the first option it starts.
 * Open: ↑ ↓ move and stop at the ends (no wrap, like the platform's list),
 * Home/End go to the ends, Enter or Space (or Alt+↑) choose and close, a
 * letter jumps (type-ahead), Esc closes without a change and gives focus
 * back to the trigger, Tab closes without choosing and moves on. Disabled
 * options are reached and read, never chosen: Enter on one leaves the list
 * open.
 *
 * More than eight options and a filter opens at the top of the panel: focus
 * goes into it, typing narrows the list, ↑ ↓ and Enter work from there
 * (Space and Home/End belong to the text). The filter carries
 * `aria-controls` and `aria-activedescendant` to the list.
 *
 * `inline` draws the panel open in place under the trigger, with no layer —
 * for documentation and tests. `data-naif-state="open"` on the field shows
 * the open trigger without its panel, for documentation only.
 */
@Component({
  selector: 'naif-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifSelect) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifSelect), multi: true },
  ],
  template: `<button
      #trigger
      type="button"
      role="combobox"
      class="naif-select__trigger naif-sel__btn"
      aria-haspopup="listbox"
      [attr.id]="id() || null"
      [attr.aria-label]="triggerLabel()"
      [attr.aria-describedby]="triggerDescribedBy()"
      [attr.aria-disabled]="reason() ? 'true' : null"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="expanded() && !filterable() ? activeId() : null"
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
      (keyup.space)="$event.preventDefault()"
    >
      @if (chosen()?.icon; as glyph) {
        <naif-icon class="naif-select__glyph" [name]="glyph" [size]="14" />
      }
      <span
        class="naif-select__value naif-sel__value"
        [class.naif-select__value--placeholder]="!chosen()"
        >{{ chosen() ? chosen()!.label : (placeholder() ?? words.select) }}</span
      >
      <naif-icon class="naif-select__chevron" name="chev-d" [size]="12" />
    </button>
    <div
      #panel
      class="naif-layer naif-select__panel"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
    >
      <div class="naif-select__sheet">
        @if (filterable()) {
          <div class="naif-select__filter">
            <naif-icon class="naif-select__filter-icon" name="search" [size]="14" />
            <input
              #filter
              class="naif-select__filter-input"
              type="text"
              autocomplete="off"
              spellcheck="false"
              [attr.aria-label]="filterLabel() || words.filter"
              [placeholder]="filterLabel() || words.filter"
              [attr.aria-controls]="listId"
              [attr.aria-activedescendant]="activeId()"
              [value]="query()"
              (input)="onFilter(filter.value)"
              (keydown)="onFilterKeydown($event)"
            />
          </div>
        }
        <div
          #list
          class="naif-select__list"
          role="listbox"
          tabindex="-1"
          [id]="listId"
          [attr.aria-label]="shownListLabel()"
          (mousedown)="$event.preventDefault()"
        >
          @for (row of rows(); track row.key) {
            @if (row.option; as option) {
              <div
                class="naif-listbox__option naif-sel__opt"
                role="option"
                [id]="listId + '-' + row.index"
                [class.naif-listbox__option--selected]="isSelected(option.value)"
                [class.naif-listbox__option--active]="expanded() && row.index === activeIndex()"
                [class.naif-listbox__option--described]="!!option.description"
                [attr.aria-selected]="isSelected(option.value) ? 'true' : 'false'"
                [attr.aria-disabled]="off(option) ? 'true' : null"
              >
                @if (option.icon) {
                  <naif-icon class="naif-listbox__icon" [name]="option.icon" [size]="14" />
                }
                <span class="naif-listbox__text">
                  <span class="naif-listbox__label">{{ option.label }}</span>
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
        </div>
        <p class="naif-listbox__empty" aria-live="polite">{{ emptyLine() }}</p>
      </div>
    </div>`,
  host: {
    class: 'naif-select',
    '[class.naif-select--open]': 'expanded()',
    '[class.naif-select--inline]': 'inline()',
    '[class.naif-alone]': '!field',
    '[class.naif-alone--off]': '!field && allOff()',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
    '(focusout)': 'onFocusOut($event)',
    '(mousedown)': 'pick($event)',
    '(click)': 'pick($event)',
  },
  styles: [
    NAIF_PLATE_STYLES,
    NAIF_LAYER_STYLES,
    NAIF_LISTBOX_STYLES,
    `
      /* The trigger is the field's control: transparent and edgeless, the
         plate is its box (K-8). It spans the whole plate, so all of it opens
         the list. Alone, the host is the plate. */
      .naif-select {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-select.naif-alone {
        margin: 0;
        padding: 0;
      }
      .naif-select__trigger {
        display: flex;
        flex: 1;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-align: start;
        cursor: pointer;
      }
      /* Focus is the field plate's tone (K-8), not base.css's halo. */
      .naif-select__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-select__trigger:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      .naif-select__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* The placeholder and the chevron share the field's quiet ink: tertiary
         at rest, a step darker on the deeper tones. */
      .naif-select__value--placeholder,
      .naif-select__chevron,
      .naif-select__glyph {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }

      /* Open: no edge (K-9) — the plate takes the focus tone and the chevron
         turns up, at once. */
      .naif-field > .naif-field__plate:has(> .naif-select--open),
      .naif-field[data-naif-state~='open'] > .naif-field__plate,
      .naif-select--open.naif-alone {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-select--open .naif-select__chevron,
      [data-naif-state~='open'] .naif-select__chevron {
        transform: rotate(180deg);
      }

      /* The panel: a layer at least the trigger's width; the list scrolls
         past 320px, with the filter held above it. */
      .naif-select__sheet {
        display: flex;
        flex-direction: column;
        max-height: var(--nf-listbox-max-h);
      }
      .naif-select__list {
        position: relative;
        flex: 0 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 4px 0;
      }
      .naif-select__list:empty {
        padding: 0;
      }
      .naif-select__list:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-select__panel.naif-layer--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
        min-width: 100%;
      }

      /* The filter: a felt plate at the top of the panel, like the search
         field — tone for hover and for focus, no line. Set 4px in, so its
         focus tone stands apart from the open trigger's; its words line up
         with the options'. */
      .naif-select__filter {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
        height: var(--nf-control-m);
        margin: 4px 4px 0;
        padding: 0 8px;
        background: var(--nf-fill-plate);
        transition: background-color var(--nf-motion-hover);
        --naif-select-quiet: var(--nf-text-tertiary);
      }
      .naif-select__filter:hover {
        background: var(--nf-fill-plate-hover);
        --naif-select-quiet: var(--nf-text-secondary);
      }
      .naif-select__filter:focus-within {
        background: var(--nf-fill-accent-plate-hover);
        --naif-select-quiet: var(--nf-text-secondary);
      }
      .naif-select__filter-icon {
        color: var(--naif-select-quiet);
      }
      .naif-select__filter-input {
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-primary);
        font: inherit;
        letter-spacing: inherit;
      }
      .naif-select__filter-input:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-select__filter-input::placeholder {
        color: var(--naif-select-quiet);
        opacity: 1;
      }

      /* Forced colours: the filter keeps an edge and takes the highlight in
         focus. The trigger's edge is the field's, or its own plate's. */
      @media (forced-colors: active) {
        .naif-select__filter {
          border: 1px solid CanvasText;
        }
        .naif-select__filter:focus-within {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
      }
    `,
  ],
})
export class NaifSelect<T = unknown> extends NaifFieldControl implements ControlValueAccessor {
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  private readonly uid = `naif-select-${nextSelect++}`;
  /**
   * The listbox's id: the trigger's and the filter's `aria-controls`.
   * @internal
   */
  readonly listId = `${this.uid}-listbox`;
  /** @internal */
  readonly kind = 'combobox' as const;
  /** The field's id, describedby and invalid go on the trigger, not on this host. */
  protected override readonly wiresHost = false;

  /** The choices, in order; `group` draws a header before a group's first. */
  readonly options = input<readonly NaifOption<T>[]>([]);
  /** Two-way: `[(value)]`; the chosen option's value, `null` for none. Forms bind it too. */
  readonly value = model<T | null>(null);
  /**
   * The trigger's words while no option is chosen; unset: the words'
   * ("Select…"); `''`: none, as UIStruct drew. An option whose value is
   * `null` (a "None") is chosen while the value is null, and its words show
   * instead.
   */
  readonly placeholder = input<string>();
  /**
   * The trigger's name where no field's label gives one: ARIA does not let
   * a combobox take its name from its content.
   */
  readonly ariaLabel = input<string | null>(null);
  /**
   * The list's name; empty: the field's label, else `ariaLabel`. Outside a
   * field, with no `ariaLabel`, it names the trigger too, as `ariaLabel`
   * names the list (K-69).
   */
  readonly listLabel = input('');
  /**
   * The line when there is nothing to show: no options, or none the filter
   * lets through; unset: the words' ("No options", "No match"); `''`: no
   * line, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /**
   * Unavailable. Alone the trigger is natively disabled; with a
   * `disabledReason` it stays focusable and says why. Forms set it too.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Storage Admin role"), said while
   * `disabled`: the trigger stays focusable and `aria-disabled`, the Naif
   * tooltip says why, it does not open (review R-37). A reason alone never
   * disables (K-64).
   */
  readonly disabledReason = input('');
  /** How an option's value is matched to the value; `===` by default (objects: compare ids). */
  readonly compareWith = input<(a: T, b: T) => boolean>((a, b) => a === b);
  /**
   * The trigger's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /** The filter's accessible name and placeholder (more than eight options). */
  readonly filterLabel = input('');
  /** Draw the panel open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  protected readonly words = inject(NAIF_TEXT);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly filter = viewChild<ElementRef<HTMLInputElement>>('filter');

  /** Whether the panel is open (not drawn inline). */
  readonly open = signal(false);
  /** The option the keyboard is on, by its place in `options`; −1 for none. */
  readonly activeIndex = signal(-1);
  private readonly formDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** What is typed in the filter. */
  protected readonly query = signal('');

  protected readonly allOff = this.isDisabled;
  /** @internal */
  override readonly inactive = computed(() => this.allOff());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  /** The reason is said in the Naif tooltip of the trigger. */
  private readonly tipId = injectNaifTooltip(
    () => this.trigger().nativeElement,
    () => this.reason(),
    1,
  );
  protected readonly triggerDescribedBy = computed(
    () => [this.describedBy(), this.reason() ? this.tipId : ''].filter(Boolean).join(' ') || null,
  );

  /** The panel is showing: open, or drawn inline. */
  protected readonly expanded = computed(() => this.inline() || this.open());
  /** More than eight options: the panel gets a filter (spec §17). */
  protected readonly filterable = computed(() => this.options().length > 8);
  /** The chosen option, if the value matches one. */
  protected readonly chosen = computed(() => this.options().find((o) => this.isSelected(o.value)));
  protected readonly rows = computed(() =>
    naifOptionRows(this.options(), (option) => this.shows(option)),
  );
  /**
   * The places the keys reach: every shown option, a disabled one too — it
   * is never chosen, but it is read with its reason, as a disabled menu item
   * is (an unauthorised action is never hidden, spec §9).
   */
  private readonly reachable = computed(() =>
    this.options()
      .map((_, i) => i)
      .filter((i) => this.shows(this.options()[i])),
  );
  protected readonly activeId = computed(() =>
    this.activeIndex() >= 0 && this.reachable().includes(this.activeIndex())
      ? `${this.listId}-${this.activeIndex()}`
      : null,
  );
  protected readonly emptyLine = computed(() => {
    if (!this.options().length) return this.emptyText() ?? this.words.noOptions;
    if (this.query() && !this.reachable().length) return this.emptyText() ?? this.words.noMatch;
    return '';
  });
  protected readonly triggerLabel = computed(
    () => this.ariaLabel() || (this.field ? null : this.listLabel()) || null,
  );
  protected readonly shownListLabel = computed(
    () => this.listLabel() || this.field?.label() || this.ariaLabel() || null,
  );

  private layer: NaifLayer | null = null;
  private typed = '';
  private typedAt = 0;
  private onChange: (value: T | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /**
   * The trigger: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.trigger().nativeElement;
  }

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => {
      this.close(false);
      this.layer?.destroy();
    });
    // Made unavailable while open: close.
    effect(() => {
      if (this.allOff()) untracked(() => this.close(false));
    });
  }

  /** @internal */
  protected override standsAlone(): boolean {
    return !!this.triggerLabel() || super.standsAlone();
  }

  /** True when this value is the chosen one; a `null` value is chosen while the value is null. */
  isSelected(value: T): boolean {
    return naifSameValue(this.compareWith(), value, this.value());
  }

  /** True where the option may not be chosen. */
  protected off(option: NaifOption<T>): boolean {
    return naifOptionOff(option);
  }

  /** True when the filter lets this option through. */
  private shows(option: NaifOption<T>): boolean {
    const query = this.lower(this.query().trim());
    return !query || this.lower(option.label).includes(query);
  }

  /** Open the list, or close it. */
  toggle(): void {
    if (this.open()) this.close(true);
    else if (this.inline()) this.trigger().nativeElement.focus({ preventScroll: true });
    else this.openList();
  }

  /** Open the panel, on the chosen option unless told otherwise. */
  openList(start: 'chosen' | 'chosen-or-last' | 'first' | 'last' = 'chosen'): void {
    if (this.allOff()) return;
    if (!this.inline() && !this.open()) {
      this.query.set('');
      const panel = this.panel().nativeElement;
      this.layer ??= new NaifLayer(panel, {
        anchor: () => this.trigger().nativeElement,
        placement: { matchWidth: true },
        // The field's label presses the trigger: a press on it toggles, not dismisses.
        inside: () => this.labels(),
        // A press outside leaves focus where it lands; a scroll of the page
        // gives it back to the trigger if it was in the panel.
        dismiss: (reason) =>
          this.close(reason === 'scroll' && panel.contains(panel.ownerDocument.activeElement)),
      });
      this.open.set(true);
      this.layer.open();
      for (const label of this.labels()) label.addEventListener('mousedown', this.holdFocus);
    }
    this.activate(this.startIndex(start));
    // The focus moves, the page does not (§6).
    (this.filter()?.nativeElement ?? this.trigger().nativeElement).focus({ preventScroll: true });
  }

  /** Close the panel without choosing; `returnFocus` gives focus back to the trigger. */
  close(returnFocus = true): void {
    if (!this.open()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.layer?.close();
    for (const label of this.labels()) label.removeEventListener('mousedown', this.holdFocus);
    this.open.set(false);
    this.activeIndex.set(-1);
    this.query.set('');
  }

  /**
   * A press on an option chooses it, as UIStruct's select does: the
   * pointer's press (`mousedown`), or a click that came without one. One
   * listener for the list, read from the row's id.
   */
  protected pick(event: Event): void {
    const row = (event.target as Element).closest?.('[role="option"]');
    if (!row || !this.list().nativeElement.contains(row)) return;
    event.preventDefault();
    if (event.type === 'mousedown' && (event as MouseEvent).button !== 0) return;
    // The click after a press finds the choice made and the list closed.
    if (event.type === 'click' && !this.expanded()) return;
    this.choose(Number(row.id.slice(this.listId.length + 1)));
  }

  /** Choose the option at a place, as a press or Enter does: set the value and close. */
  private choose(index: number): void {
    const option = this.options()[index];
    if (!option || naifOptionOff(option) || this.allOff()) return;
    const value = option.value;
    if (!this.isSelected(value)) {
      this.value.set(value);
      this.onChange(value);
    }
    this.onTouched();
    this.activeIndex.set(index);
    this.close(true);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.allOff()) return;
    const open = this.expanded();
    const key = event.key;
    // A space inside a word being typed is part of the word.
    const typing = Date.now() - this.typedAt < TYPEAHEAD_MS && this.typed !== '';
    if (key === ' ' && typing) {
      event.preventDefault();
      if (!open) this.openList();
      this.typeahead(key);
      return;
    }
    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) this.openList();
        else if (!event.altKey) this.move(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) this.openList('chosen-or-last');
        else if (event.altKey) this.chooseActive();
        else this.move(-1);
        return;
      case 'Home':
      case 'End':
        event.preventDefault();
        if (!open) this.openList(key === 'Home' ? 'first' : 'last');
        else this.activate(this.startIndex(key === 'Home' ? 'first' : 'last'));
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!open) this.openList();
        else this.chooseActive();
        return;
      case 'Escape':
        if (!this.open()) return;
        event.preventDefault();
        // Used here: a dialog round the select must not close with the list.
        event.stopPropagation();
        this.close(true);
        return;
      case 'Tab':
        this.close(false);
        return;
    }
    if (this.printable(event)) {
      event.preventDefault();
      if (this.filterable() && !this.inline()) {
        this.openList();
        this.onFilter(key);
      } else {
        if (!open) this.openList();
        this.typeahead(key);
      }
    }
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!event.altKey) this.move(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (event.altKey) this.chooseActive();
        else this.move(-1);
        return;
      case 'Enter':
        event.preventDefault();
        this.chooseActive();
        return;
      case 'Escape':
        if (!this.open()) return;
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        return;
      case 'Tab':
        if (!this.open()) return;
        // Back to the trigger, and on from there: Shift+Tab stops on it.
        if (event.shiftKey) event.preventDefault();
        this.close(true);
        return;
    }
  }

  protected onFilter(text: string): void {
    this.query.set(text);
    this.activate(this.reachable()[0] ?? -1);
    afterNextRender(
      () => {
        this.list().nativeElement.scrollTop = 0;
        this.layer?.reposition();
      },
      { injector: this.injector },
    );
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    this.onTouched();
    // Focus gone to another control: close. Gone nowhere — a press on the
    // page, which the layer handles (the field's label counts as the
    // trigger), or the window left — the panel stays as it is.
    if (to) this.close(false);
  }

  /** The labels of the trigger — the field's. */
  private labels(): HTMLLabelElement[] {
    return [...(this.trigger().nativeElement.labels ?? [])];
  }

  /**
   * While open, a press on the label keeps focus where it is, so the press
   * reaches the trigger as one toggle instead of a blur that closes and a
   * click that opens again.
   */
  private readonly holdFocus = (event: Event): void => event.preventDefault();

  /** Enter, Space, Alt+↑: choose the active option. A disabled one stays as it is, open. */
  private chooseActive(): void {
    const active = this.activeIndex();
    if (this.reachable().includes(active)) {
      if (!naifOptionOff(this.options()[active])) this.choose(active);
    } else this.close(true);
  }

  private startIndex(start: NaifSelectStart): number {
    const reachable = this.reachable();
    const chosen = this.chosen();
    const at = chosen ? this.options().indexOf(chosen) : -1;
    if ((start === 'chosen' || start === 'chosen-or-last') && reachable.includes(at)) return at;
    if (start === 'last' || start === 'chosen-or-last') return reachable.at(-1) ?? -1;
    return reachable[0] ?? -1;
  }

  /** One step through the shown options, disabled ones included; stops at the ends. */
  private move(step: 1 | -1): void {
    const shown = this.reachable();
    const i = shown.indexOf(this.activeIndex());
    // Nothing active yet (an inline list, an emptied filter): start where it opens.
    if (i < 0) {
      this.activate(this.startIndex(step > 0 ? 'chosen' : 'chosen-or-last'));
      return;
    }
    const next = shown[i + step];
    if (next !== undefined) this.activate(next);
  }

  /** Jump to the first option that starts with what was typed; a repeated letter cycles. */
  private typeahead(char: string): void {
    const now = Date.now();
    this.typed = now - this.typedAt < TYPEAHEAD_MS ? this.typed + char : char;
    this.typedAt = now;
    const typed = this.lower(this.typed);
    const repeated = [...typed].every((c) => c === typed[0]);
    const needle = repeated ? typed[0] : typed;
    const reachable = this.reachable();
    const at = reachable.indexOf(this.activeIndex());
    const from = at >= 0 ? at + (needle.length === 1 ? 1 : 0) : 0;
    const ordered = [...reachable.slice(from), ...reachable.slice(0, from)];
    const match = ordered.find((i) => this.lower(this.options()[i].label).startsWith(needle));
    if (match !== undefined) this.activate(match);
  }

  private activate(index: number): void {
    this.activeIndex.set(index);
    if (index < 0) return;
    // Keep it in sight inside the list, never by scrolling the page (that
    // would close the panel).
    afterNextRender(
      () => {
        const list = this.list().nativeElement;
        const el = list.ownerDocument.getElementById(`${this.listId}-${index}`);
        if (!el) return;
        const pad = parseFloat(getComputedStyle(list).paddingTop) || 0;
        const top = el.offsetTop - pad;
        const bottom = el.offsetTop + el.offsetHeight + pad;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight)
          list.scrollTop = bottom - list.clientHeight;
      },
      { injector: this.injector },
    );
  }

  private printable(event: KeyboardEvent): boolean {
    return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
  }

  private lower(text: string): string {
    return text.toLocaleLowerCase(this.locale);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: T | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
