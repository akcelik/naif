import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  afterNextRender,
  OnDestroy,
  ViewEncapsulation,
  computed,
  createComponent,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { NaifLayer, naifPlace, type NaifPlacement, type NaifSide } from '@akcelik/naif/overlay';

/**
 * The tooltip's look (spec §17): inverse ink — the primary text colour as
 * the ground, the inverse text on it, 12/400, 4 8 of padding, at most 280 px
 * wide. No arrow and no mat: the inverse ink alone sets it apart, the one
 * layer that needs no paper round it. It opens 6 px from its anchor; an
 * invisible bridge spans those 6 px, so the pointer can cross onto the
 * tooltip without it closing (WCAG 1.4.13). Under forced colours the ink is
 * the canvas, and a 1 px edge stands in.
 *
 * The live tooltip carries these styles itself. `naif-tooltip--inline` draws
 * the same ink in the flow of the page — for documentation:
 *
 *   styles: [NAIF_TOOLTIP_STYLES]
 *   <span class="naif-tooltip naif-tooltip--inline" role="tooltip">…</span>
 */
export const NAIF_TOOLTIP_STYLES = `
  .naif-tooltip {
    position: fixed;
    inset: auto;
    z-index: var(--nf-z-tooltip);
    box-sizing: border-box;
    max-width: var(--nf-tooltip-max-w);
    margin: 0;
    padding: 4px 8px;
    border: 0;
    border-radius: 0;
    overflow: visible;
    background: var(--nf-text-primary);
    color: var(--nf-text-inverse);
    font: var(--nf-type-small);
    letter-spacing: var(--nf-type-small-tracking);
    text-align: start;
    overflow-wrap: break-word;
  }
  .naif-tooltip::before {
    content: '';
    position: absolute;
  }
  .naif-tooltip[data-naif-side='above']::before,
  .naif-tooltip[data-naif-side='below']::before {
    left: 0;
    right: 0;
    height: 6px;
  }
  .naif-tooltip[data-naif-side='above']::before {
    top: 100%;
  }
  .naif-tooltip[data-naif-side='below']::before {
    bottom: 100%;
  }
  .naif-tooltip[data-naif-side='after']::before,
  .naif-tooltip[data-naif-side='before']::before {
    top: 0;
    bottom: 0;
    width: 6px;
  }
  .naif-tooltip[data-naif-side='after']::before {
    inset-inline-end: 100%;
  }
  .naif-tooltip[data-naif-side='before']::before {
    inset-inline-start: 100%;
  }
  .naif-tooltip--inline {
    position: relative;
    z-index: auto;
    display: inline-block;
  }
  .naif-tooltip--inline::before {
    content: none;
  }
  @media (forced-colors: active) {
    .naif-tooltip {
      border: 1px solid CanvasText;
    }
  }
`;

/** The one tooltip element of a document; the service fills and places it. */
@Component({
  selector: 'naif-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { class: 'naif-tooltip', role: 'tooltip' },
  styles: [NAIF_TOOLTIP_STYLES],
})
class NaifTooltipPanel {}

/**
 * The side of its element a tooltip opens on (UIStruct's values). `left`
 * and `right` follow the text direction (K-27): `right` opens after the
 * element, `left` before it, and under RTL they change places.
 */
export type NaifTooltipPosition = 'top' | 'bottom' | 'left' | 'right';

const SIDES: Record<NaifTooltipPosition, NaifSide> = {
  top: 'above',
  bottom: 'below',
  left: 'before',
  right: 'after',
};

/** What an anchor's tooltip says, from one source among several. */
interface Source {
  order: number;
  text: () => string | null | undefined;
  position?: () => NaifTooltipPosition | null | undefined;
}

/** An element that has a tooltip, and why it may be showing. */
interface Anchor {
  el: HTMLElement;
  sources: Source[];
  /** The pointer is on the anchor. */
  hover: boolean;
  /** The anchor (or something in it) has keyboard focus. */
  focus: boolean;
  /** Esc put it away: quiet until the pointer and the focus have both left. */
  dismissed: boolean;
  /** A pointer event has reached the anchor: the mouse's own events are its echo. */
  pointer: boolean;
  off: () => void;
}

/** A source attached to an anchor. */
export interface NaifTooltipHandle {
  /** The text may have changed: say it again if it is showing. */
  update(): void;
  /**
   * The element stands for the keyboard's focus without holding it — the
   * active row of a tree or a list told by `aria-activedescendant`: the
   * tooltip comes and goes as if it were focused.
   */
  point(on: boolean): void;
  /** Take the source away; the last one away lets go of the element. */
  detach(): void;
}

/** True when the focus was given by the keyboard (a mouse focus shows nothing). */
function keyboardFocus(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

function addToken(el: Element, attr: string, token: string): void {
  const tokens = (el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean);
  if (!tokens.includes(token)) el.setAttribute(attr, [...tokens, token].join(' '));
}

function removeToken(el: Element, attr: string, token: string): void {
  const tokens = (el.getAttribute(attr) ?? '').split(/\s+/).filter((t) => t && t !== token);
  if (tokens.length) el.setAttribute(attr, tokens.join(' '));
  else el.removeAttribute(attr);
}

/**
 * The tooltips of a document (spec §17): one shared element in `<body>`,
 * `role="tooltip"`, filled and placed for whichever anchor holds it. The
 * `naifTooltip` directive and the components that say why an action is
 * unavailable (`NaifButton`, `NaifTagAdd`) attach to it:
 *
 *   const tip = inject(NaifTooltips).attach(el, () => this.reason());
 *   …  tip.update();   tip.detach();
 *
 * Behaviour, after WCAG 1.4.13:
 * - opens `--nf-delay-tooltip` (400 ms) after the pointer comes onto the
 *   anchor or the keyboard focuses it; closes at once when both have left;
 * - hoverable: the pointer can cross onto the tooltip and rest there;
 * - dismissible: Esc puts it away without moving the pointer or the focus;
 *   the key is the tooltip's alone only while its anchor has the focus,
 *   otherwise it goes on to whatever listens (an open menu, a dialog);
 * - linked: while it belongs to an anchor, the anchor's `aria-describedby`
 *   names it — from the first moment of hover or focus, before it shows.
 *
 * It opens above, centred, 6 px away, and turns below at the top of the
 * screen; a source may ask for another side (`NaifTooltipPosition`), which
 * turns to its opposite at the edge in the same way. In the top layer as a manual popover where the browser has one,
 * else `position: fixed` on `--nf-z-tooltip`. For an anchor in an open
 * dialog it moves into that dialog, which a modal one leaves alone of the
 * page as the only part that is not inert. Living in `<body>`, it takes
 * the anchor's `color-scheme`, language and direction when it shows, so a
 * dark corner of a light page gets a dark tooltip.
 *
 * Several sources on one element are said together, in their order, with
 * " · " between them: an icon button named "Shut down" whose action is not
 * allowed says "Shut down · Requires Compute Operator role".
 */
@Injectable({ providedIn: 'root' })
export class NaifTooltips implements OnDestroy {
  private static next = 0;
  private readonly doc = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly anchors = new Map<HTMLElement, Anchor>();
  private ref: ComponentRef<NaifTooltipPanel> | null = null;
  private layer: NaifLayer | null = null;
  /** The anchor the tooltip belongs to now, shown or about to be. */
  private current: Anchor | null = null;
  private shown = false;
  /** The pointer is on the tooltip itself. */
  private tipHover = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** The tooltip element's id, for `aria-describedby`. */
  readonly id = `naif-tooltip-${NaifTooltips.next++}`;

  /**
   * The tooltip element, once it exists (the first hover or focus creates it).
   * @internal
   */
  get element(): HTMLElement | null {
    return this.ref ? (this.ref.location.nativeElement as HTMLElement) : null;
  }

  /**
   * True while the tooltip is on screen.
   * @internal
   */
  get isShown(): boolean {
    return this.shown;
  }

  /**
   * Give `el` a tooltip saying `text()`; empty text says nothing. `order`
   * places this source among others on the same element (lower first).
   * `position` asks for a side; the first source that asks for one has it,
   * and with none the tooltip opens above.
   */
  attach(
    el: HTMLElement,
    text: () => string | null | undefined,
    order = 0,
    position?: () => NaifTooltipPosition | null | undefined,
  ): NaifTooltipHandle {
    let anchor = this.anchors.get(el);
    if (!anchor) {
      anchor = this.listen(el);
      this.anchors.set(el, anchor);
    }
    const a = anchor;
    const source: Source = { order, text, position };
    a.sources = [...a.sources, source].sort((x, y) => x.order - y.order);
    return {
      update: () => this.update(a),
      point: (on: boolean) => {
        if (a.focus === on) return;
        a.focus = on;
        if (on) this.want(a);
        else this.settle(a);
      },
      detach: () => {
        a.sources = a.sources.filter((s) => s !== source);
        if (a.sources.length) {
          this.update(a);
          return;
        }
        if (this.current === a) this.dissociate();
        a.off();
        this.anchors.delete(el);
      },
    };
  }

  ngOnDestroy(): void {
    this.dissociate();
    for (const a of this.anchors.values()) a.off();
    this.anchors.clear();
    this.layer?.destroy();
    const el = this.element;
    this.ref?.destroy();
    el?.remove();
    this.ref = null;
  }

  private textOf(a: Anchor): string {
    const words: string[] = [];
    for (const s of a.sources) {
      const t = (s.text() ?? '').trim();
      if (t && !words.includes(t)) words.push(t);
    }
    return words.join(' · ');
  }

  /** Where the tooltip opens for `a`: the first side a source asks for, else above. */
  private placementOf(a: Anchor | null): NaifPlacement {
    let side: NaifSide = 'above';
    for (const s of a?.sources ?? []) {
      const p = s.position?.();
      if (p && SIDES[p]) {
        side = SIDES[p];
        break;
      }
    }
    return { side, align: 'center', offset: 6 };
  }

  private listen(el: HTMLElement): Anchor {
    const a: Anchor = {
      el,
      sources: [],
      hover: false,
      focus: false,
      dismissed: false,
      pointer: false,
      off: () => undefined,
    };
    const enter = () => {
      a.hover = true;
      this.want(a);
    };
    const leave = (event: Event) => {
      a.hover = false;
      // Crossing onto the tooltip keeps it: its pointerenter follows.
      const to = (event as MouseEvent).relatedTarget;
      if (this.current === a && to instanceof Node && this.element?.contains(to))
        this.tipHover = true;
      this.settle(a);
    };
    const focusIn = (event: Event) => {
      if (!(event.target instanceof Element) || !keyboardFocus(event.target)) return;
      a.focus = true;
      this.want(a);
    };
    const focusOut = (event: Event) => {
      const to = (event as FocusEvent).relatedTarget;
      if (to instanceof Node && el.contains(to)) return;
      a.focus = false;
      this.settle(a);
    };
    const pointerEnter = () => {
      a.pointer = true;
      enter();
    };
    // UIStruct's tooltip listened for the mouse's events: one that comes with
    // no pointer event before it (a page that sends only those) still counts.
    const mouseEnter = () => {
      if (!a.pointer) enter();
    };
    const mouseLeave = (event: Event) => {
      if (!a.pointer) leave(event);
    };
    el.addEventListener('pointerenter', pointerEnter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('mouseenter', mouseEnter);
    el.addEventListener('mouseleave', mouseLeave);
    el.addEventListener('focusin', focusIn);
    el.addEventListener('focusout', focusOut);
    a.off = () => {
      el.removeEventListener('pointerenter', pointerEnter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('mouseenter', mouseEnter);
      el.removeEventListener('mouseleave', mouseLeave);
      el.removeEventListener('focusin', focusIn);
      el.removeEventListener('focusout', focusOut);
    };
    return a;
  }

  /** The pointer or the focus came: link the anchor now, show it after the delay. */
  private want(a: Anchor): void {
    if (a.dismissed) return;
    const text = this.textOf(a);
    if (!text) return;
    if (this.current !== a) this.dissociate();
    this.current = a;
    const panel = this.panel();
    panel.textContent = text;
    // A tooltip that only repeats the anchor's own name (an icon button's
    // aria-label) would be read twice; it is then for the eye alone.
    if (text.trim() !== a.el.getAttribute('aria-label')?.trim())
      addToken(a.el, 'aria-describedby', this.id);
    if (this.shown) {
      this.layer?.reposition();
      return;
    }
    if (this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.current === a) this.show();
    }, this.delay());
  }

  /** The pointer or the focus left: when nothing holds the tooltip, it goes at once. */
  private settle(a: Anchor): void {
    const held = a.hover || a.focus || (this.current === a && this.tipHover);
    if (held) return;
    a.dismissed = false;
    if (this.current !== a) return;
    this.dissociate();
    // The pointer passed over another anchor while the keyboard rested on
    // one: the tooltip goes back to the focused one.
    for (const other of this.anchors.values())
      if (other.focus && !other.dismissed) {
        this.want(other);
        break;
      }
  }

  private update(a: Anchor): void {
    if (this.current !== a) {
      if ((a.hover || a.focus) && !a.dismissed) this.want(a);
      return;
    }
    const text = this.textOf(a);
    if (!text) {
      this.dissociate();
      return;
    }
    const panel = this.panel();
    if (panel.textContent !== text) panel.textContent = text;
    if (this.shown) this.layer?.reposition();
  }

  private show(): void {
    const a = this.current;
    if (!a || this.shown) return;
    const panel = this.panel();
    // An open modal dialog makes everything outside it inert: there the
    // tooltip could be seen but not hovered (WCAG 1.4.13). It lives in the
    // anchor's dialog while it shows for it, and in <body> otherwise.
    const home = a.el.closest('dialog[open]') ?? this.doc.body;
    if (panel.parentElement !== home) home.appendChild(panel);
    const view = this.doc.defaultView;
    const style = view?.getComputedStyle(a.el);
    // In <body> it inherits nothing from the anchor's corner of the page:
    // take its theme (the tokens are light-dark()), language and direction.
    panel.style.colorScheme = style?.colorScheme ?? '';
    const lang = a.el.closest('[lang]')?.getAttribute('lang');
    if (lang) panel.setAttribute('lang', lang);
    else panel.removeAttribute('lang');
    panel.setAttribute('dir', style?.direction === 'rtl' ? 'rtl' : 'ltr');
    this.shown = true;
    this.layer?.open();
    this.doc.addEventListener('keydown', this.onKeydown, true);
  }

  private hide(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.shown) return;
    this.shown = false;
    this.layer?.close();
    this.doc.removeEventListener('keydown', this.onKeydown, true);
  }

  /** Hide and unlink: the tooltip belongs to no one. */
  private dissociate(): void {
    this.hide();
    this.tipHover = false;
    if (!this.current) return;
    removeToken(this.current.el, 'aria-describedby', this.id);
    this.current = null;
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    const a = this.current;
    if (event.key !== 'Escape' || !a || !this.shown) return;
    a.dismissed = true;
    this.hide();
    // With the focus on the anchor the key was meant for the tooltip; with the
    // focus elsewhere (an open menu) it goes on to that as well.
    if (event.target instanceof Node && a.el.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** `--nf-delay-tooltip`, read from the theme; 400 ms without one. */
  private delay(): number {
    const view = this.doc.defaultView;
    const raw = view
      ? view
          .getComputedStyle(this.doc.documentElement)
          .getPropertyValue('--nf-delay-tooltip')
          .trim()
      : '';
    const m = /^([\d.]+)(ms|s)$/.exec(raw);
    return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : 400;
  }

  private panel(): HTMLElement {
    if (this.ref) return this.ref.location.nativeElement as HTMLElement;
    this.ref = createComponent(NaifTooltipPanel, { environmentInjector: this.injector });
    this.appRef.attachView(this.ref.hostView);
    const el = this.ref.location.nativeElement as HTMLElement;
    el.id = this.id;
    el.hidden = true;
    this.doc.body.appendChild(el);
    const placement = () => this.placementOf(this.current);
    this.layer = new NaifLayer(el, {
      anchor: () => this.current?.el,
      get placement() {
        return placement();
      },
      // It follows its anchor when the page scrolls; a press elsewhere puts it away.
      closeOnScroll: false,
      dismiss: () => {
        if (this.current) this.current.dismissed = true;
        this.hide();
      },
    });
    el.addEventListener('pointerenter', () => {
      this.tipHover = true;
    });
    el.addEventListener('pointerleave', (event) => {
      this.tipHover = false;
      const a = this.current;
      if (!a) return;
      // Back onto the anchor keeps it: the anchor's pointerenter follows.
      if (event.relatedTarget instanceof Node && a.el.contains(event.relatedTarget)) a.hover = true;
      this.settle(a);
    });
    return el;
  }
}

/**
 * A tooltip (spec §17): a word more about the element it is on, in inverse
 * ink above it.
 *
 *   <button naif-button variant="flat" icon="refresh" iconOnly aria-label="Rescan"
 *           naifTooltip="Rescan all CSVs"></button>
 *   <span tabindex="0" [naifTooltip]="bytes + ' bytes'">147 GB</span>
 *
 * Only extra words: the full byte count, the UTC time, the whole of a
 * shortened name, why an action is not allowed. Nothing that must be copied
 * goes in a tooltip, and nothing that is only there. An anchor that is not
 * a control needs `tabindex="0"` so the keyboard reaches it too. An empty
 * text shows nothing. The tooltip is linked with `aria-describedby` while it
 * belongs to the element (see `NaifTooltips`). It opens above; elsewhere
 * with `placement` (UIStruct's `tooltipPosition` is the same, K-62):
 *
 *   <span tabindex="0" naifTooltip="11:02 UTC" placement="right">14:02</span>
 */
@Directive({
  selector: '[naifTooltip]',
})
export class NaifTooltip {
  /** The words; empty says nothing. */
  readonly text = input<string | null | undefined>('', { alias: 'naifTooltip' });
  /** The side it opens on (`top`); it turns to the opposite side at the edge of the screen. */
  readonly placement = input<NaifTooltipPosition | undefined>(undefined);
  /** UIStruct's name for {@link placement}. */
  readonly tooltipPosition = input<NaifTooltipPosition | undefined>(undefined);
  private readonly side = computed(() => this.placement() ?? this.tooltipPosition() ?? 'top');

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tip = inject(NaifTooltips).attach(
      el,
      () => this.text(),
      0,
      () => this.side(),
    );
    effect(() => {
      this.text();
      this.side();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());
  }
}

/**
 * Give a component's own element a Naif tooltip from inside the component:
 * attached once the view is drawn, updated when the words change, let go
 * with the component. Call it in an injection context (a field initialiser
 * or the constructor). It returns the tooltip's id, for an
 * `aria-describedby` on a control inside the anchor — a checkbox's input
 * when the tooltip belongs to its whole row.
 *
 *   private readonly row = viewChild<ElementRef<HTMLElement>>('row');
 *   protected readonly tipId = injectNaifTooltip(
 *     () => this.row()?.nativeElement, () => this.disabledReason(), 1);
 */
export function injectNaifTooltip(
  anchor: () => HTMLElement | null | undefined,
  text: () => string | null | undefined,
  order = 0,
): string {
  const tips = inject(NaifTooltips);
  let handle: NaifTooltipHandle | null = null;
  afterNextRender(() => {
    const el = anchor();
    if (el) handle = tips.attach(el, text, order);
  });
  effect(() => {
    text();
    untracked(() => handle?.update());
  });
  inject(DestroyRef).onDestroy(() => handle?.detach());
  return tips.id;
}

/** The look of a tooltip raised by `naifShowTooltip`, read from the tokens as the shared one's. */
const SHOWN_LOOK: Readonly<Record<string, string>> = {
  position: 'fixed',
  inset: 'auto',
  'z-index': 'var(--nf-z-tooltip)',
  'box-sizing': 'border-box',
  'max-width': 'var(--nf-tooltip-max-w)',
  margin: '0',
  padding: '4px 8px',
  border: '0',
  'border-radius': '0',
  // Under forced colours a transparent outline is drawn: the edge the ink was.
  outline: '1px solid transparent',
  background: 'var(--nf-text-primary)',
  color: 'var(--nf-text-inverse)',
  font: 'var(--nf-type-small)',
  'letter-spacing': 'var(--nf-type-small-tracking)',
  'text-align': 'start',
  'overflow-wrap': 'break-word',
  'pointer-events': 'none',
};

let shownTooltips = 0;

/**
 * Raises a tooltip beside `host` at once and returns the handle that takes
 * it down (UIStruct `strctShowTooltip`): for a component that shows and
 * hides its own words — a reason on its own host, where a `naifTooltip`
 * there would be a second one. Empty `text`: nothing, and `null`.
 *
 *   const tip = naifShowTooltip(el, 'Requires Compute Operator role', 'bottom');
 *   el.setAttribute('aria-describedby', tip.id);   …   tip.dispose();
 *
 * It looks as `naifTooltip`'s does — inverse ink, 12/400, at most 280 px —
 * on the side asked, turned at the edge of the screen, in the anchor's
 * theme, language and direction; in an open dialog it stands inside it.
 * Unlike the shared tooltip it waits for no delay and follows no pointer:
 * the caller shows it, links it (`aria-describedby`) and disposes of it.
 * Prefer `naifTooltip` or `NaifTooltips.attach`, which do all of that.
 */
export function naifShowTooltip(
  host: HTMLElement,
  text: string,
  position: NaifTooltipPosition = 'top',
  doc: Document = host.ownerDocument,
): { id: string; dispose: () => void } | null {
  if (!text) return null;
  const view = doc.defaultView;
  const el = doc.createElement('span');
  const id = `naif-tooltip-shown-${++shownTooltips}`;
  el.id = id;
  el.className = 'naif-tooltip';
  el.setAttribute('role', 'tooltip');
  el.textContent = text;
  for (const [name, value] of Object.entries(SHOWN_LOOK)) el.style.setProperty(name, value);
  // In <body> it inherits nothing from the anchor's corner of the page.
  const style = view?.getComputedStyle(host);
  if (style?.colorScheme) el.style.setProperty('color-scheme', style.colorScheme);
  const lang = host.closest('[lang]')?.getAttribute('lang');
  if (lang) el.setAttribute('lang', lang);
  const rtl = style?.direction === 'rtl';
  el.setAttribute('dir', rtl ? 'rtl' : 'ltr');
  (host.closest('dialog[open]') ?? doc.body).appendChild(el);
  const box = host.getBoundingClientRect();
  const placed = naifPlace(
    box,
    { width: el.offsetWidth, height: el.offsetHeight },
    { width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 },
    { side: SIDES[position] ?? 'above', align: 'center', offset: 6 },
    rtl,
  );
  el.style.setProperty('top', `${placed.top}px`);
  el.style.setProperty('left', `${placed.left}px`);
  el.setAttribute('data-naif-side', placed.side);
  return { id, dispose: () => el.remove() };
}
