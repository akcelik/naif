import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifPlacement, NaifPlaced, naifPosition } from './position';

/**
 * The one look of everything that opens over the page — menu, select panel,
 * toast; the dialog builds on it (spec §17, decision K-9). A layer is a sheet
 * laid on the page: `surface-sheet`, no edge and no line, separated from what
 * is under it by the mat — 6 px of the ground's colour around it, which cuts
 * the lines beneath so the panel never reads as part of the table it opened
 * over. The mat is a spread with no blur, the only outer box-shadow the line
 * language allows. Under forced colours the mat is gone and a 1 px edge
 * stands in.
 *
 * A component that opens a layer puts these styles in its own `styles` and
 * the class `naif-layer` on its panel:
 *
 *   styles: [NAIF_LAYER_STYLES, `…`]
 *
 * `naif-layer--inline` draws the same sheet in the flow of the page — for
 * documentation and tests, where a layer is shown open in place.
 */
export const NAIF_LAYER_STYLES = `
  .naif-layer {
    position: fixed;
    inset: auto;
    z-index: var(--nf-z-popover);
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    overflow: visible;
    background: var(--nf-surface-sheet);
    color: var(--nf-text-primary);
    font: var(--nf-type-body);
    box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
  }
  .naif-layer--inline {
    position: relative;
    z-index: auto;
  }
  @media (forced-colors: active) {
    .naif-layer {
      box-shadow: none;
      border: 1px solid CanvasText;
    }
  }
`;

/** Why a layer asks to close. Escape is the component's own: it knows where focus goes. */
export type NaifDismissReason = 'outside' | 'scroll';

export interface NaifLayerOptions {
  /**
   * What opened the layer; it is placed next to this and counts as inside.
   * An anchor that takes no presses (`pointer-events: none`, a box laid
   * over the opener) counts by its box.
   */
  anchor: () => Element | null | undefined;
  /**
   * A point to open at in place of the anchor's side — a context menu, where
   * the pointer pressed (viewport px). The anchor still counts as inside.
   */
  at?: () => { x: number; y: number } | null | undefined;
  placement?: NaifPlacement;
  /** The layer asks to close: a press outside it, a scroll of the page under it. */
  dismiss?: (reason: NaifDismissReason) => void;
  /** More elements that count as inside — a submenu's panel. */
  inside?: () => readonly (Element | null | undefined)[];
  /**
   * A scroll of the page under the layer closes it — menus and selects
   * (`true`, the default). With `false` the layer follows its anchor.
   */
  closeOnScroll?: boolean;
}

/** True where the browser has the Popover API (the top layer for non-modal layers). */
function hasPopover(el: HTMLElement): boolean {
  return typeof (el as HTMLElement & { showPopover?: unknown }).showPopover === 'function';
}

/**
 * One open layer: shows its panel above everything, keeps it next to its
 * anchor and says when it should close.
 *
 *   const layer = new NaifLayer(panelEl, {
 *     anchor: () => triggerEl,
 *     placement: { side: 'below', align: 'start' },
 *     dismiss: () => this.open.set(false),
 *   });
 *   layer.open();   … layer.close();   layer.destroy();
 *
 * The panel goes into the browser's top layer as a manual popover: it stays
 * where it is in the document — so it inherits the theme and the language of
 * its place — but draws above everything, free of any ancestor's overflow or
 * transform. Where there is no Popover API it is `position: fixed` on
 * `--nf-z-popover`, shown and hidden with the `hidden` attribute.
 */
export class NaifLayer {
  private shown = false;
  private readonly popover: boolean;
  private readonly doc: Document;

  constructor(
    readonly panel: HTMLElement,
    private readonly options: NaifLayerOptions,
  ) {
    this.doc = panel.ownerDocument;
    this.popover = hasPopover(panel);
    // A panel may start with `hidden` so it never flashes before this runs;
    // as a popover it is hidden by being closed, and `hidden` would keep it so.
    if (this.popover) {
      panel.setAttribute('popover', 'manual');
      panel.hidden = false;
    } else {
      panel.hidden = true;
    }
  }

  get isOpen(): boolean {
    return this.shown;
  }

  /** Show the panel and place it. */
  open(): NaifPlaced | null {
    if (!this.shown) {
      this.shown = true;
      if (typeof ngDevMode !== 'undefined' && ngDevMode) this.warnIfInert();
      if (this.popover) {
        if (!this.panel.matches(':popover-open')) this.panel.showPopover();
      } else {
        this.panel.hidden = false;
      }
      this.doc.addEventListener('pointerdown', this.onPointerDown, true);
      this.doc.defaultView?.addEventListener('scroll', this.onScroll, true);
      this.doc.defaultView?.addEventListener('resize', this.onResize);
    }
    return this.reposition();
  }

  /** Place the panel again — after its content changed size. */
  reposition(): NaifPlaced | null {
    const anchor = this.options.anchor();
    if (!this.shown || !anchor) return null;
    return naifPosition(anchor, this.panel, this.options.placement, this.options.at?.());
  }

  /** Hide the panel. */
  close(): void {
    if (!this.shown) return;
    this.shown = false;
    this.unlisten();
    if (this.popover) {
      if (this.panel.matches(':popover-open')) this.panel.hidePopover();
    } else {
      this.panel.hidden = true;
    }
  }

  /** Close and let go: call from the owner's ngOnDestroy. */
  destroy(): void {
    this.close();
  }

  /**
   * A layer opened from inside a modal dialog but written outside it is
   * inert there: seen, never reached. Say so (UIStruct BUG-50-04).
   */
  private warnIfInert(): void {
    const dialog = this.options.anchor()?.closest('dialog[open]');
    if (!dialog || dialog.contains(this.panel) || !dialog.matches(':modal')) return;
    const owner =
      this.panel.closest('naif-dropdown, naif-select, naif-combobox')?.localName ?? 'naif-dropdown';
    naifWarn(
      owner as `naif-${string}`,
      'A menu or panel opened from inside a modal dialog is written outside it, ' +
        'where the dialog makes it inert. Write it inside the <naif-modal>.',
    );
  }

  private unlisten(): void {
    this.doc.removeEventListener('pointerdown', this.onPointerDown, true);
    this.doc.defaultView?.removeEventListener('scroll', this.onScroll, true);
    this.doc.defaultView?.removeEventListener('resize', this.onResize);
  }

  private contains(target: EventTarget | null): boolean {
    if (!(target instanceof Node)) return false;
    const inside = [this.panel, this.options.anchor(), ...(this.options.inside?.() ?? [])];
    return inside.some((el) => !!el && el.contains(target));
  }

  private readonly onPointerDown = (event: Event): void => {
    if (!this.contains(event.target) && !this.onAnchorBox(event)) this.options.dismiss?.('outside');
  };

  /**
   * A press in the anchor's box, where the anchor takes no presses itself:
   * a box given in place of an element (a menu panel's `anchorRect`), laid
   * over what opened the menu. The press is on the opener, as with an
   * element anchor, so the opener's own click decides — pressed again, it
   * closes the menu rather than the press closing it and the click opening
   * it again.
   */
  private onAnchorBox(event: Event): boolean {
    const anchor = this.options.anchor();
    if (!(anchor instanceof HTMLElement) || !('clientX' in event)) return false;
    const view = this.doc.defaultView;
    if (!view || view.getComputedStyle(anchor).pointerEvents !== 'none') return false;
    const box = anchor.getBoundingClientRect();
    const { clientX: x, clientY: y } = event as MouseEvent;
    return (
      box.width > 0 &&
      box.height > 0 &&
      x >= box.left &&
      x <= box.right &&
      y >= box.top &&
      y <= box.bottom
    );
  }

  private readonly onScroll = (event: Event): void => {
    // A list scrolling inside the layer is the layer's own business.
    if (event.target instanceof Node && this.contains(event.target)) return;
    if (this.options.closeOnScroll === false) this.reposition();
    else this.options.dismiss?.('scroll');
  };

  private readonly onResize = (): void => {
    this.reposition();
  };
}
