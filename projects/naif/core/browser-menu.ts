/** A field: its menu is the browser's (paste, spelling). */
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * Whether a right-button press should open the browser's own menu, not a
 * Naif context menu (K-46): with Shift held (to open a link in a new tab,
 * to inspect), in a field (to paste), or on selected text (to copy it —
 * text stays selectable, and the right button does not take its copy
 * away). The context menu directive and the datagrid's rows ask this.
 */
export function naifBrowserMenu(event: MouseEvent): boolean {
  if (event.shiftKey) return true;
  const target = event.target;
  if (!(target instanceof Node)) return false;
  const element = target instanceof Element ? target : target.parentElement;
  if (element?.closest(EDITABLE)) return true;
  const selection = target.ownerDocument?.getSelection();
  if (!selection || selection.isCollapsed) return false;
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i);
    if (range.intersectsNode(target) && range.toString().trim()) return true;
  }
  return false;
}

/** Whether a key asks for a context menu: the Menu key, or Shift+F10. */
export function naifMenuKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
}

/** A field, where the keys and the right button are the browser's. */
export function naifInField(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest(EDITABLE);
}
