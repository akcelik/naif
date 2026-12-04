import { naifPlace, naifPlaceAt } from './position';

describe('naifPlace', () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 200, height: 120 };
  // A trigger in the middle of the screen: 100 × 32 at (400, 300).
  const anchor = { top: 300, left: 400, width: 100, height: 32 };

  it("opens below the anchor, 6 px away — the mat's width — at its start", () => {
    expect(naifPlace(anchor, size, view)).toEqual({ top: 338, left: 400, side: 'below' });
  });

  it('takes the offset it is given', () => {
    expect(naifPlace(anchor, size, view, { offset: 4 }).top, 'offset').toBe(336);
  });

  it('aligns to the end and the centre', () => {
    expect(naifPlace(anchor, size, view, { align: 'end' }).left, 'end').toBe(300);
    expect(naifPlace(anchor, size, view, { align: 'center' }).left, 'center').toBe(350);
  });

  it('mirrors start and end under RTL', () => {
    expect(naifPlace(anchor, size, view, {}, true).left, 'rtl start').toBe(300);
    expect(naifPlace(anchor, size, view, { align: 'end' }, true).left, 'rtl end').toBe(400);
  });

  it('turns above at the bottom edge of the screen', () => {
    const low = { ...anchor, top: 720 };
    expect(naifPlace(low, size, view)).toEqual({ top: 594, left: 400, side: 'above' });
  });

  it('turns below at the top edge when it was asked to open above', () => {
    const high = { ...anchor, top: 40 };
    expect(naifPlace(high, size, view, { side: 'above' }).side).toBe('below');
  });

  it('opens after the anchor and turns before it at the right edge', () => {
    expect(naifPlace(anchor, size, view, { side: 'after' }), 'after').toEqual({
      top: 300,
      left: 506,
      side: 'after',
    });
    const edge = { ...anchor, left: 860 };
    expect(naifPlace(edge, size, view, { side: 'after' }), 'turned').toEqual({
      top: 300,
      left: 654,
      side: 'before',
    });
  });

  it('pushes a layer back into view, keeping the margin', () => {
    const corner = { top: 300, left: 950, width: 40, height: 32 };
    expect(naifPlace(corner, size, view).left, 'right edge').toBe(792);
    expect(naifPlace({ ...anchor, left: -50 }, size, view).left, 'left edge').toBe(8);
  });

  it('on neither side it takes the roomier one, cut to its room: never over the anchor', () => {
    const tall = { width: 200, height: 500 };
    const placed = naifPlace({ ...anchor, top: 420 }, tall, view);
    expect(placed.side).toBe('above');
    expect(placed.top, 'from the margin').toBe(8);
    expect(placed.maxHeight, 'down to the offset above the anchor (FR-48-10)').toBe(406);
    expect(placed.top + placed.maxHeight!).toBe(420 - 6);
  });

  it('a menu taller than a small window scrolls inside it', () => {
    const small = { width: 320, height: 256 };
    const menu = { width: 200, height: 300 };
    const placed = naifPlace({ top: 20, left: 20, width: 100, height: 32 }, menu, small);
    expect(placed.side).toBe('below');
    expect(placed.top).toBe(58);
    expect(placed.maxHeight, 'to the bottom margin').toBe(256 - 8 - 58);
  });

  it('a side layer taller than the window is cut to the window', () => {
    const placed = naifPlace(anchor, { width: 200, height: 900 }, view, { side: 'after' });
    expect(placed.top).toBe(8);
    expect(placed.maxHeight).toBe(800 - 16);
  });

  it('is at least as wide as the anchor with matchWidth', () => {
    const wide = { top: 300, left: 400, width: 320, height: 32 };
    // A 200 px panel under a 320 px trigger, end-aligned: measured as 320.
    expect(naifPlace(wide, size, view, { matchWidth: true, align: 'end' }).left).toBe(400);
  });
});

describe('naifPlaceAt (a context menu, K-46)', () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 200, height: 120 };

  it("puts the mat's corner on the point: below it, after it", () => {
    expect(naifPlaceAt({ x: 400, y: 300 }, size, view)).toEqual({
      top: 306,
      left: 406,
      side: 'below',
    });
  });

  it('opens before the point under RTL', () => {
    expect(naifPlaceAt({ x: 400, y: 300 }, size, view, {}, true).left).toBe(194);
  });

  it('turns on each axis at the edge of the screen', () => {
    // At the right edge it opens to the left of the point; at the bottom, above it.
    expect(naifPlaceAt({ x: 900, y: 750 }, size, view)).toEqual({
      top: 624,
      left: 694,
      side: 'above',
    });
    // Under RTL at the left edge, it opens to the right.
    expect(naifPlaceAt({ x: 50, y: 300 }, size, view, {}, true).left).toBe(56);
  });

  it('too tall for either side: cut to the larger room, never over the point', () => {
    const placed = naifPlaceAt({ x: 400, y: 300 }, { width: 200, height: 900 }, view);
    expect(placed.side).toBe('below');
    expect(placed.top).toBe(306);
    expect(placed.maxHeight).toBe(800 - 8 - 306);
  });
});
