import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NAIF_RESIZE_HANDLE_STYLES } from './resize-handle';

let nextId = 0;

/**
 * Two panes and the line between them, which the user moves — a list and
 * its detail, where the split is theirs (UIStruct `strct-splitter`, decision
 * K-55):
 *
 *   <naif-splitter [(split)]="share" [min]="20" [max]="80">
 *     <div naifPaneStart>…the list…</div>
 *     <div naifPaneEnd>…the detail…</div>
 *   </naif-splitter>
 *
 * - `split` is the first pane's share in percent, two-way, so the page can
 *   keep it; `unit="px"` makes it a width in px (a side list is 280 px, not
 *   22 %), with `minSize` and `maxSize` as its bounds.
 * - The line is a window splitter (`role="separator"`, a tab stop, its value
 *   the share): ← → (↑ ↓ when `orientation="vertical"`) a `step`, Home and End the
 *   bounds; Enter or Space collapses the first pane when `collapsible`, and
 *   its value text then says so. Right to left the arrows turn.
 * - The line is the frame's (`line-frame`), 1 px; the pointer finds 7 px
 *   round it. Hovered or dragged it darkens; the keyboard brings the halo.
 *   It is the shell's navigator edge (`NAIF_RESIZE_HANDLE_STYLES`).
 */
@Component({
  selector: 'naif-splitter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div
      class="naif-splitter__pane"
      [id]="paneId"
      [class.naif-splitter__pane--collapsed]="collapsed()"
      [style.flex-basis]="startBasis()"
    >
      <ng-content select="[naifPaneStart]" />
    </div>
    <div
      class="naif-resize-handle naif-splitter__gutter"
      role="separator"
      tabindex="0"
      [class.naif-resize-handle--y]="isVertical()"
      [class.naif-resize-handle--dragging]="dragging()"
      [attr.aria-label]="gutterText()"
      [attr.aria-controls]="paneId"
      [attr.aria-orientation]="isVertical() ? 'horizontal' : 'vertical'"
      [attr.aria-valuenow]="collapsed() ? 0 : clamped()"
      [attr.aria-valuemin]="lowerBound()"
      [attr.aria-valuemax]="finiteUpper()"
      [attr.aria-valuetext]="collapsible() && collapsed() ? collapsedText() : null"
      [attr.data-collapsed]="collapsible() ? collapsed() : null"
      (pointerdown)="onDragStart($event)"
      (keydown)="onKeydown($event)"
    ></div>
    <div class="naif-splitter__pane naif-splitter__pane--end">
      <ng-content select="[naifPaneEnd]" />
    </div>`,
  host: {
    class: 'naif-splitter',
    '[class.naif-splitter--vertical]': 'isVertical()',
  },
  styles: [
    NAIF_RESIZE_HANDLE_STYLES,
    `
      .naif-splitter {
        display: flex;
        width: 100%;
        min-height: 0;
      }
      .naif-splitter--vertical {
        flex-direction: column;
      }
      .naif-splitter__pane {
        flex-grow: 0;
        flex-shrink: 0;
        min-width: 0;
        min-height: 0;
        overflow: auto;
      }
      .naif-splitter__pane--end {
        flex: 1 1 0;
      }
      .naif-splitter__pane--collapsed {
        overflow: hidden;
      }
      /* The line between the panes is the frame's, at rest too. */
      .naif-splitter__gutter {
        --naif-resize-line: var(--nf-line-frame);
      }
      @media (forced-colors: active) {
        .naif-splitter__gutter {
          --naif-resize-line: CanvasText;
        }
      }
    `,
  ],
})
export class NaifSplitter {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly text = inject(NAIF_TEXT);
  protected readonly paneId = `naif-splitter-${nextId++}-start`;

  /** The first pane's share, in percent (or px with `unit="px"`); two-way. */
  readonly split = model(50);
  /** The bounds of the share, in percent. */
  readonly min = input(15);
  readonly max = input(85);
  /** What `split`, `minSize` and `maxSize` count in: `percent`, or `px` for a fixed side. */
  readonly unit = input<'percent' | 'px'>('percent');
  /** Bounds of the first pane in `unit`; they win over `min` and `max`. */
  readonly minSize = input<number | null>(null);
  readonly maxSize = input<number | null>(null);
  /** The first pane can be collapsed to nothing: Enter or Space on the line. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Collapsed (two-way). */
  readonly collapsed = model(false);
  /**
   * `vertical`: the panes one above the other, the line moving up and down.
   * `horizontal` (the default): side by side.
   */
  readonly orientation = input<'horizontal' | 'vertical' | undefined>(undefined);
  /** UIStruct's name for {@link orientation}: `true` is `vertical`. */
  readonly vertical = input<boolean | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
  });
  protected readonly isVertical = computed(() => {
    const orientation = this.orientation();
    return orientation ? orientation === 'vertical' : !!this.vertical();
  });
  /** The line's name. Empty: the words' "Resize panes". */
  readonly gutterLabel = input('');
  /** What the line says while the pane is collapsed. Empty: the words' "Collapsed". */
  readonly collapsedLabel = input('');
  /** An arrow key's step, in percent (in px, eight times it). */
  readonly step = input(3);

  protected readonly gutterText = computed(() => this.gutterLabel() || this.text.splitterLabel);
  protected readonly collapsedText = computed(
    () => this.collapsedLabel() || this.text.splitterCollapsed,
  );
  /** The bounds in force, in the splitter's unit. */
  protected readonly lowerBound = computed(
    () => this.minSize() ?? (this.unit() === 'px' ? 0 : this.min()),
  );
  protected readonly upperBound = computed(
    () => this.maxSize() ?? (this.unit() === 'px' ? Number.POSITIVE_INFINITY : this.max()),
  );
  protected readonly finiteUpper = computed(() =>
    Number.isFinite(this.upperBound()) ? this.upperBound() : null,
  );
  protected readonly clamped = computed(() =>
    Math.min(this.upperBound(), Math.max(this.lowerBound(), this.split())),
  );
  /** The first pane's basis: its size, or nothing while collapsed. */
  protected readonly startBasis = computed(() => {
    if (this.collapsed()) return '0px';
    return this.unit() === 'px' ? `${this.clamped()}px` : `${this.clamped()}%`;
  });

  protected readonly dragging = signal(false);
  private readonly moveHandler = (e: PointerEvent) => this.onDragMove(e);
  private readonly upHandler = () => this.onDragEnd();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.detach());
  }

  private rtl(): boolean {
    return this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
  }

  protected onDragStart(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // No capture (an old browser, a synthetic event): the moves still come.
    }
    this.dragging.set(true);
    this.doc.addEventListener('pointermove', this.moveHandler);
    this.doc.addEventListener('pointerup', this.upHandler);
    this.doc.addEventListener('pointercancel', this.upHandler);
  }

  private onDragMove(event: PointerEvent): void {
    const rect = this.host.getBoundingClientRect();
    const span = this.isVertical() ? rect.height : rect.width;
    if (!span) return;
    // The pointer is physical; the first pane is at the inline start.
    let ratio = this.isVertical()
      ? (event.clientY - rect.top) / rect.height
      : (event.clientX - rect.left) / rect.width;
    if (!this.isVertical() && this.rtl()) ratio = 1 - ratio;
    const next = this.unit() === 'px' ? Math.round(ratio * span) : Math.round(ratio * 100);
    if (this.collapsed()) this.collapsed.set(false);
    this.split.set(Math.min(this.upperBound(), Math.max(this.lowerBound(), next)));
  }

  private onDragEnd(): void {
    this.dragging.set(false);
    this.detach();
  }

  private detach(): void {
    this.doc.removeEventListener('pointermove', this.moveHandler);
    this.doc.removeEventListener('pointerup', this.upHandler);
    this.doc.removeEventListener('pointercancel', this.upHandler);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (this.collapsible() && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.collapsed.update((v) => !v);
      return;
    }
    let less = this.isVertical() ? 'ArrowUp' : 'ArrowLeft';
    let more = this.isVertical() ? 'ArrowDown' : 'ArrowRight';
    // Right to left the first pane is on the right: ← widens it.
    if (!this.isVertical() && this.rtl()) [less, more] = [more, less];
    const step = this.unit() === 'px' ? this.step() * 8 : this.step();
    let next: number | null = null;
    if (event.key === less) next = this.clamped() - step;
    else if (event.key === more) next = this.clamped() + step;
    else if (event.key === 'Home') next = this.lowerBound();
    else if (event.key === 'End')
      next = Number.isFinite(this.upperBound()) ? this.upperBound() : this.clamped() + step * 4;
    if (next === null) return;
    event.preventDefault();
    if (this.collapsed()) this.collapsed.set(false);
    this.split.set(Math.min(this.upperBound(), Math.max(this.lowerBound(), next)));
  }
}
