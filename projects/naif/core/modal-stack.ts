/**
 * The modal dialogs open on the page, the topmost last.
 *
 * `showModal()` makes everything outside the dialog inert, the top layer
 * included: a popover shown above an open dialog is seen but cannot be
 * pressed or reached by Tab. What has to stay usable over a modal layer (the
 * toasts) moves into the topmost one while it is open and back after (K-73).
 * The modal layers say here when they open and close; nothing else does,
 * so a dialog of the page's own is not counted.
 *
 * Only a dialog opened with `showModal()` belongs here: where the browser has
 * none, the layer is drawn on `z-index` and nothing outside it is inert.
 */
const open: HTMLElement[] = [];
const watchers = new Set<() => void>();

function tell(): void {
  for (const watcher of [...watchers]) watcher();
}

/** A modal layer was opened with `showModal()`; it is the topmost now. */
export function naifModalOpened(dialog: HTMLElement): void {
  const at = open.indexOf(dialog);
  if (at >= 0) open.splice(at, 1);
  open.push(dialog);
  tell();
}

/**
 * A modal layer is closing. Said before the dialog closes or leaves the
 * page, so what moved into it can move out while it still can.
 */
export function naifModalClosed(dialog: HTMLElement): void {
  const at = open.indexOf(dialog);
  if (at < 0) return;
  open.splice(at, 1);
  tell();
}

/**
 * The topmost modal layer open in this document, or null. One that has left
 * the page without saying so is passed over: nothing can stand in it.
 */
export function naifTopModal(doc: Document): HTMLElement | null {
  for (let i = open.length - 1; i >= 0; i--) {
    if (open[i].ownerDocument === doc && open[i].isConnected) return open[i];
  }
  return null;
}

/** Called at once whenever a modal layer opens or closes; returns the way to stop. */
export function naifWatchModals(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
}
