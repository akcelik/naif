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
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextCombobox = 0;
let nextOption = 0;

/** Where the list starts when it opens: on the chosen option, else the first or the last. */
type NaifStart = 'chosen' | 'chosen-or-last' | 'first' | 'last';

/** Type-ahead forgets what was typed after this long, in ms. */
const TYPEAHEAD_MS = 500;

/**
 * One choice in a `naif-combobox`: its value, its words as the content.
 *
 *   <naif-option value="least">Least-loaded node</naif-option>
 *   <naif-option value="none" disabled disabledReason="locked by policy">Do not move</naif-option>
 *
 * A disabled option is not hidden (CLAUDE.md): it stays in the list,
 * `aria-disabled`, in the disabled ink, and says why on the right. The
 * arrows reach it, so its reason is read, but neither a press nor Enter
 * chooses it — as a disabled menu item.
 *
 * The trigger, the filter and type-ahead read the option's text. Give
 * `label` when the content is more than plain words, or changes after the
 * list is first drawn.
 *
 * `data-naif-state="hover|active"` shows a state without the pointer or the
 * keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'naif-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<span class="naif-option__label"><ng-content /></span>
    @if (disabledReason()) {
      <span class="naif-option__reason">{{ disabledReason() }}</span>
    }
    @if (selected()) {
      <naif-icon class="naif-option__check" name="check" [size]="14" />
    }`,
  host: {
    class: 'naif-option',
    role: 'option',
    '[id]': 'id',
    '[attr.aria-selected]': 'selected() ? "true" : "false"',
    '[attr.aria-disabled]': 'unavailable() ? "true" : null',
    '[class.naif-option--selected]': 'selected()',
    '[class.naif-option--active]': 'active()',
    '[hidden]': '!shown()',
    '(click)': 'press()',
  },
})
export class NaifOption<T = unknown> {
  private readonly combobox = inject(NaifCombobox) as NaifCombobox<T>;
  /**
   * The option's element, `role="option"`.
   * @internal
   */
  readonly element: HTMLElement = inject(ElementRef).nativeElement;
  /**
   * Its id, which the combobox names in `aria-activedescendant`.
   * @internal
   */
  readonly id = `naif-option-${nextOption++}`;

  /** What choosing this option sets the combobox's value to. */
  readonly value = input.required<T>();
  /** The words the trigger shows, the filter and type-ahead read; the option's text by default. */
  readonly label = input('');
  /** Unavailable: `aria-disabled`, reached by the arrows and read, never chosen. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable, shown on the right ("locked by policy"). A reason
   * makes the option unavailable by itself (review R-37).
   */
  readonly disabledReason = input('');
  /**
   * Unavailable: disabled, or given a reason.
   * @internal
   */
  readonly unavailable = computed(() => this.disabled() || !!this.disabledReason());

  protected readonly selected = computed(() => this.combobox.isSelected(this));
  protected readonly active = computed(() => this.combobox.activeOption() === this);
  protected readonly shown = computed(() => this.combobox.shows(this));

  /**
   * The option's words: `label`, else its text without the reason.
   * @internal
   */
  text(): string {
    const words = this.element.querySelector(':scope > .naif-option__label')?.textContent;
    return this.label() || (words ?? '').trim();
  }

  protected press(): void {
    this.combobox.choose(this);
  }
}

/**
 * A select with Naif's own panel (spec §17, decisions K-8 and K-9): a
 * select-only combobox. The trigger is a native button on a field's plate,
 * the field's size, with the chosen option's words and a 12px chevron; the
 * panel is a layer — a sheet with its mat, no edge — opened 6px below at
 * least the trigger's width, turned above at the bottom of the screen. While
 * it is open the plate takes the focus tone and the chevron turns up.
 *
 *   <naif-field label="On owner failure">
 *     <naif-combobox [(value)]="policy" placeholder="Choose a policy">
 *       <naif-option value="preferred">Move to preferred owner</naif-option>
 *       <naif-option value="least">Least-loaded node</naif-option>
 *       <naif-option value="none" disabled disabledReason="locked by policy">
 *         Do not move
 *       </naif-option>
 *     </naif-combobox>
 *   </naif-field>
 *
 *   <naif-combobox [formControl]="node"> … </naif-combobox>
 *
 * The native `select[naif-select]` stays the simpler choice where the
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
  selector: 'naif-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifCombobox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifCombobox), multi: true },
  ],
  template: `<button
      #trigger
      type="button"
      role="combobox"
      class="naif-combobox__trigger"
      aria-haspopup="listbox"
      [attr.id]="id() || null"
      [attr.aria-describedby]="triggerDescribedBy()"
      [attr.aria-disabled]="disabledReason() ? 'true' : null"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="
        expanded() && !filterable() ? (activeOption()?.id ?? null) : null
      "
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
      (keyup.space)="$event.preventDefault()"
    >
      <span class="naif-combobox__value" [class.naif-combobox__value--placeholder]="!chosen()">{{
        chosen()?.text() || placeholder() || words.select
      }}</span>
      <naif-icon class="naif-combobox__chevron" name="chev-d" [size]="12" />
    </button>
    <div
      #panel
      class="naif-layer naif-combobox__panel"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
    >
      <div class="naif-combobox__sheet">
        @if (filterable()) {
          <div class="naif-combobox__filter">
            <naif-icon class="naif-combobox__filter-icon" name="search" [size]="14" />
            <input
              #filter
              class="naif-combobox__filter-input"
              type="text"
              autocomplete="off"
              spellcheck="false"
              [attr.aria-label]="filterLabel() || words.filter"
              [placeholder]="filterLabel() || words.filter"
              [attr.aria-controls]="listId"
              [attr.aria-activedescendant]="activeOption()?.id ?? null"
              [value]="query()"
              (input)="onFilter(filter.value)"
              (keydown)="onFilterKeydown($event)"
            />
          </div>
        }
        <div
          #list
          class="naif-combobox__list"
          role="listbox"
          tabindex="-1"
          [id]="listId"
          [attr.aria-label]="listLabel()"
          (mousedown)="$event.preventDefault()"
        >
          <ng-content />
        </div>
        <p class="naif-combobox__empty" aria-live="polite">
          @if (noMatch()) {
            {{ noMatchText() || words.noMatch }}
          }
        </p>
      </div>
    </div>`,
  host: {
    class: 'naif-combobox',
    '[class.naif-combobox--open]': 'expanded()',
    '[class.naif-combobox--inline]': 'inline()',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The trigger is the field's control: transparent and edgeless, the
         plate is its box (K-8). It spans the whole plate, so all of it opens
         the list. */
      .naif-combobox {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-combobox__trigger {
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
      .naif-combobox__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-combobox__trigger:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      .naif-combobox__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* The placeholder and the chevron share the field's quiet ink: tertiary
         at rest, a step darker on the deeper tones. */
      .naif-combobox__value--placeholder,
      .naif-combobox__chevron {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }

      /* Open: no edge (K-9) — the plate takes the focus tone and the chevron
         turns up, at once. */
      .naif-field > .naif-field__plate:has(> .naif-combobox--open),
      .naif-field[data-naif-state~='open'] > .naif-field__plate {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-combobox--open .naif-combobox__chevron,
      [data-naif-state~='open'] .naif-combobox__chevron {
        transform: rotate(180deg);
      }

      /* The panel: a layer at least the trigger's width; the list scrolls
         past 320px, with the filter held above it. */
      .naif-combobox__sheet {
        display: flex;
        flex-direction: column;
        max-height: var(--nf-listbox-max-h);
      }
      .naif-combobox__list {
        position: relative;
        flex: 0 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 4px 0;
      }
      .naif-combobox__list:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-combobox__panel.naif-layer--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
        min-width: 100%;
      }

      /* The filter: a felt plate at the top of the panel, like the search
         field — tone for hover and for focus, no line. Set 4px in, so its
         focus tone stands apart from the open trigger's; its words line up
         with the options'. */
      .naif-combobox__filter {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
        height: var(--nf-control-m);
        margin: 4px 4px 0;
        padding: 0 8px;
        background: var(--nf-fill-plate);
        transition: background-color var(--nf-motion-hover);
        --naif-combobox-quiet: var(--nf-text-tertiary);
      }
      .naif-combobox__filter:hover {
        background: var(--nf-fill-plate-hover);
        --naif-combobox-quiet: var(--nf-text-secondary);
      }
      .naif-combobox__filter:focus-within {
        background: var(--nf-fill-accent-plate-hover);
        --naif-combobox-quiet: var(--nf-text-secondary);
      }
      .naif-combobox__filter-icon {
        color: var(--naif-combobox-quiet);
      }
      .naif-combobox__filter-input {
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
      .naif-combobox__filter-input:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-combobox__filter-input::placeholder {
        color: var(--naif-combobox-quiet);
        opacity: 1;
      }
      .naif-combobox__empty {
        margin: 0;
        padding: 0 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        line-height: var(--nf-menu-item-h);
        color: var(--nf-text-tertiary);
      }

      /* An option: 32px, 0 12, the menu's words. Hover is the row tone, the
         keyboard's place a 1px accent line inside (as a tree row); the
         chosen one is 500 with a check on the right. */
      .naif-option {
        display: flex;
        align-items: center;
        gap: 10px;
        height: var(--nf-menu-item-h);
        padding: 0 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
        white-space: nowrap;
        cursor: pointer;
      }
      .naif-option[hidden] {
        display: none;
      }
      .naif-option__label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-option:not([aria-disabled='true']):is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      /* :has(:focus), not :focus-within — focus inside the open panel (the
         filter) does not reach the host through the top layer. The active
         option is the soft halo turned inward, no line (K-14). */
      .naif-combobox:has(:focus) .naif-option--active,
      .naif-option[data-naif-state~='active'] {
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-option--selected {
        font-weight: 500;
      }
      .naif-option__check {
        flex: none;
      }
      .naif-option[aria-disabled='true'] {
        color: var(--nf-text-disabled);
        cursor: not-allowed;
      }
      .naif-option__reason {
        flex: none;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }

      /* Forced colours: the keyboard's halo becomes an outline, the filter
         keeps an edge and takes the highlight in focus, a disabled option
         the grey text. The trigger's edge is the field's. */
      @media (forced-colors: active) {
        .naif-combobox:has(:focus) .naif-option--active,
        .naif-option[data-naif-state~='active'] {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-option:not([aria-disabled='true']):is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
          outline-color: HighlightText;
          box-shadow: none;
        }
        .naif-combobox__filter {
          border: 1px solid CanvasText;
        }
        .naif-combobox__filter:focus-within {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
        .naif-option[aria-disabled='true'],
        .naif-option__reason {
          color: GrayText;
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
   * The listbox's id: the trigger's and the filter's `aria-controls`.
   * @internal
   */
  readonly listId = `${this.uid}-listbox`;
  /** @internal */
  readonly kind = 'combobox' as const;
  /** The field's id, describedby and invalid go on the trigger, not on this host. */
  protected override readonly wiresHost = false;

  /** Two-way: `[(value)]`; the chosen option's value, `null` for none. */
  readonly value = model<T | null>(null);
  /** The trigger's words while nothing is chosen. */
  readonly placeholder = input('');
  /** Unavailable: the trigger is natively disabled. Forms set it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Unavailable and why ("Requires Storage Admin role"): the trigger stays
   * focusable and `aria-disabled`, the Naif tooltip says why, it does not
   * open (review R-37).
   */
  readonly disabledReason = input('');
  /** How a value is matched to an option's; `===` by default (objects: compare ids). */
  readonly compareWith = input<(option: T, value: T) => boolean>((a, b) => a === b);
  /** The filter's accessible name and placeholder. */
  readonly filterLabel = input('');
  /** The line shown when the filter matches nothing. */
  readonly noMatchText = input('');
  protected readonly words = inject(NAIF_TEXT);
  /** Draw the panel open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /**
   * The options, in order.
   * @internal
   */
  readonly options = contentChildren<NaifOption<T>>(NaifOption, { descendants: true });

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly filter = viewChild<ElementRef<HTMLInputElement>>('filter');

  private readonly opened = signal(false);
  private readonly formDisabled = signal(false);
  /**
   * The option the keyboard is on, named by `aria-activedescendant`.
   * @internal
   */
  readonly activeOption = signal<NaifOption<T> | null>(null);
  /** What is typed in the filter. */
  protected readonly query = signal('');

  protected readonly off = computed(
    () => this.disabled() || this.formDisabled() || !!this.disabledReason(),
  );
  /** @internal */
  override readonly inactive = computed(() => this.off());
  protected readonly nativeOff = computed(
    () => (this.disabled() || this.formDisabled()) && !this.disabledReason(),
  );
  /** The reason is said in the Naif tooltip of the trigger. */
  private readonly tipId = injectNaifTooltip(
    () => this.trigger().nativeElement,
    () => this.disabledReason(),
    1,
  );
  protected readonly triggerDescribedBy = computed(
    () =>
      [this.describedBy(), this.disabledReason() ? this.tipId : ''].filter(Boolean).join(' ') ||
      null,
  );
  /** The panel is showing: open, or drawn inline. */
  protected readonly expanded = computed(() => this.inline() || this.opened());
  /** More than eight options: the panel gets a filter (spec §17). */
  protected readonly filterable = computed(() => this.options().length > 8);
  /** The chosen option, if the value matches one. */
  protected readonly chosen = computed(() => this.options().find((o) => this.isSelected(o)));
  /**
   * The options the keys reach: every shown one, a disabled one too — it is
   * never chosen, but it is read with its reason, as a disabled menu item
   * is (an unauthorised action is never hidden, spec §9).
   */
  private readonly reachable = computed(() => this.options().filter((o) => this.shows(o)));
  protected readonly noMatch = computed(
    () => !!this.query() && !this.options().some((o) => this.shows(o)),
  );
  protected readonly listLabel = computed(() => this.field?.label() || null);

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
      if (this.off()) untracked(() => this.close(false));
    });
  }

  /**
   * True when this option holds the value.
   * @internal
   */
  isSelected(option: NaifOption<T>): boolean {
    const value = this.value();
    return value !== null && value !== undefined && this.compareWith()(option.value(), value);
  }

  /**
   * True when the filter lets this option through.
   * @internal
   */
  shows(option: NaifOption<T>): boolean {
    const query = this.lower(this.query().trim());
    return !query || this.lower(option.text()).includes(query);
  }

  /** Open the panel. */
  open(start: NaifStart = 'chosen'): void {
    if (this.off()) return;
    if (!this.inline() && !this.opened()) {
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
      this.opened.set(true);
      this.layer.open();
      for (const label of this.labels()) label.addEventListener('mousedown', this.holdFocus);
    }
    this.activate(this.startOption(start));
    // The focus moves, the page does not (§6).
    (this.filter()?.nativeElement ?? this.trigger().nativeElement).focus({ preventScroll: true });
  }

  /** Close the panel without choosing; `returnFocus` gives focus back to the trigger. */
  close(returnFocus = true): void {
    if (!this.opened()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.layer?.close();
    for (const label of this.labels()) label.removeEventListener('mousedown', this.holdFocus);
    this.opened.set(false);
    this.activeOption.set(null);
    this.query.set('');
  }

  /**
   * Choose an option, as a press or Enter does: set the value and close.
   * @internal
   */
  choose(option: NaifOption<T>): void {
    if (option.unavailable() || this.off()) return;
    const value = option.value();
    const current = this.value();
    if (current === null || current === undefined || !this.compareWith()(value, current)) {
      this.value.set(value);
      this.onChange(value);
    }
    this.activeOption.set(option);
    this.close(true);
  }

  protected toggle(): void {
    if (this.opened()) this.close(true);
    else if (this.inline()) this.trigger().nativeElement.focus({ preventScroll: true });
    else this.open();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.off()) return;
    const open = this.expanded();
    const key = event.key;
    // A space inside a word being typed is part of the word.
    const typing = Date.now() - this.typedAt < TYPEAHEAD_MS && this.typed !== '';
    if (key === ' ' && typing) {
      event.preventDefault();
      if (!open) this.open();
      this.typeahead(key);
      return;
    }
    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) this.open();
        else if (!event.altKey) this.move(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) this.open('chosen-or-last');
        else if (event.altKey) this.chooseActive();
        else this.move(-1);
        return;
      case 'Home':
      case 'End':
        event.preventDefault();
        if (!open) this.open(key === 'Home' ? 'first' : 'last');
        else this.activate(this.startOption(key === 'Home' ? 'first' : 'last'));
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!open) this.open();
        else this.chooseActive();
        return;
      case 'Escape':
        if (!this.opened()) return;
        event.preventDefault();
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
        this.open();
        this.onFilter(key);
      } else {
        if (!open) this.open();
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
        if (!this.opened()) return;
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        return;
      case 'Tab':
        if (!this.opened()) return;
        // Back to the trigger, and on from there: Shift+Tab stops on it.
        if (event.shiftKey) event.preventDefault();
        this.close(true);
        return;
    }
  }

  protected onFilter(text: string): void {
    this.query.set(text);
    this.activate(this.reachable()[0] ?? null);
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
    const active = this.activeOption();
    if (active && this.shows(active)) {
      if (!active.unavailable()) this.choose(active);
    } else this.close(true);
  }

  private startOption(start: NaifStart): NaifOption<T> | null {
    const reachable = this.reachable();
    const chosen = this.chosen();
    if ((start === 'chosen' || start === 'chosen-or-last') && chosen && reachable.includes(chosen))
      return chosen;
    if (start === 'last' || start === 'chosen-or-last') return reachable.at(-1) ?? null;
    return reachable[0] ?? null;
  }

  /** One step through the shown options, disabled ones included; stops at the ends. */
  private move(step: 1 | -1): void {
    const shown = this.reachable();
    const active = this.activeOption();
    const i = active ? shown.indexOf(active) : -1;
    // Nothing active yet (an inline list, an emptied filter): start where it opens.
    if (i < 0) {
      this.activate(this.startOption(step > 0 ? 'chosen' : 'chosen-or-last'));
      return;
    }
    const next = shown[i + step];
    if (next) this.activate(next);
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
    const active = this.activeOption();
    const from = active ? reachable.indexOf(active) + (needle.length === 1 ? 1 : 0) : 0;
    const ordered = [...reachable.slice(from), ...reachable.slice(0, from)];
    const match = ordered.find((o) => this.lower(o.text()).startsWith(needle));
    if (match) this.activate(match);
  }

  private activate(option: NaifOption<T> | null): void {
    this.activeOption.set(option);
    if (!option) return;
    // Keep it in sight inside the list, never by scrolling the page (that
    // would close the panel).
    afterNextRender(
      () => {
        const list = this.list().nativeElement;
        const el = option.element;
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

  writeValue(value: T | null): void {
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
