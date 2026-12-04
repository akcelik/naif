import {
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * The look of a resize handle (decision K-55), the one the shell's
 * navigator edge has: a 7 px band you can take, laid over the edge your
 * layout draws. At rest it draws nothing but `--naif-resize-line`
 * (transparent unless set); the pointer and the drag bring the frame's
 * darker line, the keyboard brings the halo. Under forced colours the line
 * takes the highlight and the halo an outline.
 *
 * A component that uses `[naifResizeHandle]` puts these styles in its own:
 *
 *   styles: [NAIF_RESIZE_HANDLE_STYLES, `…`]
 *
 * The band takes 1 px of the row it stands in (its margins give back the
 * other six), so a handle between two panes is the line between them.
 */
export const NAIF_RESIZE_HANDLE_STYLES = `
  .naif-resize-handle {
    position: relative;
    z-index: 3;
    flex: none;
    align-self: stretch;
    box-sizing: border-box;
    width: 7px;
    margin-inline: -3px;
    cursor: col-resize;
    touch-action: none;
    user-select: none;
  }
  .naif-resize-handle::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: 3px;
    border-inline-start: 1px solid var(--naif-resize-line, transparent);
  }
  .naif-resize-handle--y {
    width: auto;
    height: 7px;
    margin-inline: 0;
    margin-block: -3px;
    cursor: row-resize;
  }
  .naif-resize-handle--y::after {
    top: 3px;
    bottom: auto;
    inset-inline: 0;
    border-inline-start: 0;
    border-top: 1px solid var(--naif-resize-line, transparent);
  }
  .naif-resize-handle:is(:hover, .naif-resize-handle--dragging, [data-naif-state~='hover'])::after {
    border-color: var(--nf-line-frame-hover);
  }
  .naif-resize-handle:is(:focus-visible, [data-naif-state~='focus']) {
    outline: 1px solid transparent;
    box-shadow: var(--nf-focus-halo);
  }
  @media (forced-colors: active) {
    .naif-resize-handle:is(:focus-visible, [data-naif-state~='focus']) {
      outline: 1px solid Highlight;
    }
    .naif-resize-handle:is(:hover, .naif-resize-handle--dragging, [data-naif-state~='hover'])::after {
      border-color: Highlight;
    }
  }
`;

/**
 * The splitter's gutter for a layout the splitter does not own — a docked
 * panel, a grid's row (UIStruct `strctResizeHandle`, decision K-55). It
 * brings the window-splitter keys and the drag; the size is the page's:
 *
 *   <div [naifResizeHandle]="'y'" [(size)]="panelHeight" [min]="120" [max]="600"
 *        aria-label="Resize the task panel"></div>
 *
 * - `role="separator"`, a tab stop, `aria-valuenow` the size in px between
 *   `aria-valuemin` and `aria-valuemax`.
 * - ← → (↑ ↓ on the y axis) a `step`, Shift four steps; Home and End the
 *   bounds; Enter or Space collapses when `collapsible` — then its value
 *   text says so ("Collapsed": a separator may not carry `aria-expanded`).
 *   Right to left the arrows turn; `side="after"` sizes the pane after it.
 * - The drag follows the pointer, held to the bounds.
 *
 * Its look is `NAIF_RESIZE_HANDLE_STYLES`, in the styles of the component
 * that uses it. The shell's navigator edge is one.
 */
@Directive({
  selector: '[naifResizeHandle]',
  exportAs: 'naifResizeHandle',
  host: {
    class: 'naif-resize-handle',
    role: 'separator',
    tabindex: '0',
    '[class.naif-resize-handle--y]': "axis() === 'y'",
    '[class.naif-resize-handle--dragging]': 'dragging()',
    '[attr.aria-orientation]': "axis() === 'y' ? 'horizontal' : 'vertical'",
    '[attr.aria-valuenow]': 'collapsible() && collapsed() ? 0 : size()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'finiteMax()',
    '[attr.aria-valuetext]': 'collapsible() && collapsed() ? collapsedText() : null',
    '[attr.data-collapsed]': 'collapsible() ? collapsed() : null',
    '(pointerdown)': 'onDown($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifResizeHandle {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly text = inject(NAIF_TEXT);

  /** The axis it resizes along: `x` (a width, the default; a bare attribute) or `y` (a height). */
  readonly axis = input<'x' | 'y', 'x' | 'y' | '' | null | undefined>('x', {
    alias: 'naifResizeHandle',
    transform: (v) => v || 'x',
  });
  /** The size, in px (two-way). */
  readonly size = model(240);
  /** The bounds, in px. */
  readonly min = input(0);
  readonly max = input(Number.POSITIVE_INFINITY);
  /** An arrow key's step in px; Shift takes four. */
  readonly step = input(16);
  /** Enter and Space collapse the pane it sizes, and bring it back. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Collapsed (two-way). */
  readonly collapsed = model(false);
  /** What it says while collapsed. Empty: the words' "Collapsed". */
  readonly collapsedLabel = input('');
  /** Which side of it the sized pane is: `before` grows toward the end, `after` toward the start. */
  readonly side = input<'before' | 'after'>('before');

  /** True while the pointer drags it. */
  readonly dragging = signal(false);
  protected readonly finiteMax = computed(() => (Number.isFinite(this.max()) ? this.max() : null));
  protected readonly collapsedText = computed(
    () => this.collapsedLabel() || this.text.splitterCollapsed,
  );

  private origin = 0;
  private originSize = 0;
  private readonly move = (e: PointerEvent) => this.onMove(e);
  private readonly up = () => this.onUp();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.detach());
  }

  private rtl(): boolean {
    return this.doc.defaultView?.getComputedStyle(this.el).direction === 'rtl';
  }

  protected onDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    try {
      this.el.setPointerCapture?.(event.pointerId);
    } catch {
      // No capture (an old browser, a synthetic event): the moves still come.
    }
    this.origin = this.axis() === 'y' ? event.clientY : event.clientX;
    this.originSize = this.size();
    this.dragging.set(true);
    this.doc.addEventListener('pointermove', this.move);
    this.doc.addEventListener('pointerup', this.up);
    this.doc.addEventListener('pointercancel', this.up);
  }

  private onMove(event: PointerEvent): void {
    let delta = (this.axis() === 'y' ? event.clientY : event.clientX) - this.origin;
    // The pointer is physical; the pane is logical.
    if (this.axis() === 'x' && this.rtl()) delta = -delta;
    if (this.side() === 'after') delta = -delta;
    if (this.collapsed()) this.collapsed.set(false);
    this.commit(this.originSize + delta);
  }

  private onUp(): void {
    this.dragging.set(false);
    this.detach();
  }

  private detach(): void {
    this.doc.removeEventListener('pointermove', this.move);
    this.doc.removeEventListener('pointerup', this.up);
    this.doc.removeEventListener('pointercancel', this.up);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (this.collapsible() && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.collapsed.update((v) => !v);
      return;
    }
    let less = this.axis() === 'y' ? 'ArrowUp' : 'ArrowLeft';
    let more = this.axis() === 'y' ? 'ArrowDown' : 'ArrowRight';
    if (this.axis() === 'x' && this.rtl()) [less, more] = [more, less];
    if (this.side() === 'after') [less, more] = [more, less];
    const step = this.step() * (event.shiftKey ? 4 : 1);
    let next: number | null = null;
    if (event.key === less) next = this.size() - step;
    else if (event.key === more) next = this.size() + step;
    else if (event.key === 'Home') next = this.min();
    else if (event.key === 'End')
      next = Number.isFinite(this.max()) ? this.max() : this.size() + step * 4;
    if (next === null) return;
    event.preventDefault();
    if (this.collapsed()) this.collapsed.set(false);
    this.commit(next);
  }

  private commit(value: number): void {
    this.size.set(Math.round(Math.min(this.max(), Math.max(this.min(), value))));
  }
}
