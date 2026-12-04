/**
 * The focus and the page under a layer that holds the keyboard: a dialog,
 * a drawer, the command palette, a tour, the shell's drawer (spec §17).
 * One copy for every entry point that needs them (K-29, K-52).
 */

/** What can take focus, in document order. */
const TABBABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'summary',
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',');

/**
 * Drawn, so it can take the focus: a closed popover (a select's panel), a
 * closed dialog or anything `display: none` cannot. The browser says so;
 * where it cannot (jsdom), everything not hidden counts.
 */
function drawn(el: HTMLElement): boolean {
  const check = (el as { checkVisibility?: () => boolean }).checkVisibility;
  return typeof check === 'function' ? check.call(el) : true;
}

/** Seen and reachable: not hidden, not inert, drawn. */
export function naifShown(el: HTMLElement): boolean {
  return !el.closest('[hidden], [inert]') && drawn(el);
}

/** What takes the focus inside `root`, in Tab's order: shown, not `tabindex="-1"`. */
export function naifTabbables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && naifShown(el),
  );
}

/**
 * The focus goes back to `el`; one that can no longer be seen — an item of
 * a menu that closed when the layer opened — gives way to the control that
 * opens what held it (`aria-controls`), so the focus does not fall to the
 * page (review §6).
 */
export function naifFocusBack(el: HTMLElement | null | undefined, doc: Document): void {
  if (!el?.isConnected) return;
  if (naifShown(el)) {
    el.focus();
    return;
  }
  for (let up = el.parentElement; up; up = up.parentElement) {
    if (!up.id) continue;
    const id = up.id.replace(/["\\]/g, '\\$&');
    const control = doc.querySelector<HTMLElement>(`[aria-controls~="${id}"]`);
    if (control && naifShown(control)) {
      control.focus();
      return;
    }
  }
}

/** Tab and Shift+Tab go round inside `root`; call it on a Tab keydown. */
export function naifWrapTab(event: KeyboardEvent, root: HTMLElement): void {
  const stops = naifTabbables(root);
  if (!stops.length) {
    event.preventDefault();
    return;
  }
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = root.ownerDocument.activeElement;
  const inside = active instanceof Node && root.contains(active);
  if (event.shiftKey && (!inside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (!inside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * The page under an open modal layer does not scroll (spec §17, `block`).
 * One lock for any number of open layers; the inline values come back when
 * the last one closes. Where the page had a scrollbar, the body takes its
 * width as padding, so nothing under the scrim moves — and the scrim still
 * covers the whole window.
 */
let locks = 0;
let saved = { overflow: '', padding: '' };
export function naifLockScroll(doc: Document): void {
  if (locks++ > 0) return;
  const root = doc.documentElement;
  const body = doc.body;
  const view = doc.defaultView;
  saved = {
    overflow: root.style.getPropertyValue('overflow'),
    padding: body.style.getPropertyValue('padding-right'),
  };
  // No layout (a test DOM) reads a client width of 0: no scrollbar to stand in for.
  const bar = view && root.clientWidth > 0 ? view.innerWidth - root.clientWidth : 0;
  if (view && bar > 0) {
    const padding = parseFloat(view.getComputedStyle(body).paddingRight) || 0;
    body.style.setProperty('padding-right', `${padding + bar}px`);
  }
  root.style.setProperty('overflow', 'hidden');
}

/** Let go of one lock; the page scrolls again when the last one goes. */
export function naifUnlockScroll(doc: Document): void {
  if (locks === 0 || --locks > 0) return;
  const restore = (el: HTMLElement, name: string, value: string) =>
    value ? el.style.setProperty(name, value) : el.style.removeProperty(name);
  restore(doc.documentElement, 'overflow', saved.overflow);
  restore(doc.body, 'padding-right', saved.padding);
}

/**
 * A press on the scrim of a modal `<dialog>`: on the browser's backdrop (the
 * target is the dialog, outside its box) or on a scrim of our own
 * (`data-naif-scrim`). A press on a layer outside the dialog — a toast in
 * <body>, which a modal dialog makes inert — reaches the dialog as a press
 * on its backdrop; it was meant for the layer, not for the scrim (review R-15).
 */
export function naifOnScrim(event: MouseEvent, panel: HTMLElement): boolean {
  const target = event.target as Element | null;
  if (target?.hasAttribute?.('data-naif-scrim')) return true;
  if (target !== panel) return false;
  const box = panel.getBoundingClientRect();
  const x = event.clientX;
  const y = event.clientY;
  const outside = x < box.left || x > box.right || y < box.top || y > box.bottom;
  if (!outside) return false;
  for (const el of Array.from(panel.ownerDocument.querySelectorAll('[popover]'))) {
    if (panel.contains(el) || !el.matches(':popover-open')) continue;
    const r = el.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return false;
  }
  return true;
}
