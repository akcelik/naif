/**
 * Where an open layer goes (spec §17, decisions K-9, K-13): next to what
 * opened it, the mat's width away (6 px), so the mat meets the anchor and never
 * covers it; turned to the other side at the edge of the screen, and
 * pushed back into view when it fits on neither. Naif's own, with no
 * dependency — the measure UIStruct's `[strctOverlay]` taught, as a pure
 * function first so it can be held by tests without a layout engine.
 */

/** The side of the anchor the layer opens on. `after` and `before` follow the text direction. */
export type NaifSide = 'below' | 'above' | 'after' | 'before';

/** Where along that side: its start, its centre or its end (logical, mirrored under RTL). */
export type NaifAlign = 'start' | 'center' | 'end';

export interface NaifPlacement {
  /** The side to open on; `below` by default. */
  side?: NaifSide;
  /** Where along the side; `start` by default. */
  align?: NaifAlign;
  /** Distance from the anchor in px; `--nf-overlay-offset`, the mat's 6, by default (K-13). */
  offset?: number;
  /** The layer keeps this far inside the viewport, in px; 8 by default. */
  margin?: number;
  /** The layer is at least as wide as the anchor (a select's panel). */
  matchWidth?: boolean;
}

/** A box on the screen, as getBoundingClientRect gives it. */
export interface NaifBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface NaifPlaced {
  top: number;
  left: number;
  /** The side it ended on, after turning at an edge. */
  side: NaifSide;
  /**
   * Set when the layer fits on neither side: the height it is cut to, so it
   * scrolls inside its room rather than covering what opened it.
   */
  maxHeight?: number;
}

const OPPOSITE: Record<NaifSide, NaifSide> = {
  below: 'above',
  above: 'below',
  after: 'before',
  before: 'after',
};

/**
 * Place a layer of `size` next to `anchor` inside `viewport`.
 *
 *   naifPlace(button.getBoundingClientRect(), { width: 240, height: 180 },
 *             { width: innerWidth, height: innerHeight }, { side: 'below', align: 'end' })
 */
export function naifPlace(
  anchor: NaifBox,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: NaifPlacement = {},
  rtl = false,
): NaifPlaced {
  const offset = placement.offset ?? 6;
  const margin = placement.margin ?? 8;
  const align = placement.align ?? 'start';
  const width = placement.matchWidth ? Math.max(size.width, anchor.width) : size.width;
  const height = size.height;
  const right = anchor.left + anchor.width;
  const bottom = anchor.top + anchor.height;

  // Room on each physical side, past the offset and inside the margin.
  const room = {
    below: viewport.height - margin - (bottom + offset),
    above: anchor.top - offset - margin,
    right: viewport.width - margin - (right + offset),
    left: anchor.left - offset - margin,
  };
  const physical = (s: NaifSide): 'below' | 'above' | 'right' | 'left' =>
    s === 'below' || s === 'above' ? s : (s === 'after') !== rtl ? 'right' : 'left';
  const need = (s: NaifSide) => (s === 'below' || s === 'above' ? height : width);

  // Turn at the edge: the asked side if it fits, else its opposite if that
  // fits, else whichever has more room.
  let side = placement.side ?? 'below';
  if (room[physical(side)] < need(side)) {
    const other = OPPOSITE[side];
    if (room[physical(other)] >= need(other) || room[physical(other)] > room[physical(side)])
      side = other;
  }

  // A layer that fits on neither side is cut to its room and scrolls: it
  // never covers its anchor (UIStruct FR-48-10). Beside the anchor, the
  // window's height is the room.
  const vertical = side === 'below' || side === 'above';
  const fits = vertical ? room[physical(side)] : viewport.height - 2 * margin;
  const cut = height > fits ? Math.max(0, Math.floor(fits)) : null;
  const tall = cut ?? height;

  let top: number;
  let left: number;
  if (vertical) {
    top = side === 'below' ? bottom + offset : anchor.top - offset - tall;
    const startEdge = rtl ? right - width : anchor.left;
    const endEdge = rtl ? anchor.left : right - width;
    left =
      align === 'center'
        ? anchor.left + (anchor.width - width) / 2
        : align === 'end'
          ? endEdge
          : startEdge;
  } else {
    left = physical(side) === 'right' ? right + offset : anchor.left - offset - width;
    top =
      align === 'center'
        ? anchor.top + (anchor.height - tall) / 2
        : align === 'end'
          ? bottom - tall
          : anchor.top;
  }

  // Pushed back into view; a layer larger than the view keeps its start edge.
  const clamp = (v: number, size: number, span: number) =>
    Math.max(margin, Math.min(v, span - margin - size));
  const placed: NaifPlaced = {
    top: Math.round(clamp(top, tall, viewport.height)),
    left: Math.round(clamp(left, width, viewport.width)),
    side,
  };
  if (cut !== null) placed.maxHeight = cut;
  return placed;
}

/**
 * Place a layer of `size` at a point — a context menu, where the pointer
 * pressed. The mat's corner meets the point (`offset`, 6 px by default):
 * the layer opens below it and after it in the text direction, and turns
 * to the other side on each axis at the edge of the screen. Too tall for
 * either side, it is cut to the larger room.
 */
export function naifPlaceAt(
  point: { x: number; y: number },
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: NaifPlacement = {},
  rtl = false,
): NaifPlaced {
  const offset = placement.offset ?? 6;
  const margin = placement.margin ?? 8;
  const { width, height } = size;

  const room = {
    right: viewport.width - margin - (point.x + offset),
    left: point.x - offset - margin,
    below: viewport.height - margin - (point.y + offset),
    above: point.y - offset - margin,
  };
  // After the point in the text direction; before it when only that fits.
  const after = rtl ? 'left' : 'right';
  const before = rtl ? 'right' : 'left';
  const along = room[after] >= width || room[after] >= room[before] ? after : before;
  const left = along === 'right' ? point.x + offset : point.x - offset - width;

  let side: NaifSide = 'below';
  if (room.below < height && room.above > room.below) side = 'above';
  const fits = room[side];
  const cut = height > fits ? Math.max(0, Math.floor(fits)) : null;
  const tall = cut ?? height;
  const top = side === 'below' ? point.y + offset : point.y - offset - tall;

  const clamp = (v: number, size: number, span: number) =>
    Math.max(margin, Math.min(v, span - margin - size));
  const placed: NaifPlaced = {
    top: Math.round(clamp(top, tall, viewport.height)),
    left: Math.round(clamp(left, width, viewport.width)),
    side,
  };
  if (cut !== null) placed.maxHeight = cut;
  return placed;
}

/**
 * Place `panel` next to `anchor` now: it reads both boxes, writes the
 * panel's `top` and `left` (the panel is `position: fixed`, `.naif-layer`)
 * and its `data-naif-side`. With `matchWidth` the panel's `min-width` is the
 * anchor's width.
 */
export function naifPosition(
  anchor: Element,
  panel: HTMLElement,
  placement: NaifPlacement = {},
  at?: { x: number; y: number } | null,
): NaifPlaced {
  const box = anchor.getBoundingClientRect();
  if (placement.matchWidth) panel.style.minWidth = `${Math.round(box.width)}px`;
  // Measured whole: a cut from the last placing would make it look smaller.
  panel.style.maxHeight = '';
  panel.style.overflowY = '';
  const view = panel.ownerDocument.defaultView;
  const rtl = view ? view.getComputedStyle(anchor).direction === 'rtl' : false;
  const size = { width: panel.offsetWidth, height: panel.offsetHeight };
  const viewport = { width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 };
  const placed = at
    ? naifPlaceAt(at, size, viewport, placement, rtl)
    : naifPlace(box, size, viewport, placement, rtl);
  panel.style.top = `${placed.top}px`;
  panel.style.left = `${placed.left}px`;
  if (placed.maxHeight !== undefined) {
    panel.style.maxHeight = `${placed.maxHeight}px`;
    panel.style.overflowY = 'auto';
  }
  panel.setAttribute('data-naif-side', placed.side);
  return placed;
}
