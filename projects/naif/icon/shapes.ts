/**
 * An icon's drawing as shapes, never as markup (review R-47): the icon
 * builds its SVG element by element, so it needs no `innerHTML` and no
 * `bypassSecurityTrustHtml`, and works where Trusted Types are enforced.
 *
 * A drawing is the inner markup of a 0 0 16 16 SVG. Only shapes and their
 * geometry pass: the elements below, the attributes below. Anything else —
 * a script, an image, an event handler, a link, a style — is left out with
 * its content.
 */

/** One element of a drawing, with its children. */
export interface NaifIconShape {
  readonly tag: string;
  readonly attrs: readonly (readonly [string, string])[];
  readonly children: readonly NaifIconShape[];
}

const ELEMENTS = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
const ATTRIBUTES = new Set([
  'd',
  'x',
  'y',
  'width',
  'height',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'transform',
  'fill',
  'stroke',
  'fill-rule',
  'clip-rule',
  'opacity',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'vector-effect',
]);

const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/g;
const ATTR = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

const parsed = new Map<string, readonly NaifIconShape[]>();

/** The shapes of a drawing, read once per drawing. */
export function naifIconShapes(markup: string): readonly NaifIconShape[] {
  let shapes = parsed.get(markup);
  if (!shapes) {
    shapes = parse(markup);
    parsed.set(markup, shapes);
  }
  return shapes;
}

interface Open {
  tag: string;
  kept: boolean;
  shape: { tag: string; attrs: [string, string][]; children: NaifIconShape[] } | null;
}

function parse(markup: string): readonly NaifIconShape[] {
  const root: NaifIconShape[] = [];
  const stack: Open[] = [];
  /** Inside an element that is left out: everything in it is too. */
  const dropped = () => stack.some((o) => !o.kept);
  const into = () => {
    for (let i = stack.length - 1; i >= 0; i--) if (stack[i].shape) return stack[i].shape!.children;
    return root;
  };
  TAG.lastIndex = 0;
  for (let m = TAG.exec(markup); m; m = TAG.exec(markup)) {
    const [, closing, name, rawAttrs, selfClosing] = m;
    const tag = name.toLowerCase();
    if (closing) {
      const at = stack.map((o) => o.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    const kept = ELEMENTS.has(tag) && !dropped();
    let shape: Open['shape'] = null;
    if (kept) {
      const attrs: [string, string][] = [];
      ATTR.lastIndex = 0;
      for (let a = ATTR.exec(rawAttrs); a; a = ATTR.exec(rawAttrs)) {
        const key = a[1].toLowerCase();
        if (ATTRIBUTES.has(key)) attrs.push([key, a[2] ?? a[3] ?? '']);
      }
      shape = { tag, attrs, children: [] };
      into().push(shape);
    }
    if (!selfClosing) stack.push({ tag, kept, shape });
  }
  return root;
}
