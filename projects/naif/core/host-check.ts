import { naifWarn } from './warn';

/**
 * Development checks for a component written the way a sibling is written
 * (UIStruct `strctCheckHostInputs`, `strctCheckHostDisplay`): such a slip
 * compiles — a static attribute is only an attribute to Angular — draws the
 * default, and nobody finds out. `<naif-alert variant="warning">` is the
 * kind of thing they catch.
 *
 * Each call site guards itself inline, after the component is drawn, so a
 * production build drops the call and, with it, this file:
 *
 *   afterNextRender(() => {
 *     if (typeof ngDevMode !== 'undefined' && ngDevMode)
 *       naifCheckHostInputs(host, 'naif-badge', { status: 'neutral, accent, success, warning, critical' });
 *   });
 */

/**
 * The input names other Naif components have, and only those: ordinary
 * HTML and ARIA attributes, `class`, `style` and `data-*` are never
 * touched.
 */
const BORROWED = [
  'variant',
  'size',
  'tone',
  'status',
  'type',
  'dense',
  'compact',
  'heading',
  'label',
] as const;

/**
 * Says which borrowed input name the component was given and does not
 * have, and the one it does have for the value written.
 *
 * @param host      the component's own element
 * @param selector  what the message calls it: `naif-alert`
 * @param owns      the component's inputs among those names, each with its
 *                  values as words (`'neutral, success, warning'`), so the
 *                  message can point at the right one
 */
export function naifCheckHostInputs(
  host: HTMLElement,
  selector: string,
  owns: Record<string, string>,
): void {
  const ownNames = Object.keys(owns);
  for (const name of BORROWED) {
    if (!host.hasAttribute(name) || name in owns) continue;
    // The input that takes the value written, when there is one: an
    // alert's variant="warning" means its status.
    const written = host.getAttribute(name)?.trim() ?? '';
    const match =
      ownNames.find((n) =>
        owns[n]
          .split(',')
          .map((v) => v.trim())
          .includes(written),
      ) ?? (ownNames.length === 1 ? ownNames[0] : null);
    const hint = match
      ? ` — did you mean "${match}"? (values: ${owns[match]})`
      : ownNames.length
        ? ` — its inputs are: ${ownNames.map((n) => `"${n}"`).join(', ')}`
        : '';
    naifWarn(
      source(selector),
      `<${selector}> has no "${name}" input${hint}. The attribute was ignored, so the default was drawn.`,
      `host-input:${name}`,
    );
  }
}

/**
 * Says when the page's `display` on the component overrides the one its
 * layout needs — the usual way to give an element a margin, and the usual
 * way to break a flex host. A host not yet in the document (in a closed
 * modal, an unshown tab) is looked at once it is laid out.
 */
export function naifCheckHostDisplay(host: HTMLElement, selector: string, expected: string): void {
  if (!host.isConnected) {
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => {
      if (!host.isConnected) return;
      watch.disconnect();
      naifCheckHostDisplay(host, selector, expected);
    });
    watch.observe(host);
    return;
  }
  const actual = host.ownerDocument.defaultView?.getComputedStyle(host).display;
  // Hidden on purpose (`hidden`, a closed state): nothing is laid out to break.
  if (!actual || actual === expected || actual === 'none') return;
  naifWarn(
    source(selector),
    `<${selector}> needs display: ${expected}, but it computes to ${actual}. ` +
      'Wrap it, or set the margin on a wrapper, rather than changing its display.',
    'host-display',
  );
}

/** The message's source: Naif's own selectors start `naif-`, any other is named as it is. */
function source(selector: string): `naif-${string}` {
  return (selector.startsWith('naif-') ? selector : `naif-${selector}`) as `naif-${string}`;
}
