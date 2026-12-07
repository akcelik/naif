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
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES, type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';

/** One choice of a cascade: a leaf with a `value`, or a group with `children`. */
export interface NaifCascadeOption {
  label: string;
  value?: unknown;
  children?: readonly NaifCascadeOption[];
}

/**
 * What a cascade's columns ask of the control that holds them (UIStruct
 * `StrctCascadeHost`). `naif-cascade-select` is one; a page that draws
 * `naif-cascade-column`s itself provides its own:
 *
 *   providers: [{ provide: NaifCascadeHost, useExisting: PortGroupPicker }]
 */
export abstract class NaifCascadeHost {
  /** A leaf was chosen: take its value, and put the columns away. */
  abstract pick(value: unknown): void;
  /** Whether a leaf's value is the one chosen: its row is checked. */
  abstract isSelected(value: unknown): boolean;
}

let next = 0;

/** The look of a cascade's columns: a menu's sheet and rows (spec §17). */
const CASCADE_COLUMN_STYLES = `
  /* A column: a menu's sheet; a group's column opens beside its row, one
     mat away, its first row level with the row (its padding risen). */
  .naif-cascade-column.naif-layer {
    display: block;
    min-width: var(--nf-menu-min-w);
    max-width: var(--nf-menu-max-w);
    max-height: var(--nf-listbox-max-h);
    padding: 4px 0;
    overflow-y: auto;
  }
  .naif-cascade-column--sub.naif-layer {
    margin-top: -4px;
  }
  /* Drawn in place (documentation): nothing scrolls, so the column beside
     shows; it stands two mats after its column, level with its top. */
  .naif-cascade-column.naif-layer--inline {
    max-height: none;
    overflow: visible;
  }
  .naif-cascade-column--sub.naif-layer--inline {
    position: absolute;
    top: 0;
    inset-inline-start: calc(100% + var(--nf-overlay-mat) * 2);
    margin-top: 0;
  }

  /* A row: the menu's item. The pointer tints it, and the group whose
     column is open; the keyboard turns the halo inward (K-14); the
     chosen leaf is 500 with a check, as a chosen option is. */
  .naif-cascade-column__item {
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
  .naif-cascade-column__item:is(:hover, [data-naif-state~='hover']),
  .naif-cascade-column__item--open {
    background: var(--nf-surface-hover);
  }
  .naif-cascade-column__item:is(:focus-visible, [data-naif-state~='focus']) {
    outline: 1px solid transparent;
    outline-offset: -1px;
    box-shadow: var(--nf-focus-halo-inset);
  }
  .naif-cascade-column__item--chosen {
    font-weight: 500;
  }
  .naif-cascade-column__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .naif-cascade-column__more {
    flex: none;
    color: var(--nf-text-tertiary);
  }
  .naif-cascade-column__more:dir(rtl) {
    transform: scaleX(-1);
  }
  .naif-cascade-column__empty {
    margin: 0;
    padding: 0 12px;
    font: var(--nf-type-control);
    font-weight: 400;
    line-height: var(--nf-menu-item-h);
    color: var(--nf-text-tertiary);
  }

  @media (forced-colors: active) {
    .naif-cascade-column__item:is(:focus-visible, [data-naif-state~='focus']) {
      outline: 1px solid Highlight;
      outline-offset: -1px;
    }
    .naif-cascade-column__item:is(:hover, [data-naif-state~='hover']),
    .naif-cascade-column__item--open {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }
    .naif-cascade-column__item:is(
        :hover,
        [data-naif-state~='hover'],
        .naif-cascade-column__item--open
      )
      > .naif-icon {
      color: HighlightText;
    }
  }
`;

/**
 * One column of a cascade (UIStruct `strct-cascade-column`): its rows, and
 * beside the open group's row the column of that group — any depth. A
 * `naif-cascade-select` draws them; a page may too, under a
 * `NaifCascadeHost` of its own, placed with `[naifOverlay]`:
 *
 *   <naif-cascade-column [naifOverlay]="button" [items]="switches" (closed)="open.set(false)" />
 *
 * The column is a menu, the sheet of a layer: a group is a `menuitem` that
 * opens a menu, a leaf a `menuitemradio`, checked when its host says it is
 * chosen. ↑ ↓ go round, Home and End to the ends, → (← right to left)
 * opens a group's column and goes into it, ← closes it again — and in a
 * `submenu` column asks its parent to put it away (`back`) — Enter and Space
 * open a group or choose a leaf, Esc and Tab close the whole cascade
 * (`closed`). The pointer opens a group's column as it comes onto it, and
 * a press on a group opens or closes it. A group's column is a layer of its
 * own, beside its row; `focusOnOpen` puts the focus on its first row as it
 * opens — the keys' way in.
 */
@Component({
  selector: 'naif-cascade-column',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, forwardRef(() => NaifCascadeColumn)],
  template: `@for (option of items(); track $index; let i = $index) {
      @if (option.children?.length) {
        <button
          type="button"
          role="menuitem"
          class="naif-cascade-column__item"
          aria-haspopup="menu"
          [id]="rowId(i)"
          [class.naif-cascade-column__item--open]="openAt() === i"
          [attr.aria-expanded]="openAt() === i ? 'true' : 'false'"
          [attr.aria-controls]="openAt() === i ? subId() : null"
          [attr.tabindex]="active() === i ? 0 : -1"
          (click)="onItemClick(i)"
          (mouseenter)="onHover(i)"
          (keydown)="onKeydown($event, i)"
        >
          <span class="naif-cascade-column__label">{{ option.label }}</span>
          <naif-icon class="naif-cascade-column__more" name="chev-r" [size]="12" />
        </button>
      } @else {
        <button
          type="button"
          role="menuitemradio"
          class="naif-cascade-column__item"
          [id]="rowId(i)"
          [class.naif-cascade-column__item--chosen]="chosen(option)"
          [attr.aria-checked]="chosen(option) ? 'true' : 'false'"
          [attr.tabindex]="active() === i ? 0 : -1"
          (click)="onItemClick(i)"
          (mouseenter)="onHover(i)"
          (keydown)="onKeydown($event, i)"
        >
          <span class="naif-cascade-column__label">{{ option.label }}</span>
          @if (chosen(option)) {
            <naif-icon class="naif-cascade-column__check" name="check" [size]="14" />
          }
        </button>
      }
    } @empty {
      @if (emptyText() !== '') {
        <p class="naif-cascade-column__empty">{{ emptyText() ?? words.noItems }}</p>
      }
    }
    @for (group of openGroup(); track group) {
      <naif-cascade-column
        submenu
        [id]="subId()"
        [ariaLabelledby]="rowId(openAt() ?? 0)"
        [items]="group.children ?? []"
        [focusOnOpen]="subFocus"
        [inline]="inline()"
        [emptyText]="emptyText()"
        (back)="onSubBack()"
        (closed)="onSubClosed()"
      />
    }`,
  host: {
    class: 'naif-layer naif-cascade-column',
    role: 'menu',
    '[class.naif-layer--inline]': 'inline()',
    '[class.naif-cascade-column--sub]': 'submenu()',
    '[attr.id]': 'id()',
    '[attr.aria-labelledby]': 'ariaLabelledby() || null',
  },
  styles: [NAIF_LAYER_STYLES, CASCADE_COLUMN_STYLES],
})
export class NaifCascadeColumn {
  private readonly cascade = inject(NaifCascadeHost);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The column this one opened from, when it is a group's column. */
  private readonly parent = inject(NaifCascadeColumn, { optional: true, skipSelf: true });
  protected readonly words = inject(NAIF_TEXT);

  /** The rows: leaves, and groups of them. */
  readonly items = input.required<readonly NaifCascadeOption[]>();
  /** A group's column, beside its row: ← asks the parent to put it away (`back`). */
  readonly submenu = input(false, { transform: booleanAttribute });
  /** Put the focus on the first row as it opens — the keys open it so; the pointer does not. */
  readonly focusOnOpen = input(true, { transform: booleanAttribute });
  /** The column's id. */
  readonly id = input(`naif-cascade-column-${next++}`);
  /** The id of what names it: the trigger, or the group's row. */
  readonly ariaLabelledby = input('');
  /** The line when there is nothing to choose; unset: the words' ("No items"); `''`: no line. */
  readonly emptyText = input<string>();
  /** Drawn open in the flow of the page, with no layer: documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** Esc or Tab: the whole cascade should close, from any depth. */
  readonly closed = output<void>();
  /** UIStruct's name for {@link closed}. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name (K-62); the column is no dialog
  readonly close = output<void>();
  /** ← (→ right to left) in a group's column with none open: put this column away. */
  readonly back = output<void>();

  /** The keyboard's row. */
  protected readonly active = signal(0);
  /**
   * The group whose column is open beside it. Drawn in place, the column
   * opens the way to the chosen leaf.
   */
  protected readonly openAt = linkedSignal<number | null>(() =>
    this.inline() ? this.chosenGroup() : null,
  );
  protected readonly openGroup = computed(() => {
    const at = this.openAt();
    const option = at === null ? undefined : this.items()[at];
    return option?.children?.length ? [option] : [];
  });
  protected readonly subId = computed(() => `${this.id()}-sub`);
  /** The column opening now takes the focus (the keys), or not (the pointer). */
  protected subFocus = false;
  private readonly sub = viewChild(NaifCascadeColumn);
  private layer: NaifLayer | null = null;

  constructor() {
    afterNextRender(() => {
      if (this.parent && !this.inline()) this.openLayer();
      if (this.focusOnOpen()) this.focusRow(0);
    });
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  protected rowId(index: number): string {
    return `${this.id()}-row-${index}`;
  }

  /** A leaf whose value the host holds. */
  protected chosen(option: NaifCascadeOption): boolean {
    return (
      !option.children?.length &&
      option.value !== undefined &&
      this.cascade.isSelected(option.value)
    );
  }

  private chosenGroup(): number | null {
    const at = this.items().findIndex((option) => option.children?.length && this.holds(option));
    return at < 0 ? null : at;
  }

  private holds(option: NaifCascadeOption): boolean {
    return option.children?.length
      ? option.children.some((child) => this.holds(child))
      : this.chosen(option);
  }

  /** A group's column is a layer of its own, beside its row, one mat away. */
  private openLayer(): void {
    const parent = this.parent;
    if (!parent) return;
    this.layer = new NaifLayer(this.el, {
      anchor: () => parent.openRow(),
      placement: { side: 'after', align: 'start', offset: this.matWidth() },
      // It follows its row; the cascade's own layer closes on a scroll.
      closeOnScroll: false,
    });
    this.layer.open();
  }

  /** The row whose group's column is open. */
  private openRow(): HTMLElement | null {
    const at = this.openAt();
    return at === null ? null : this.doc.getElementById(this.rowId(at));
  }

  /** The width of the mat, `--nf-overlay-mat`; 6 px without a theme. */
  private matWidth(): number {
    const view = this.doc.defaultView;
    const raw = view ? view.getComputedStyle(this.el).getPropertyValue('--nf-overlay-mat') : '';
    const px = parseFloat(raw);
    return Number.isFinite(px) ? px : 6;
  }

  private focusRow(index: number): void {
    this.active.set(index);
    const row = this.doc.getElementById(this.rowId(index));
    if (row) row.focus({ preventScroll: true });
    else
      afterNextRender(
        () => this.doc.getElementById(this.rowId(index))?.focus({ preventScroll: true }),
        { injector: this.injector },
      );
  }

  /** Open a group's column beside its row; `focus` goes into it (the keys). */
  private openSub(index: number, focus: boolean): void {
    this.active.set(index);
    if (this.openAt() === index) {
      if (focus) this.sub()?.focusRow(0);
      return;
    }
    this.subFocus = focus;
    this.openAt.set(index);
  }

  private shut(): void {
    this.closed.emit();
    this.close.emit();
  }

  protected onSubBack(): void {
    const at = this.openAt();
    this.openAt.set(null);
    if (at !== null) this.focusRow(at);
  }

  protected onSubClosed(): void {
    this.shut();
  }

  protected onKeydown(event: KeyboardEvent, at: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const items = this.items();
    const option = items[at];
    // The writing direction is read only for the keys it turns round.
    const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const rtl = sideways && this.doc.defaultView?.getComputedStyle(this.el).direction === 'rtl';
    const into = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!items.length) break;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.openAt.set(null);
        this.focusRow((at + step + items.length) % items.length);
        break;
      }
      case 'Home':
        this.openAt.set(null);
        this.focusRow(0);
        break;
      case 'End':
        this.openAt.set(null);
        this.focusRow(items.length - 1);
        break;
      case into:
        if (!option?.children?.length) return;
        this.openSub(at, true);
        break;
      case back:
        if (this.openAt() !== null) this.openAt.set(null);
        else if (this.submenu()) this.back.emit();
        else return;
        break;
      case 'Enter':
      case ' ':
        if (option?.children?.length) this.openSub(at, true);
        else if (option) this.cascade.pick(option.value);
        break;
      case 'Escape':
        // Consumed: a dialog round the cascade stays open.
        event.stopPropagation();
        this.shut();
        break;
      case 'Tab':
        // Back to what opened it, and on from there: Shift+Tab stops on it.
        if (event.shiftKey) event.preventDefault();
        this.shut();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  protected onItemClick(index: number): void {
    const option = this.items()[index];
    if (!option) return;
    if (option.children?.length) {
      // A group's row opens or closes its column; the focus stays on the row.
      if (this.openAt() === index) this.openAt.set(null);
      else this.openSub(index, false);
      this.focusRow(index);
    } else this.cascade.pick(option.value);
  }

  /** The pointer on a row: a group shows its column, a leaf puts a deeper one away. */
  protected onHover(index: number): void {
    this.active.set(index);
    const option = this.items()[index];
    if (option?.children?.length) {
      if (this.openAt() !== index) this.openSub(index, false);
    } else this.openAt.set(null);
  }
}

/**
 * A leaf from nested groups, on a field's plate (UIStruct
 * `strct-cascade-select`, decision K-51): a port group under its virtual
 * switch, a host under its cluster. The trigger shows the chosen leaf's
 * words; its panel is a `naif-cascade-column` of the groups, each group
 * opening its own column beside it — any depth, each a layer with its mat
 * (spec §17).
 *
 *   <naif-field label="Port group">
 *     <naif-cascade-select [options]="switches" [(ngModel)]="portGroup" />
 *   </naif-field>
 *
 * The columns are menus (see `naif-cascade-column` for their keys). ↓,
 * Enter and Space open from the trigger, the focus on the first row; Esc
 * closes and gives the focus back, Tab closes and goes on. The select is
 * its columns' `NaifCascadeHost`.
 *
 * `size` is its height, the buttons' three; unset, its field's or a
 * `[naifControlSize]`'s. Outside a field it draws the field's plate itself.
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
  imports: [NaifIcon, NaifCascadeColumn],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifCascadeSelect) },
    { provide: NaifCascadeHost, useExisting: forwardRef(() => NaifCascadeSelect) },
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
      [attr.aria-controls]="expanded() ? columnId : null"
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
    >
      <span
        class="naif-cascade-select__value"
        [class.naif-cascade-select__value--placeholder]="!selectedLabel()"
        >{{ selectedLabel() || (placeholder() ?? words.select) }}</span
      >
      <naif-icon class="naif-cascade-select__chevron" name="chev-d" [size]="12" />
    </button>
    @if (expanded()) {
      <naif-cascade-column
        #column
        class="naif-cascade-select__panel"
        [id]="columnId"
        [ariaLabelledby]="id() || triggerId"
        [items]="options()"
        [inline]="inline()"
        [focusOnOpen]="false"
        [emptyText]="emptyText()"
        (closed)="close()"
      />
    }`,
  host: {
    class: 'naif-cascade-select',
    '[class.naif-cascade-select--open]': 'expanded()',
    '[class.naif-alone]': '!field',
    '[class.naif-alone--off]': '!field && isDisabled()',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_PLATE_STYLES,
    `
      /* The trigger is the field's control: transparent and edgeless, the
         plate is its box (K-8); all of it opens the cascade. Alone, the
         host is the plate. */
      .naif-cascade-select {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-cascade-select.naif-alone {
        margin: 0;
        padding: 0;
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
      .naif-field[data-naif-state~='open'] > .naif-field__plate:has(> .naif-cascade-select),
      .naif-cascade-select--open.naif-alone {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-cascade-select--open .naif-cascade-select__chevron,
      [data-naif-state~='open'] .naif-cascade-select__chevron {
        transform: rotate(180deg);
      }
      /* Drawn in place: the first column under the trigger, the mat's width away. */
      .naif-cascade-select__panel.naif-layer--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
      }
    `,
  ],
})
export class NaifCascadeSelect
  extends NaifFieldControl
  implements ControlValueAccessor, NaifCascadeHost
{
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-cascade-select-${next++}`;
  protected readonly triggerId = `${this.uid}-trigger`;
  protected readonly columnId = `${this.uid}-column`;

  /** @internal */
  readonly kind = 'combobox' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** The choices: leaves, and groups of them, any depth. */
  readonly options = input<readonly NaifCascadeOption[]>([]);
  /**
   * The trigger's words while nothing is chosen; unset: the words'
   * ("Select…"); `''`: none, as UIStruct drew.
   */
  readonly placeholder = input<string>();
  /**
   * The column's line when there is nothing to choose; unset: the words'
   * ("No items"); `''`: no line, as UIStruct drew.
   */
  readonly emptyText = input<string>();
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
  /**
   * The trigger's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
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

  protected readonly selectedLabel = computed(
    () => this.pathTo(this.options(), this.value())?.at(-1)?.label ?? '',
  );

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly column = viewChild('column', { read: ElementRef });
  /** The reason is said in the Naif tooltip of the trigger. */
  private readonly tipId = injectNaifTooltip(
    () => this.trigger().nativeElement,
    () => this.reason(),
    1,
  );
  protected readonly triggerDescribedBy = computed(
    () => [this.describedBy(), this.reason() ? this.tipId : ''].filter(Boolean).join(' ') || null,
  );
  /** The first column's layer, below the trigger; a group's column places its own. */
  private layer: NaifLayer | null = null;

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
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  /**
   * True when `value` is the chosen leaf's: its row is checked
   * (`NaifCascadeHost`). A leaf whose value is `null` (a "None") is chosen
   * while nothing is, as UIStruct's `===` chose it; `compareWith` only sees
   * two real values.
   */
  isSelected(value: unknown): boolean {
    return this.isSelectedIn(value, this.value());
  }

  /** A leaf's value against a chosen one: a leaf with no value (a group) is never chosen. */
  private isSelectedIn(value: unknown, current: unknown): boolean {
    if (value === undefined) return false;
    const none = current === null || current === undefined;
    if (value === null || none) return value === null && none;
    return this.compareWith()(value, current);
  }

  /** Open the cascade, or put it away. */
  toggle(): void {
    if (this.isDisabled() || this.inline()) return;
    if (this.opened()) this.close();
    else this.show();
  }

  /** Open the cascade, the focus on its first row (UIStruct). */
  openPanel(): void {
    if (this.isDisabled() || this.inline() || this.opened()) return;
    this.show();
  }

  /** Put the cascade away; `returnFocus` gives the focus back to the trigger. */
  close(returnFocus = true): void {
    if (!this.opened()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.layer?.close();
    this.layer = null;
    this.opened.set(false);
  }

  /** UIStruct's name for {@link close}: put the cascade away, the focus back on the trigger. */
  closePanel(): void {
    this.close();
  }

  /** Choose a leaf's value, as a press on it does: set it and close (`NaifCascadeHost`). */
  pick(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
    this.close();
  }

  private show(): void {
    this.opened.set(true);
    afterNextRender(
      () => {
        const column = this.column()?.nativeElement as HTMLElement | undefined;
        if (!column || !this.opened()) return;
        this.layer = new NaifLayer(column, {
          anchor: () => this.trigger().nativeElement,
          placement: { side: 'below', align: 'start' },
          dismiss: (reason) =>
            this.close(reason === 'scroll' && column.contains(this.doc.activeElement)),
        });
        this.layer.open();
        column.querySelector<HTMLElement>('.naif-cascade-column__item')?.focus({
          preventScroll: true,
        });
      },
      { injector: this.injector },
    );
  }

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

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    this.onTouched();
    if (to) this.close(false);
  }

  /** The way to the leaf holding `value`, each step's option. */
  private pathTo(
    options: readonly NaifCascadeOption[],
    value: unknown,
  ): NaifCascadeOption[] | null {
    for (const option of options) {
      if (option.children?.length) {
        const below = this.pathTo(option.children, value);
        if (below) return [option, ...below];
      } else if (this.isSelectedIn(option.value, value)) {
        return [option];
      }
    }
    return null;
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: unknown): void {
    if (this.lifetime.destroyed) return;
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
