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
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import {
  NaifTree,
  NaifTreeId,
  NaifTreeNodeData,
  naifTreeIndex,
  naifTreeKey,
  naifTreePath,
} from '@akcelik/naif/tree';

let next = 0;

/**
 * A choice from a tree, on a field's plate (UIStruct `strct-tree-select`,
 * decision K-51): the trigger shows the chosen node's path ("DC2 / CL-01 /
 * HV-N02"); its panel, a layer at least the plate's width, holds Naif's
 * inventory tree. The value is the chosen node's key — its `id`, else its
 * label, or its path where the label is repeated (`NaifTreeIndex.keys`) —
 * `null` for none.
 *
 *   <naif-field label="Place in">
 *     <naif-tree-select [nodes]="inventory" [(ngModel)]="folder" clearable />
 *   </naif-field>
 *
 * The trigger is a combobox whose popup is a `tree`: ↓, Enter and Space open
 * it, with the chosen node's branch open and the focus on it (else on the
 * first row); there the tree's own keys work — ↑ ↓, → open, ← close, a
 * letter, Enter chooses. A group node (Nodes, Storage) is a label, not an
 * object: it opens and closes, it is not chosen. Esc puts the panel away and
 * gives the focus back; Tab goes on from the trigger. `clearable` adds an ×
 * that empties the value.
 *
 * `disabled` with a `disabledReason` keeps the trigger focusable and
 * `aria-disabled`, says why in the Naif tooltip and does not open; `disabled`
 * alone, and a form's, use the native attribute (review R-37). A reason without
 * `disabled` says nothing (K-64).
 *
 * `inline` draws the panel open in place — documentation and tests.
 */
@Component({
  selector: 'naif-tree-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifTree],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifTreeSelect) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifTreeSelect), multi: true },
  ],
  template: `<button
      #trigger
      type="button"
      role="combobox"
      class="naif-tree-select__trigger"
      aria-haspopup="tree"
      [attr.id]="id() || null"
      [attr.aria-describedby]="triggerDescribedBy()"
      [attr.aria-disabled]="reason() ? 'true' : null"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
    >
      <span
        class="naif-tree-select__value"
        [class.naif-tree-select__value--placeholder]="!selectedLabel()"
        >{{ selectedLabel() || (placeholder() ?? words.select) }}</span
      >
    </button>
    @if (showClear()) {
      <button
        naif-button
        class="naif-tree-select__clear"
        variant="flat"
        iconOnly
        icon="close"
        [size]="field?.shownSize() === 'lg' ? 'md' : 'sm'"
        [attr.aria-label]="clearLabel() || words.clearSelection"
        (click)="clear()"
      ></button>
    }
    <naif-icon class="naif-tree-select__chevron" name="chev-d" [size]="12" />
    <div
      #panel
      class="naif-layer naif-tree-select__panel"
      [id]="panelId"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
    >
      @if (nodes().length) {
        <naif-tree
          (keydown)="onPanelKeydown($event)"
          [nodes]="nodes()"
          [ariaLabel]="field?.label() ?? ''"
          [(expandedIds)]="expandedIds"
          [selectedId]="value()"
          (nodeActivate)="pick($event)"
        />
      } @else if (emptyText() !== '') {
        <p class="naif-tree-select__empty">{{ emptyText() ?? words.noItems }}</p>
      }
    </div>`,
  host: {
    class: 'naif-tree-select',
    '[class.naif-tree-select--open]': 'expanded()',
    '[class.naif-tree-select--clearable]': 'showClear()',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The trigger is the field's control: transparent and edgeless, the
         plate is its box (K-8), all of it opens the tree. The × and the
         chevron sit over its end. */
      .naif-tree-select {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        align-items: center;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-tree-select__trigger {
        display: flex;
        flex: 1;
        align-items: center;
        align-self: stretch;
        min-width: 0;
        margin: 0;
        padding-block: 0;
        padding-inline: 10px 30px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-align: start;
        cursor: pointer;
      }
      .naif-tree-select--clearable .naif-tree-select__trigger {
        padding-inline-end: 60px;
      }
      .naif-tree-select__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-tree-select__trigger:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      .naif-tree-select__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-tree-select__value--placeholder,
      .naif-tree-select__chevron {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      .naif-tree-select__chevron {
        position: absolute;
        inset-inline-end: 10px;
        pointer-events: none;
      }
      .naif-tree-select__clear.naif-button {
        position: absolute;
        inset-inline-end: 28px;
      }
      /* Open: the plate takes the focus tone and the chevron turns up (K-9). */
      .naif-field > .naif-field__plate:has(> .naif-tree-select--open),
      .naif-field[data-naif-state~='open'] > .naif-field__plate:has(> .naif-tree-select) {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-tree-select--open .naif-tree-select__chevron,
      [data-naif-state~='open'] .naif-tree-select__chevron {
        transform: rotate(180deg);
      }

      /* The panel: the tree on a layer at least the plate's width, scrolling
         past the listbox's height. */
      .naif-tree-select__panel.naif-layer {
        display: flex;
        flex-direction: column;
        min-width: 240px;
        max-height: var(--nf-listbox-max-h);
        --naif-tree-pad: 4px;
      }
      .naif-tree-select__panel.naif-layer[hidden] {
        display: none;
      }
      /* A scroll the tree does not take goes on to the page, which puts the
         panel away, as a select's list does. The tree keeps its scroll to
         itself on a page; here, in Chrome, that left the page still under a
         pointer on the panel and the panel open. */
      .naif-tree-select__panel .naif-tree__scroll {
        overscroll-behavior: auto;
      }
      .naif-tree-select__panel.naif-layer--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
        min-width: 100%;
      }
      .naif-tree-select__empty {
        margin: 0;
        padding: 0 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        line-height: var(--nf-menu-item-h);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class NaifTreeSelect extends NaifFieldControl implements ControlValueAccessor {
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-tree-select-${next++}`;
  protected readonly panelId = `${this.uid}-panel`;

  /** @internal */
  readonly kind = 'combobox' as const;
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
  /** The tree's roots, Naif's tree data (`NaifTreeNodeData`). */
  readonly nodes = input<readonly NaifTreeNodeData[]>([]);
  /**
   * The trigger's words while nothing is chosen; unset: the words'
   * ("Select…"); `''`: none, as UIStruct drew.
   */
  readonly placeholder = input<string>();
  /** Show an × that empties the value. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /**
   * The panel's line when there are no nodes; unset: the words' ("No
   * items"); `''`: no line, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** The ×'s name; empty: the words' ("Clear selection"). */
  readonly clearLabel = input('');
  /** Unavailable: the trigger is natively disabled. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Compute Operator role"), said while
   * `disabled`: the trigger stays focusable and `aria-disabled`, the Naif
   * tooltip says why, it does not open (review R-37). A reason alone never
   * disables (K-64).
   */
  readonly disabledReason = input('');
  /** Draw the panel open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The chosen node's id; null for none. */
  readonly value = signal<NaifTreeId | null>(null);
  /** The tree's open branches: the chosen node's way on every opening, then the tree's own. */
  protected readonly expandedIds = signal<string[]>([]);
  private readonly opened = signal(false);
  /** The panel is open. */
  readonly open = this.opened.asReadonly();
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  /** Plain `disabled`, or a form's: the native attribute. A reason keeps the focus. */
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  protected readonly expanded = computed(() => this.inline() || this.opened());

  /** The chosen node's path, root first: "DC2 / CL-01 / HV-N02". */
  protected readonly selectedLabel = computed(() => {
    const id = this.value();
    const path = id === null ? null : naifTreePath(this.nodes(), id);
    return path ? path.map((n) => n.label).join(' / ') : '';
  });
  protected readonly showClear = computed(
    () => this.clearable() && this.value() !== null && !this.isDisabled(),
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
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly tree = viewChild(NaifTree);
  private layer: NaifLayer | null = null;

  private onChange: (value: NaifTreeId | null) => void = () => undefined;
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
    afterNextRender(() => {
      if (this.inline()) this.openWay();
    });
  }

  /** Open the panel, or put it away. */
  toggle(): void {
    if (this.isDisabled() || this.inline()) return;
    if (this.opened()) this.close();
    else this.show();
  }

  /** Open the panel (UIStruct's `openPanel`), its chosen node in sight. */
  openPanel(): void {
    if (this.isDisabled() || this.inline() || this.opened()) return;
    this.show();
  }

  /** Put the panel away and give the focus back to the trigger (UIStruct's `closePanel`). */
  closePanel(): void {
    this.close();
  }

  /** Put the panel away; `returnFocus` gives the focus back to the trigger. */
  close(returnFocus = true): void {
    if (!this.opened()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.layer?.close();
    this.opened.set(false);
  }

  /** Choose a node, as the tree does: its id becomes the value, the panel closes. */
  pick(node: NaifTreeNodeData): void {
    // The tree's key: a label repeated without ids is keyed by its path.
    const key = this.tree()?.keyOfNode(node) ?? naifTreeKey(node);
    this.value.set(key);
    this.onChange(key);
    this.onTouched();
    this.close();
  }

  /** Empty the value. */
  clear(): void {
    this.value.set(null);
    this.onChange(null);
    this.onTouched();
    this.trigger().nativeElement.focus({ preventScroll: true });
  }

  private show(): void {
    const panel = this.panel().nativeElement;
    this.layer ??= new NaifLayer(panel, {
      anchor: () => this.trigger().nativeElement,
      placement: { matchWidth: true },
      dismiss: (reason) =>
        this.close(reason === 'scroll' && panel.contains(panel.ownerDocument.activeElement)),
    });
    this.openWay();
    this.opened.set(true);
    this.layer.open();
    // The focus goes into the tree: the chosen row, else the first one.
    afterNextRender(
      () => {
        this.layer?.reposition();
        const tree = this.tree();
        const id = this.value();
        if (!tree) return;
        if (id === null || !tree.reveal(id, { focus: true })) tree.focus();
      },
      { injector: this.injector },
    );
  }

  /** Open the chosen node's branch, so the choice is in sight. */
  private openWay(): void {
    const id = this.value();
    const entries = id === null ? null : naifTreeIndex(this.nodes()).entries;
    let parent = entries?.get(id!)?.parent ?? null;
    if (parent !== null) {
      const open = new Set(this.expandedIds());
      for (; parent !== null; parent = entries!.get(parent)?.parent ?? null) open.add(parent);
      this.expandedIds.set([...open]);
    }
  }

  /** ↓, Enter and Space open; the native click must not toggle it straight back. */
  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.opened()) this.show();
    } else if (event.key === 'Escape' && this.opened()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (!this.opened()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      // Consumed: a dialog round the field stays open.
      event.stopPropagation();
      this.close();
    } else if (event.key === 'Tab') {
      // Back to the trigger, and on from there: Shift+Tab stops on it.
      if (event.shiftKey) event.preventDefault();
      this.close();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    this.onTouched();
    if (to) this.close(false);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: NaifTreeId | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: NaifTreeId | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
