/*
 * A `'fill'` grid's height, as UIStruct measured it: the room left for its rows
 * in the nearest scrolling ancestor, and what has to be watched so that the
 * room is measured again whenever it changes. Kept apart from the component:
 * it is geometry, not the grid.
 */

/** The nearest ancestor that scrolls vertically; null when the window does. */
export function naifFillPane(host: HTMLElement, view: Window): HTMLElement | null {
  for (let el = host.parentElement; el; el = el.parentElement) {
    const oy = view.getComputedStyle(el).overflowY;
    if (oy === 'auto' || oy === 'scroll') return el;
  }
  return null;
}

const px = (v: string | null | undefined): number => parseFloat(v || '0') || 0;

/**
 * How much height is left for the rows, in px, read in the viewport's
 * coordinates; null when the grid has no box yet (hidden, mid-hydration, or
 * no layout engine), for a cap made of no geometry is worse than none.
 *
 * The pane's content box, less where the rows start, less what the grid
 * draws under them, less what the page has after the grid up to
 * the pane: the siblings below each level, the row gap a flex or grid column
 * puts between them, and the padding and border that close each holder in
 * between. Only what lies below counts: a sibling beside the grid in a flex
 * row takes no height from it, nor does one taken out of the flow. Sizes are
 * summed, never positions, so a footer pushed down by free space does not
 * take that space back from the rows.
 */
export function naifFillRoom(host: HTMLElement, scroll: HTMLElement, view: Window): number | null {
  const hostBox = host.getBoundingClientRect();
  if (hostBox.width === 0 && hostBox.height === 0) return null;
  const rows = scroll.getBoundingClientRect();
  const pane = naifFillPane(host, view);
  let top = 0;
  let bottom = view.innerHeight ?? 0;
  if (pane) {
    // The content box, not the border box: a border left in scrolled the
    // pane by a pixel or two (UIStruct).
    const cs = view.getComputedStyle(pane);
    const r = pane.getBoundingClientRect();
    top = r.top + px(cs.borderTopWidth) + px(cs.paddingTop);
    bottom = r.bottom - px(cs.borderBottomWidth) - px(cs.paddingBottom);
  }
  // Scrolled past, the rows start above the pane; its top is the edge then.
  const rowsTop = Math.max(rows.top, top);
  // What the grid draws under its rows: the pager, the action bar.
  const footer = Math.max(0, hostBox.bottom - rows.bottom);
  let after = 0;
  for (let el: HTMLElement = host; el.parentElement && el !== pane; el = el.parentElement) {
    const parent = el.parentElement;
    const edge = el.getBoundingClientRect().bottom;
    let below = 0;
    for (let s = el.nextElementSibling; s; s = s.nextElementSibling) {
      const box = s.getBoundingClientRect();
      if (box.height === 0 || box.top < edge - 1) continue;
      const position = view.getComputedStyle(s).position;
      if (position === 'absolute' || position === 'fixed') continue;
      after += box.height;
      below++;
    }
    const pcs = view.getComputedStyle(parent);
    if (below && /flex|grid/.test(pcs.display)) after += px(pcs.rowGap) * below;
    // A holder between the grid and the pane closes under it.
    if (parent !== pane) after += px(pcs.paddingBottom) + px(pcs.borderBottomWidth);
  }
  return bottom - rowsTop - footer - after;
}

/**
 * Watches everything that decides a `'fill'` grid's room, and measures it
 * again once per frame when any of it changes (UIStruct watched the parent,
 * the pane and the window):
 * - every holder from the grid up to the pane, and the pane itself: a pane
 *   or a column that shrinks;
 * - every sibling at each of those levels, above and below: a band inserted
 *   above, a footer that grows;
 * - the holders' children: a sibling added or removed is watched in turn;
 * - the window: a pane sized in `vh` changes with it, and nothing in between
 *   reports a resize.
 *
 * Out of Angular: a resize anywhere on the page runs no change detection.
 * The measurement waits for the next frame, never inside the observer's own
 * callback, so a cap that changes a watched size is not a ResizeObserver
 * loop; the next measurement finds the same room and stops there.
 */
export class NaifFillWatch {
  private resize: ResizeObserver | null = null;
  private mutation: MutationObserver | null = null;
  private frame: number | null = null;
  private on = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly view: Window,
    private readonly measure: () => void,
  ) {}

  /** Watch; the holder measures once itself, so that a grid is capped in its first frame. */
  start(): void {
    if (this.on) return;
    this.on = true;
    const { ResizeObserver: RO, MutationObserver: MO } = this.view as Window & typeof globalThis;
    if (typeof RO === 'function') this.resize = new RO(this.schedule);
    if (typeof MO === 'function') this.mutation = new MO(this.rewire);
    this.view.addEventListener('resize', this.schedule);
    this.wire();
  }

  stop(): void {
    if (!this.on) return;
    this.on = false;
    this.resize?.disconnect();
    this.mutation?.disconnect();
    this.resize = this.mutation = null;
    this.view.removeEventListener('resize', this.schedule);
    if (this.frame !== null) this.cancel(this.frame);
    this.frame = null;
  }

  /** Measure in the next frame; any number of changes in one frame measure once. */
  readonly schedule = (): void => {
    if (!this.on || this.frame !== null) return;
    this.frame = this.request(() => {
      this.frame = null;
      if (this.on) this.measure();
    });
  };

  private readonly rewire = (): void => {
    if (!this.on) return;
    this.resize?.disconnect();
    this.mutation?.disconnect();
    this.wire();
    this.schedule();
  };

  private wire(): void {
    const pane = naifFillPane(this.host, this.view);
    for (let el: HTMLElement = this.host; el.parentElement && el !== pane; el = el.parentElement) {
      const parent = el.parentElement;
      this.resize?.observe(parent);
      this.mutation?.observe(parent, { childList: true });
      for (const s of Array.from(parent.children)) if (s !== el) this.resize?.observe(s);
    }
  }

  private request(fn: () => void): number {
    return typeof this.view.requestAnimationFrame === 'function'
      ? this.view.requestAnimationFrame(fn)
      : this.view.setTimeout(fn, 16);
  }

  private cancel(id: number): void {
    if (typeof this.view.cancelAnimationFrame === 'function') this.view.cancelAnimationFrame(id);
    else this.view.clearTimeout(id);
  }
}
