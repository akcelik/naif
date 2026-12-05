import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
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
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer, NaifPlacement } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';

/** One choice of a cascade: a leaf with a `value`, or a group with `children`. */
export interface NaifCascadeOption {
  label: string;
  value?: unknown;
  children?: readonly NaifCascadeOption[];
}

let next = 0;

/**
 * A leaf from nested groups, on a field's plate (UIStruct
 * `strct-cascade-select`, decision K-51): a port group under its virtual
 * switch, a host under its cluster. The trigger shows the chosen leaf's
 * words; its panel is a column of the groups, each group opening its own
 * column beside it — any depth, each a layer with its mat (spec §17).
 *
 *   <naif-field label="Port group">
 *     <naif-cascade-select [options]="switches" [(ngModel)]="portGroup" />
 *   </naif-field>
 *
 * The columns are menus: a group is a `menuitem` that opens a menu, a leaf
 * a `menuitemradio`, checked when chosen. Keys, as UIStruct had them: ↓,
 * Enter and Space open from the trigger, the focus on the first row; ↑ ↓
 * go round a column, Home and End to its ends, → (← right to left) opens a
 * group's column and goes into it, ← comes back, Enter and Space open a
 * group or choose a leaf, Esc closes and gives the focus back, Tab closes
 * and goes on. The pointer opens a group's column as it comes onto it.
 *
 * `disabled` with a `disabledReason` keeps the trigger focusable and
 * `aria-disabled`, says why in the Naif tooltip and does not open; `disabled`
 * alone, and a form's, use the native attribute (review R-37). A reason without
 * `disabled` says nothing (K-64).
 *
 * `inline` draws the columns open in place, the chosen leaf's way open —
 * documentation and tests.
 */
@Component({
  selector: 'naif-cascade-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifCascadeSelect) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifCascadeSelect), multi: true },
  ],
  template: `<button
      #trigger
      type="button"
      role="combobox"
      class="naif-cascade-select__trigger"
      aria-haspopup="menu"
      [attr.id]="id() || triggerId"
      [attr.aria-describedby]="triggerDescribedBy()"
      [attr.aria-disabled]="reason() ? 'true' : null"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="expanded() ? columnId(0) : null"
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
    >
      <span
        class="naif-cascade-select__value"
        [class.naif-cascade-select__value--placeholder]="!selectedLabel()"
        >{{ selectedLabel() || placeholder() || words.select }}</span
      >
      <naif-icon class="naif-cascade-select__chevron" name="chev-d" [size]="12" />
    </button>
    @if (expanded()) {
      <div
        class="naif-cascade-select__columns"
        [class.naif-cascade-select__columns--inline]="inline()"
      >
        @for (column of columns(); track $index; let level = $index) {
          <div
            #column
            class="naif-layer naif-cascade-select__column"
            role="menu"
            [id]="columnId(level)"
            [class.naif-layer--inline]="inline()"
            [class.naif-cascade-select__column--sub]="level > 0"
            [attr.hidden]="inline() ? null : ''"
            [attr.aria-labelledby]="
              level === 0 ? id() || triggerId : itemId(level - 1, trail()[level - 1])
            "
          >
            @for (option of column; track $index; let i = $index) {
              @if (option.children?.length) {
                <button
                  type="button"
                  role="menuitem"
                  class="naif-cascade-select__item"
                  aria-haspopup="menu"
                  [id]="itemId(level, i)"
                  [class.naif-cascade-select__item--open]="trail()[level] === i"
                  [attr.aria-expanded]="trail()[level] === i ? 'true' : 'false'"
                  [attr.aria-controls]="trail()[level] === i ? columnId(level + 1) : null"
                  [attr.tabindex]="activeAt(level) === i ? 0 : -1"
                  (click)="onItemClick(level, i)"
                  (mouseenter)="onHover(level, i)"
                  (keydown)="onKeydown($event, level)"
                >
                  <span class="naif-cascade-select__label">{{ option.label }}</span>
                  <naif-icon class="naif-cascade-select__more" name="chev-r" [size]="12" />
                </button>
              } @else {
                <button
                  type="button"
                  role="menuitemradio"
                  class="naif-cascade-select__item"
                  [id]="itemId(level, i)"
                  [class.naif-cascade-select__item--chosen]="isSelected(option)"
                  [attr.aria-checked]="isSelected(option) ? 'true' : 'false'"
                  [attr.tabindex]="activeAt(level) === i ? 0 : -1"
                  (click)="onItemClick(level, i)"
                  (mouseenter)="onHover(level, i)"
                  (keydown)="onKeydown($event, level)"
                >
                  <span class="naif-cascade-select__label">{{ option.label }}</span>
                  @if (isSelected(option)) {
                    <naif-icon class="naif-cascade-select__check" name="check" [size]="14" />
                  }
                </button>
              }
            } @empty {
              <p class="naif-cascade-select__empty">{{ emptyText() || words.noItems }}</p>
            }
          </div>
        }
      </div>
    }`,
  host: {
    class: 'naif-cascade-select',
    '[class.naif-cascade-select--open]': 'expanded()',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The trigger is the field's control: transparent and edgeless, the
         plate is its box (K-8); all of it opens the cascade. */
      .naif-cascade-select {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-cascade-select__trigger {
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
      .naif-cascade-select__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-cascade-select__trigger:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      .naif-cascade-select__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-cascade-select__value--placeholder,
      .naif-cascade-select__chevron {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      /* Open: the plate takes the focus tone, the chevron turns up (K-9). */
      .naif-field > .naif-field__plate:has(> .naif-cascade-select--open),
      .naif-field[data-naif-state~='open'] > .naif-field__plate:has(> .naif-cascade-select) {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-cascade-select--open .naif-cascade-select__chevron,
      [data-naif-state~='open'] .naif-cascade-select__chevron {
        transform: rotate(180deg);
      }

      /* A column: a menu's sheet; a group's column opens beside its row, one
         mat away, its first row level with the row (its padding risen). */
      .naif-cascade-select__column.naif-layer {
        min-width: var(--nf-menu-min-w);
        max-width: var(--nf-menu-max-w);
        max-height: var(--nf-listbox-max-h);
        padding: 4px 0;
        overflow-y: auto;
      }
      .naif-cascade-select__column--sub.naif-layer {
        margin-top: -4px;
      }
      .naif-cascade-select__columns--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
        display: flex;
        align-items: flex-start;
        gap: calc(var(--nf-overlay-mat) * 2);
      }
      .naif-cascade-select__columns--inline .naif-cascade-select__column--sub.naif-layer {
        margin-top: 0;
      }

      /* A row: the menu's item. The pointer tints it, and the group whose
         column is open; the keyboard turns the halo inward (K-14); the
         chosen leaf is 500 with a check, as a chosen option is. */
      .naif-cascade-select__item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        height: var(--nf-menu-item-h);
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-primary);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        text-align: start;
        white-space: nowrap;
        cursor: pointer;
      }
      .naif-cascade-select__item:is(:hover, [data-naif-state~='hover']),
      .naif-cascade-select__item--open {
        background: var(--nf-surface-hover);
      }
      .naif-cascade-select__item:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-cascade-select__item--chosen {
        font-weight: 500;
      }
      .naif-cascade-select__label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-cascade-select__more {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-cascade-select__more:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-cascade-select__empty {
        margin: 0;
        padding: 0 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        line-height: var(--nf-menu-item-h);
        color: var(--nf-text-tertiary);
      }

      @media (forced-colors: active) {
        .naif-cascade-select__item:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-cascade-select__item:is(:hover, [data-naif-state~='hover']),
        .naif-cascade-select__item--open {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-cascade-select__item:is(
            :hover,
            [data-naif-state~='hover'],
            .naif-cascade-select__item--open
          )
          > .naif-icon {
          color: HighlightText;
        }
      }
    `,
  ],
})
export class NaifCascadeSelect extends NaifFieldControl implements ControlValueAccessor {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-cascade-select-${next++}`;
  protected readonly triggerId = `${this.uid}-trigger`;

  /** @internal */
  readonly kind = 'combobox' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** The choices: leaves, and groups of them, any depth. */
  readonly options = input<readonly NaifCascadeOption[]>([]);
  /** The trigger's words while nothing is chosen; empty: the words' ("Select…"). */
  readonly placeholder = input('');
  /** The column's line when there is nothing to choose; empty: the words' ("No items"). */
  readonly emptyText = input('');
  /** Unavailable: the trigger is natively disabled. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Network Admin role"), said while
   * `disabled`: the trigger stays focusable and `aria-disabled`, the Naif
   * tooltip says why, it does not open (review R-37). A reason alone never
   * disables (K-64).
   */
  readonly disabledReason = input('');
  /** How a value is matched to a leaf's; `===` by default (objects: compare ids). */
  readonly compareWith = input<(a: unknown, b: unknown) => boolean>((a, b) => a === b);
  /** Draw the columns open in place, the chosen leaf's way open — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The chosen leaf's value; null for none. */
  readonly value = signal<unknown>(null);
  private readonly opened = signal(false);
  /** The cascade is open. */
  readonly open = this.opened.asReadonly();
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  /** Plain `disabled`, or a form's: the native attribute. A reason keeps the focus. */
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  protected readonly expanded = computed(() => this.inline() || this.opened());

  /** The open groups, one index a column: column k+1 is the children of trail[k]. */
  protected readonly trail = signal<number[]>([]);
  /** The keyboard's row in each column. */
  private readonly active = signal<number[]>([]);
  protected readonly columns = computed(() => {
    const out: (readonly NaifCascadeOption[])[] = [this.options()];
    for (const at of this.trail()) {
      const children = out[out.length - 1][at]?.children;
      if (!children?.length) break;
      out.push(children);
    }
    return out;
  });
  protected readonly selectedLabel = computed(
    () => this.pathTo(this.options(), this.value())?.at(-1)?.option.label ?? '',
  );

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  /** The reason is said in the Naif tooltip of the trigger. */
  private readonly tipId = injectNaifTooltip(
    () => this.trigger().nativeElement,
    () => this.reason(),
    1,
  );
  protected readonly triggerDescribedBy = computed(
    () => [this.describedBy(), this.reason() ? this.tipId : ''].filter(Boolean).join(' ') || null,
  );
  private readonly columnEls = viewChildren<ElementRef<HTMLElement>>('column');
  private layers: NaifLayer[] = [];
  /** What each layer was last placed beside: a layer is placed again only when that changes. */
  private placedBy: (Element | null)[] = [];
  /** The mat's width for this opening, `--nf-overlay-mat`. */
  private mat: number | null = null;

  private onChange: (value: unknown) => void = () => undefined;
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
    inject(DestroyRef).onDestroy(() => this.dropLayers(0));
    afterNextRender(() => {
      if (!this.inline()) return;
      const path = this.pathTo(this.options(), this.value());
      if (path) this.trail.set(path.slice(0, -1).map((step) => step.index));
    });
  }

  protected columnId(level: number): string {
    return `${this.uid}-column-${level}`;
  }

  protected itemId(level: number, index: number | undefined): string {
    return `${this.uid}-item-${level}-${index ?? 0}`;
  }

  protected activeAt(level: number): number {
    return this.active()[level] ?? 0;
  }

  /** True when this leaf holds the value. */
  protected isSelected(option: NaifCascadeOption): boolean {
    return (
      !option.children?.length &&
      option.value !== undefined &&
      this.value() !== null &&
      this.compareWith()(option.value, this.value())
    );
  }

  /** Open the cascade, or put it away. */
  toggle(): void {
    if (this.isDisabled() || this.inline()) return;
    if (this.opened()) this.close();
    else this.show();
  }

  /** Put the cascade away; `returnFocus` gives the focus back to the trigger. */
  close(returnFocus = true): void {
    if (!this.opened()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.dropLayers(0);
    this.trail.set([]);
    this.active.set([]);
    this.opened.set(false);
  }

  /** Choose a leaf's value, as a press on it does: set it and close. */
  pick(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
    this.close();
  }

  private show(): void {
    // Read once an opening: the theme may have changed since the last.
    this.mat = null;
    this.trail.set([]);
    this.active.set([0]);
    this.opened.set(true);
    this.afterRender(() => {
      this.syncLayers();
      this.focusItem(0, 0);
    });
  }

  // ── the columns' layers ──

  /** Each column drawn has its layer, beside what opened it; the rest are let go. */
  private syncLayers(): void {
    if (this.inline() || !this.opened()) return;
    const els = this.columnEls().map((ref) => ref.nativeElement);
    this.dropLayers(els.length);
    els.forEach((el, level) => {
      let layer = this.layers[level];
      if (!layer || layer.panel !== el) {
        layer?.close();
        layer = this.layers[level] = new NaifLayer(el, {
          anchor: () =>
            level === 0
              ? this.trigger().nativeElement
              : this.doc.getElementById(this.itemId(level - 1, this.trail()[level - 1])),
          placement: this.placementOf(level),
          dismiss: (reason) =>
            this.close(reason === 'scroll' && this.columnsHold(this.doc.activeElement)),
          inside: () => this.columnEls().map((ref) => ref.nativeElement),
        });
      }
      const anchor =
        level === 0
          ? this.trigger().nativeElement
          : this.doc.getElementById(this.itemId(level - 1, this.trail()[level - 1]));
      if (!layer.isOpen || this.placedBy[level] !== anchor) {
        layer.open();
        this.placedBy[level] = anchor;
      }
    });
  }

  private placementOf(level: number): NaifPlacement {
    return level === 0
      ? { side: 'below', align: 'start' }
      : { side: 'after', align: 'start', offset: this.matWidth() };
  }

  private dropLayers(from: number): void {
    for (const layer of this.layers.slice(from)) layer.close();
    this.layers.length = Math.min(this.layers.length, from);
    this.placedBy.length = Math.min(this.placedBy.length, from);
  }

  private columnsHold(node: Node | null): boolean {
    return !!node && this.columnEls().some((ref) => ref.nativeElement.contains(node));
  }

  /** The width of the mat, `--nf-overlay-mat`; 6 px without a theme. */
  private matWidth(): number {
    if (this.mat !== null) return this.mat;
    const view = this.doc.defaultView;
    const raw = view
      ? view.getComputedStyle(this.trigger().nativeElement).getPropertyValue('--nf-overlay-mat')
      : '';
    const px = parseFloat(raw);
    return (this.mat = Number.isFinite(px) ? px : 6);
  }

  // ── the keys and the pointer ──

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      // The native click must not toggle it straight back.
      event.preventDefault();
      if (!this.opened()) this.show();
    } else if (event.key === 'Escape' && this.opened()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  protected onKeydown(event: KeyboardEvent, level: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const column = this.columns()[level] ?? [];
    const at = this.activeAt(level);
    const option = column[at];
    // The writing direction is read only for the keys it turns round.
    const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const rtl =
      sideways &&
      this.doc.defaultView?.getComputedStyle(this.trigger().nativeElement).direction === 'rtl';
    const into = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!column.length) break;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.cut(level);
        this.focusItem(level, (at + step + column.length) % column.length);
        break;
      }
      case 'Home':
        this.cut(level);
        this.focusItem(level, 0);
        break;
      case 'End':
        this.cut(level);
        this.focusItem(level, column.length - 1);
        break;
      case into:
        if (!option?.children?.length) return;
        this.openGroup(level, at, true);
        break;
      case back:
        if (this.trail().length > level) this.cut(level);
        else if (level > 0) {
          this.cut(level - 1);
          this.focusItem(level - 1, this.activeAt(level - 1));
        } else return;
        break;
      case 'Enter':
      case ' ':
        if (option?.children?.length) this.openGroup(level, at, true);
        else if (option) this.pick(option.value);
        break;
      case 'Escape':
        if (!this.opened()) return;
        // Consumed: a dialog round the field stays open.
        event.stopPropagation();
        this.close();
        break;
      case 'Tab':
        // Back to the trigger, and on from there: Shift+Tab stops on it.
        if (event.shiftKey) event.preventDefault();
        this.close();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  protected onItemClick(level: number, index: number): void {
    const option = this.columns()[level]?.[index];
    if (!option) return;
    if (option.children?.length) {
      // A group's row opens or closes its column; the focus stays on the row.
      if (this.trail()[level] === index) this.cut(level);
      else this.openGroup(level, index, false);
      this.focusItem(level, index);
    } else this.pick(option.value);
  }

  /** The pointer on a row: a group shows its column, a leaf puts deeper ones away. */
  protected onHover(level: number, index: number): void {
    if (!this.opened() && !this.inline()) return;
    this.setActive(level, index);
    const option = this.columns()[level]?.[index];
    if (option?.children?.length) {
      if (this.trail()[level] !== index) this.openGroup(level, index, false);
    } else this.cut(level);
  }

  /** Open a group's column beside its row; `focus` goes into it (the keys). */
  private openGroup(level: number, index: number, focus: boolean): void {
    this.trail.set([...this.trail().slice(0, level), index]);
    this.setActive(level, index);
    this.active.set([...this.active().slice(0, level + 1), 0]);
    this.afterRender(() => {
      this.syncLayers();
      if (focus) this.focusItem(level + 1, 0);
    });
  }

  /** Close the columns after `level`. */
  private cut(level: number): void {
    if (this.trail().length <= level) return;
    this.trail.set(this.trail().slice(0, level));
    this.active.set(this.active().slice(0, level + 1));
    this.afterRender(() => this.syncLayers());
  }

  private setActive(level: number, index: number): void {
    const active = [...this.active()];
    active[level] = index;
    this.active.set(active);
  }

  private focusItem(level: number, index: number): void {
    this.setActive(level, index);
    this.afterRender(() =>
      this.doc.getElementById(this.itemId(level, index))?.focus({ preventScroll: true }),
    );
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    this.onTouched();
    if (to) this.close(false);
  }

  private afterRender(fn: () => void): void {
    afterNextRender(fn, { injector: this.injector });
  }

  /** The way to the leaf holding `value`: each step's option and its index. */
  private pathTo(
    options: readonly NaifCascadeOption[],
    value: unknown,
  ): { option: NaifCascadeOption; index: number }[] | null {
    if (value === null || value === undefined) return null;
    for (const [index, option] of options.entries()) {
      if (option.children?.length) {
        const below = this.pathTo(option.children, value);
        if (below) return [{ option, index }, ...below];
      } else if (option.value !== undefined && this.compareWith()(option.value, value)) {
        return [{ option, index }];
      }
    }
    return null;
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
