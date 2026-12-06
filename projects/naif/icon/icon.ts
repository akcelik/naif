import {
  ChangeDetectionStrategy,
  Component,
  Renderer2,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  signal,
  type Provider,
} from '@angular/core';
import { type NaifStatus, ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import {
  NAIF_GLYPH_ICONS,
  NAIF_ICONS,
  NAIF_ICON_ALIASES,
  NaifIconKey,
  NaifIconName,
} from './glyphs';
import { NaifIconShape, naifIconShapes } from './shapes';

/**
 * The pen an icon is drawn with (spec §21): an object glyph 1.1, an interface
 * icon 1.3, a chevron 1.5 — the same at every size, because the drawing
 * carries `vector-effect: non-scaling-stroke`.
 */
export type NaifIconWeight = 'glyph' | 'ui' | 'chevron';

/**
 * The glyph's own tone (UIStruct's `StrctIconStatus`): `neutral` takes the
 * colour around it; the others draw the glyph in their status colour —
 * `success` status-ok, `warning` status-watch, `critical` status-critical,
 * `info` the accent. Colour alone is never the message: pair it with a
 * mark (`badge`) or a word.
 */
export type NaifIconStatus = 'neutral' | 'info' | 'success' | 'warning' | 'critical';

/** UIStruct's size names, against Naif's icon sizes (spec §21): 12 · 14 · 16 · 20 · 24 px. */
export type NaifIconSizeName = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<NaifIconSizeName, number> = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24 };

/**
 * A mark on the glyph (UIStruct's `StrctIconBadge`), drawn as Naif's status
 * dot: the object's health in the top corner — `success`, `warning`,
 * `critical`, `info`, `unknown` (a dashed ring: not judged), `inherit` (the
 * glyph's own colour) — or its power in the bottom one: `running`, `paused`,
 * `off` (a ring).
 */
export type NaifIconBadge =
  | 'none'
  | 'success'
  | 'warning'
  | 'critical'
  | 'running'
  | 'paused'
  | 'off'
  | 'info'
  | 'unknown'
  | 'inherit';

/**
 * A mode the operator put the object in, as opposed to its health: it takes
 * no new work. Drawn as a small square in the bottom corner — the one shape
 * no status dot has — solid in maintenance, dashed on its way there.
 */
export type NaifIconMode = 'none' | 'maintenance' | 'maintenanceEntering';

/**
 * Built-in names drawn in another hand (UIStruct's `StrctIconSet`). Naif
 * keeps its own drawing of every built-in name — "host" means the same in
 * every app — so a set draws only the names Naif does not have; its ends,
 * corners and marks are Naif's (square, mitred, dots).
 */
export interface NaifIconSet {
  /** The set's name, for galleries and tests. */
  readonly name: string;
  /** Inner markup by icon name, on the same 0 0 16 16 grid. */
  readonly glyphs: Readonly<Partial<Record<string, string>>>;
  /** How the set's strokes end and meet. Taken; Naif draws butt ends and mitred corners. */
  readonly linecap: 'round' | 'butt' | 'square';
  readonly linejoin: 'round' | 'miter' | 'bevel';
  /** How state marks are drawn. Taken; Naif's marks are status dots. */
  readonly marks?: 'shape' | 'dot';
}

/**
 * Icon defaults an app states once (UIStruct's `StrctIconDefaults`):
 *
 *   providers: [provideNaifIconDefaults({ set: NAIF_NAIF_ICON_SET })]
 *
 * `set` may be a function, read the way a computed reads.
 */
export interface NaifIconDefaults {
  set?: NaifIconSet | null | (() => NaifIconSet | null);
}

export const NAIF_ICON_DEFAULTS = new InjectionToken<NaifIconDefaults>('NAIF_ICON_DEFAULTS');

/** Provides `NaifIconDefaults`, as a value or from a factory run in an injection context. */
export function provideNaifIconDefaults(
  defaults: NaifIconDefaults | (() => NaifIconDefaults),
): Provider {
  return typeof defaults === 'function'
    ? { provide: NAIF_ICON_DEFAULTS, useFactory: defaults }
    : { provide: NAIF_ICON_DEFAULTS, useValue: defaults };
}

/**
 * The Naif hand (UIStruct's `STRCT_NAIF_ICON_SET`): every built-in name as
 * Naif draws it. Naif always draws this way; providing it changes nothing.
 */
export const NAIF_NAIF_ICON_SET: NaifIconSet = {
  name: 'naif',
  glyphs: NAIF_ICONS,
  linecap: 'butt',
  linejoin: 'miter',
  marks: 'dot',
};

/**
 * App icons, by name, drawn on the same 16 grid. A signal: an icon drawn
 * before its name was registered is drawn when it is (review R-45).
 */
const registered = signal<ReadonlyMap<string, string>>(new Map());

/**
 * What was registered with `{ raw: true }`, as given (UIStruct's
 * `STRCT_RAW_ICONS`), for reading. It is drawn through the same shape
 * reader as every icon (see `registerNaifIcon`).
 */
export const NAIF_RAW_ICONS: Readonly<Record<string, string>> = {};

/** A Naif name as it is; a UIStruct name as the Naif name it stands for. */
function naifName(name: string): string {
  return Object.hasOwn(NAIF_ICON_ALIASES, name)
    ? NAIF_ICON_ALIASES[name as keyof typeof NAIF_ICON_ALIASES]
    : name;
}

/** The drawing for a name: its own, never one the object prototype has ("constructor"). */
function drawingOf(name: string, set: NaifIconSet | null): string | undefined {
  const own = naifName(name);
  if (Object.hasOwn(NAIF_ICONS, own)) return (NAIF_ICONS as Record<string, string>)[own];
  const fromSet = set && Object.hasOwn(set.glyphs, name) ? set.glyphs[name] : undefined;
  return fromSet ?? registered().get(name);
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
 *
 * `{ raw: true }` (UIStruct's full-SVG icon) takes a whole `<svg>`: its
 * shapes are drawn on the 16 grid in Naif's pen and ink. Its own colours,
 * fills and view box are not drawn — colour is state (spec §9).
 */
export function registerNaifIcon(
  name: string,
  markup: string,
  options: { raw?: boolean } = {},
): void {
  if (Object.hasOwn(NAIF_ICONS, naifName(name))) {
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      naifWarn(
        'naif-icon',
        `"${name}" is a built-in icon; the registration is ignored and the built-in drawn. ` +
          'Register yours under a name of its own.',
        `built-in\u0000${name}`,
      );
    return;
  }
  let drawing = markup;
  if (options.raw) {
    (NAIF_RAW_ICONS as Record<string, string>)[name] = markup;
    drawing = markup
      .replace(/^\s*<svg\b[^>]*>/i, '')
      .replace(/<\/svg>\s*$/i, '')
      // Its own inks go; what is left is drawn in the icon's colour.
      .replace(/\s(fill|stroke)\s*=\s*("[^"]*"|'[^']*')/gi, (attr, _k, value: string) =>
        /^["'](none|currentColor)["']$/i.test(value) ? attr : '',
      );
  }
  registered.update((icons) => new Map(icons).set(name, drawing));
}

/** The weight a name is drawn with when the call site does not give one. */
export function naifIconWeight(name: string): NaifIconWeight {
  const own = naifName(name);
  if (own.startsWith('chev-')) return 'chevron';
  return NAIF_GLYPH_ICONS.has(own) ? 'glyph' : 'ui';
}

/** The default words of a mode, after the icon's name (UIStruct's). */
function modeWords(mode: NaifIconMode): string {
  return mode === 'maintenance'
    ? 'in maintenance'
    : mode === 'maintenanceEntering'
      ? 'entering maintenance'
      : '';
}

/**
 * A Naif icon:
 *
 *   <naif-icon name="host" />                         decorative, 16px, glyph pen
 *   <naif-icon name="refresh" [size]="14" />
 *   <naif-icon name="warning" ariaLabel="Warning" />  meaningful: role="img"
 *   <naif-icon name="host" badge="critical" />        a host with an alarm
 *   <naif-icon name="bell" [count]="7" />             a bell that says 7
 *
 * Left without a size it takes `--naif-icon-size` from around it — a button
 * sets 14px — and otherwise 16px. Without an `ariaLabel` it is hidden from
 * assistive technology, which is what an icon beside its own words should
 * be; an icon-only button carries the label on the button, not here (spec
 * §21). `strictName` (UIStruct's) is the same name typed as a built-in only.
 *
 * Marks: a `badge` is Naif's status dot in a corner, a `mode` a small
 * square, a `count` the number beside the glyph in its status colour (as
 * the notification centre's bell says it). A count wins over the marks.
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
    '[class.naif-icon--info]': "status() === 'info'",
    '[class.naif-icon--success]': "status() === 'success'",
    '[class.naif-icon--warning]': "status() === 'warning'",
    '[class.naif-icon--critical]': "status() === 'critical'",
    '[class.naif-icon--marked]': '!!marks().length',
    '[class.naif-icon--counted]': 'countText() !== null',
    '[style.--naif-icon-size.px]': 'sizePx() ?? null',
  },
  styles: [
    `
      .naif-icon {
        display: inline-flex;
        flex: none;
        align-items: center;
        width: var(--naif-icon-size, var(--nf-icon));
        height: var(--naif-icon-size, var(--nf-icon));
        line-height: 0;
      }
      .naif-icon > svg {
        display: block;
        flex: none;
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
      /* The glyph's own tone: colour is state (spec §9). */
      .naif-icon--info {
        color: var(--nf-accent);
      }
      .naif-icon--success {
        color: var(--nf-status-ok);
      }
      .naif-icon--warning {
        color: var(--nf-status-watch);
      }
      .naif-icon--critical {
        color: var(--nf-status-critical);
      }

      /* Marks: Naif's status dot in a corner, over the glyph. A 1 px ring of
         the sheet keeps the dot apart from the strokes under it. */
      .naif-icon--marked {
        position: relative;
      }
      .naif-icon__mark {
        position: absolute;
        inset-inline-end: -1px;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-icon-mark, var(--nf-text-tertiary));
        box-shadow: 0 0 0 1px var(--nf-surface-sheet);
      }
      .naif-icon__mark--top {
        inset-block-start: -1px;
      }
      .naif-icon__mark--bottom {
        inset-block-end: -1px;
      }
      .naif-icon__mark--success,
      .naif-icon__mark--running {
        --naif-icon-mark: var(--nf-status-ok);
      }
      .naif-icon__mark--warning,
      .naif-icon__mark--paused {
        --naif-icon-mark: var(--nf-status-watch);
      }
      .naif-icon__mark--critical {
        --naif-icon-mark: var(--nf-status-critical);
      }
      .naif-icon__mark--info {
        --naif-icon-mark: var(--nf-accent);
      }
      .naif-icon__mark--inherit {
        --naif-icon-mark: currentColor;
      }
      /* off: a ring — what is closed. unknown: a dashed ring, never green. */
      .naif-icon__mark--off {
        background: var(--nf-surface-sheet);
        box-shadow:
          inset 0 0 0 1px var(--nf-text-tertiary),
          0 0 0 1px var(--nf-surface-sheet);
      }
      .naif-icon__mark--unknown {
        background: var(--nf-surface-sheet);
        border: 1px dashed var(--nf-text-tertiary);
      }
      /* A mode: a square, the one shape no status dot has. */
      .naif-icon__mark--maintenance,
      .naif-icon__mark--maintenanceEntering {
        border-radius: 0;
        background: var(--nf-surface-sheet);
        border: 1px solid var(--nf-text-tertiary);
      }
      .naif-icon__mark--maintenanceEntering {
        border-style: dashed;
      }

      /* A count: the number beside the glyph, in its status colour. */
      .naif-icon--counted {
        width: auto;
        gap: var(--nf-space-2);
      }
      .naif-icon--counted > svg {
        width: var(--naif-icon-size, var(--nf-icon));
        height: var(--naif-icon-size, var(--nf-icon));
      }
      .naif-icon__count {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-primary);
      }
      .naif-icon__count--accent {
        color: var(--nf-accent);
      }
      .naif-icon__count--success {
        color: var(--nf-status-ok);
      }
      .naif-icon__count--warning {
        color: var(--nf-status-watch);
      }
      .naif-icon__count--critical {
        color: var(--nf-status-critical);
        font-weight: 600;
      }

      @media (forced-colors: active) {
        .naif-icon__mark {
          forced-color-adjust: none;
          --naif-icon-mark: CanvasText;
          box-shadow: 0 0 0 1px Canvas;
          outline: 1px solid transparent;
        }
        .naif-icon__mark:is(.naif-icon__mark--off, .naif-icon__mark--unknown) {
          background: Canvas;
          border: 1px solid GrayText;
        }
        .naif-icon__mark--unknown {
          border-style: dashed;
        }
        .naif-icon__mark:is(.naif-icon__mark--maintenance, .naif-icon__mark--maintenanceEntering) {
          background: Canvas;
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifIcon {
  private readonly renderer = inject(Renderer2);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly defaults = inject(NAIF_ICON_DEFAULTS, { optional: true });

  /** Built-in name (`NaifIconName`, Naif's or UIStruct's) or one added with `registerNaifIcon`. */
  readonly name = input<NaifIconKey>('');
  /**
   * The same name typed as a built-in only (UIStruct's): a mistyped name is
   * a build error under strict templates. Wins over `name` when both are set.
   */
  readonly strictName = input<NaifIconName | null>(null);
  /**
   * Size in px — 12, 14, 15, 16, 20 or 24 (spec §21) — or UIStruct's name:
   * `xs` 12, `sm` 14, `md` 16, `lg` 20, `xl` 24. Unset: inherited, else 16.
   */
  readonly size = input<number | NaifIconSizeName | undefined>(undefined);
  /** The glyph's own tone; `neutral` takes the colour around it. */
  readonly status = input<NaifIconStatus>('neutral');
  /**
   * UIStruct's pen in px. Taken, not drawn: Naif's pen follows `weight`
   * (1.1 · 1.3 · 1.5, spec §21).
   */
  readonly strokeWidth = input(1.4);
  /** The pen; unset, it follows the name (`naifIconWeight`). */
  readonly weight = input<NaifIconWeight | undefined>(undefined);
  /** A status dot on the glyph: health in the top corner, power in the bottom one. */
  readonly badge = input<NaifIconBadge>('none');
  /** A mode the operator chose, in the bottom corner; it wins over `lifecycle`. */
  readonly mode = input<NaifIconMode>('none');
  /** The object's power, in the bottom corner: `running`, `paused`, `off`. */
  readonly lifecycle = input<'none' | 'running' | 'paused' | 'off'>('none');
  /** The mode's words, joined to the icon's name when it has one (i18n). */
  readonly modeLabel = input<(mode: NaifIconMode) => string>(modeWords);
  /** Accessible name. Empty: decorative and hidden from assistive technology. */
  readonly ariaLabel = input('');
  /**
   * A count beside the glyph — "a bell with seven alarms says 7". `null` or
   * `0` draws nothing; a count replaces the marks. Above `countMax` it reads
   * "99+".
   */
  readonly count = input<number | null>(null);
  /** The highest number shown in full; above it the count reads "<max>+". */
  readonly countMax = input(99);
  /** The count's status colour. */
  readonly countStatus = input<NaifStatus>('critical');
  /** How the count reads to assistive technology, after `ariaLabel`. */
  readonly countLabel = input<(n: number) => string>((n) => `${n} new`);

  /** The name drawn: `strictName` wins when set. */
  protected readonly iconName = computed<string>(() => this.strictName() ?? this.name());

  /** @internal */
  readonly shownWeight = computed<NaifIconWeight>(
    () => this.weight() ?? naifIconWeight(this.iconName()),
  );

  /** The size in pixels, whether it was given as a number or as a name. */
  protected readonly sizePx = computed<number | undefined>(() => {
    const given = this.size();
    if (given === undefined || given === null) return undefined;
    return typeof given === 'number' ? given : SIZES[given];
  });

  /** The count's text, or null when there is nothing to say. */
  protected readonly countText = computed<string | null>(() => {
    const n = this.count();
    if (n == null || n <= 0) return null;
    const max = this.countMax();
    return n > max ? `${max}+` : String(n);
  });

  /** The marks drawn, as their class words: [top, bottom], each optional. */
  protected readonly marks = computed<readonly string[]>(() => {
    if (this.countText() !== null) return [];
    const marks: string[] = [];
    const badge = this.badge();
    const lifecycle = this.lifecycle();
    const mode = this.mode();
    const power = badge === 'running' || badge === 'paused' || badge === 'off';
    // Each mark also carries UIStruct's class (naif-icon__badge--…,
    // naif-icon__mode--…), a hook for UIStruct applications (K-69).
    const dot = (state: string) =>
      `naif-icon__mark--${state} naif-icon__badge naif-icon__badge--${state}`;
    if (badge !== 'none' && !power) marks.push(`top ${dot(badge)}`);
    if (mode !== 'none')
      marks.push(`bottom naif-icon__mark--${mode} naif-icon__mode naif-icon__mode--${mode}`);
    else if (power) marks.push(`bottom ${dot(badge)}`);
    else if (lifecycle !== 'none') marks.push(`bottom ${dot(lifecycle)}`);
    return marks;
  });

  /** The name the glyph carries: its own, plus the mode and the count. */
  protected readonly accessibleLabel = computed(() => {
    const base = this.ariaLabel();
    if (!base) return '';
    const parts = [base];
    const mode = this.mode();
    if (mode !== 'none') parts.push(this.modeLabel()(mode));
    const n = this.count();
    if (n != null && n > 0) parts.push(this.countLabel()(n));
    return parts.filter(Boolean).join(', ');
  });

  private readonly iconSet = computed<NaifIconSet | null>(() => {
    const set = this.defaults?.set;
    return (typeof set === 'function' ? set() : set) ?? null;
  });

  private readonly shapes = computed<readonly NaifIconShape[]>(() => {
    const name = this.iconName();
    const drawing = drawingOf(name, this.iconSet());
    if (typeof ngDevMode !== 'undefined' && ngDevMode && name !== '' && drawing === undefined)
      naifWarn(
        'naif-icon',
        `Unknown icon "${name}" — it renders empty. Built-in names are ` +
          `NAIF_ICON_NAMES (type NaifIconName); add your own with registerNaifIcon().`,
      );
    return naifIconShapes(drawing ?? '');
  });

  constructor() {
    const r = this.renderer;
    // One drawing surface: the one rendered on the server is taken over;
    // its marks are built again.
    const found = this.host.querySelector(':scope > svg');
    for (const old of Array.from(this.host.children))
      if (old !== found) r.removeChild(this.host, old);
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
      const label = this.accessibleLabel();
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

    // The marks and the count, after the drawing; hidden from assistive
    // technology — the name says them.
    let extras: Element[] = [];
    effect(() => {
      const marks = this.marks();
      const text = this.countText();
      const status = this.countStatus();
      for (const el of extras) r.removeChild(this.host, el);
      extras = [];
      for (const mark of marks) {
        const el = r.createElement('span') as Element;
        r.setAttribute(el, 'class', `naif-icon__mark naif-icon__mark--${mark}`);
        r.setAttribute(el, 'aria-hidden', 'true');
        extras.push(el);
      }
      if (text !== null) {
        const el = r.createElement('span') as Element;
        r.setAttribute(el, 'class', `naif-icon__count naif-icon__count--${status}`);
        r.setAttribute(el, 'aria-hidden', 'true');
        r.appendChild(el, r.createText(text));
        extras.push(el);
      }
      for (const el of extras) r.appendChild(this.host, el);
    });
  }

  private build(shape: NaifIconShape): Element {
    const el = this.renderer.createElement(shape.tag, 'svg') as Element;
    for (const [k, v] of shape.attrs) this.renderer.setAttribute(el, k, v);
    for (const child of shape.children) this.renderer.appendChild(el, this.build(child));
    return el;
  }
}
