import {
  ChangeDetectionStrategy,
  Component,
  Renderer2,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  signal,
  type InputSignal,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NAIF_GLYPH_ICONS, NAIF_ICONS, NAIF_ICON_ALIASES, NaifIconKey } from './glyphs';
import { NaifIconShape, naifIconShapes } from './shapes';

/**
 * The pen an icon is drawn with (spec §21): an object glyph 1.1, an interface
 * icon 1.3, a chevron 1.5 — the same at every size, because the drawing
 * carries `vector-effect: non-scaling-stroke`.
 */
export type NaifIconWeight = 'glyph' | 'ui' | 'chevron';

/**
 * App icons, by name, drawn on the same 16 grid. A signal: an icon drawn
 * before its name was registered is drawn when it is (review R-45).
 */
const registered = signal<ReadonlyMap<string, string>>(new Map());

/** The drawing for a name: its own, never one the object prototype has ("constructor"). */
/** A Naif name as it is; a UIStruct name as the Naif name it stands for. */
function naifName(name: string): string {
  return Object.hasOwn(NAIF_ICON_ALIASES, name) ? NAIF_ICON_ALIASES[name] : name;
}

function drawingOf(name: string): string | undefined {
  const own = naifName(name);
  return Object.hasOwn(NAIF_ICONS, own)
    ? (NAIF_ICONS as Record<string, string>)[own]
    : registered().get(name);
}

/**
 * Add an icon of your own, as the inner markup of a 0 0 16 16 drawing:
 *
 *   registerNaifIcon('rack-unit', '<rect x="2.5" y="6" width="11" height="4"/>');
 *
 * The markup is read for its shapes, never inserted as HTML: only shape
 * elements (`path`, `rect`, `circle`, `ellipse`, `line`, `polyline`,
 * `polygon`, `g`) and their geometry are drawn, anything else is left out
 * (review R-47). A built-in name keeps its
 * drawing: the library's meaning of "host" is the same in every app. An icon
 * already on screen is drawn the moment its name is registered.
 */
export function registerNaifIcon(name: string, markup: string): void {
  if (Object.hasOwn(NAIF_ICONS, name)) {
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      naifWarn(
        'naif-icon',
        `"${name}" is a built-in icon; the registration is ignored and the built-in drawn. ` +
          'Register yours under a name of its own.',
        `built-in\u0000${name}`,
      );
    return;
  }
  registered.update((icons) => new Map(icons).set(name, markup));
}

/** The weight a name is drawn with when the call site does not give one. */
export function naifIconWeight(name: string): NaifIconWeight {
  const own = naifName(name);
  if (own.startsWith('chev-')) return 'chevron';
  return NAIF_GLYPH_ICONS.has(own) ? 'glyph' : 'ui';
}

/**
 * A Naif icon:
 *
 *   <naif-icon name="host" />                      decorative, 16px, glyph pen
 *   <naif-icon name="refresh" [size]="14" />
 *   <naif-icon name="warning" label="Warning" />   meaningful: role="img"
 *
 * Left without a size it takes `--naif-icon-size` from around it — a button
 * sets 14px — and otherwise 16px. Without a label it is hidden from assistive
 * technology, which is what an icon beside its own words should be; an
 * icon-only button carries the label on the button, not here (spec §21).
 */
@Component({
  selector: 'naif-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  // The SVG is built element by element (see the constructor): no
  // innerHTML, no trust bypass, Trusted Types allowed (review R-47).
  template: '',
  host: {
    class: 'naif-icon',
    '[class.naif-icon--glyph]': "shownWeight() === 'glyph'",
    '[class.naif-icon--chevron]': "shownWeight() === 'chevron'",
    '[style.--naif-icon-size.px]': 'size() ?? null',
  },
  styles: [
    `
      .naif-icon {
        display: inline-flex;
        flex: none;
        width: var(--naif-icon-size, var(--nf-icon));
        height: var(--naif-icon-size, var(--nf-icon));
        line-height: 0;
      }
      .naif-icon > svg {
        display: block;
        width: 100%;
        height: 100%;
        stroke-width: var(--nf-icon-stroke-ui);
      }
      /* The pen is the same at 12px and at 24px. vector-effect does not
         inherit, so it is set on the shapes, which are what draw. */
      .naif-icon > svg * {
        vector-effect: non-scaling-stroke;
      }
      .naif-icon--glyph > svg {
        stroke-width: var(--nf-icon-stroke-glyph);
      }
      .naif-icon--chevron > svg {
        stroke-width: var(--nf-icon-stroke-chevron);
      }
    `,
  ],
})
export class NaifIcon {
  private readonly renderer = inject(Renderer2);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  /** Built-in name (`NaifIconName`) or one added with `registerNaifIcon`. */
  readonly name: InputSignal<NaifIconKey> = input.required<NaifIconKey>();
  /** Size in px: 12, 14, 15, 16, 20 or 24 (spec §21). Unset: inherited, else 16. */
  readonly size = input<number | undefined>(undefined);
  /** The pen; unset, it follows the name (`naifIconWeight`). */
  readonly weight = input<NaifIconWeight | undefined>(undefined);
  /** Accessible name. Empty: decorative and hidden from assistive technology. */
  readonly label = input('');

  /** @internal */
  readonly shownWeight = computed<NaifIconWeight>(
    () => this.weight() ?? naifIconWeight(this.name()),
  );

  private readonly shapes = computed<readonly NaifIconShape[]>(() => {
    const name = this.name();
    const drawing = drawingOf(name);
    if (typeof ngDevMode !== 'undefined' && ngDevMode && drawing === undefined)
      naifWarn(
        'naif-icon',
        `Unknown icon "${name}" — it renders empty. Built-in names are ` +
          `NAIF_ICON_NAMES (type NaifIconName); add your own with registerNaifIcon().`,
      );
    return naifIconShapes(drawing ?? '');
  });

  constructor() {
    const r = this.renderer;
    // One drawing surface: the one rendered on the server is taken over.
    const found = this.host.querySelector(':scope > svg');
    const svg: Element = found ?? r.createElement('svg', 'svg');
    const fixed: [string, string][] = [
      ['viewBox', '0 0 16 16'],
      ['fill', 'none'],
      ['stroke', 'currentColor'],
      ['stroke-linecap', 'butt'],
      ['stroke-linejoin', 'miter'],
      ['focusable', 'false'],
    ];
    for (const [k, v] of fixed) r.setAttribute(svg, k, v);
    if (!found) r.appendChild(this.host, svg);

    effect(() => {
      const label = this.label();
      if (label) {
        r.setAttribute(svg, 'role', 'img');
        r.setAttribute(svg, 'aria-label', label);
        r.removeAttribute(svg, 'aria-hidden');
      } else {
        r.removeAttribute(svg, 'role');
        r.removeAttribute(svg, 'aria-label');
        r.setAttribute(svg, 'aria-hidden', 'true');
      }
    });
    effect(() => {
      const shapes = this.shapes();
      while (svg.firstChild) r.removeChild(svg, svg.firstChild);
      for (const shape of shapes) r.appendChild(svg, this.build(shape));
    });
  }

  private build(shape: NaifIconShape): Element {
    const el = this.renderer.createElement(shape.tag, 'svg') as Element;
    for (const [k, v] of shape.attrs) this.renderer.setAttribute(el, k, v);
    for (const child of shape.children) this.renderer.appendChild(el, this.build(child));
    return el;
  }
}
