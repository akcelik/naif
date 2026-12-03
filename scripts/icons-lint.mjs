/**
 * The Naif icon set, held to its drawing rules (docs/naif/naif-spec.md §21).
 *
 * Every glyph in `glyphs.ts` is checked, as drawn:
 *
 *   1. it is nothing but self-closing `path`, `line`, `polyline`, `rect` and
 *      `circle` elements, each with its geometry attributes only — no
 *      `transform`, `clip-path`, `mask`, `stroke-width`, `stroke-dasharray`,
 *      colour, `style` or `class`: the pen and the ink come from the
 *      component;
 *   2. the one fill is a dot: a `circle` with `fill="currentColor"
 *      stroke="none"` and a radius under 1.4;
 *   3. no `rx`/`ry` — a rect has square corners;
 *   4. every point it draws lies inside 1.5–14.5. Paths are parsed and
 *      walked, curves and arcs sampled, so a bulge past the margin is caught
 *      where a scan of the numbers in the string would not see it;
 *   5. each definition is under 1 KB;
 *   6. <naif-icon> builds the svg itself — `viewBox="0 0 16 16"`, `fill="none"`,
 *      square ends and mitred corners, and sets `vector-effect:
 *      non-scaling-stroke` on what it draws.
 *
 * The set is read by compiling the module on its own: it has no import.
 * There is no SVGO step — the drawings are written by hand at their final
 * size, and no pass merges their paths.
 *
 * Usage: node scripts/icons-lint.mjs
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const SET_FILE = resolve('projects/naif/src/lib/icon/glyphs.ts');
const ICON_FILE = resolve('projects/naif/src/lib/icon/icon.ts');
const MIN = 1.5;
const MAX = 14.5;
const EPS = 1e-6;
const DOT_MAX_R = 1.4;
const MAX_BYTES = 1024;

const ALLOWED = {
  path: ['d'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  rect: ['x', 'y', 'width', 'height'],
  circle: ['cx', 'cy', 'r'],
};

async function loadSet() {
  const js = ts.transpileModule(readFileSync(SET_FILE, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = mkdtempSync(join(tmpdir(), 'icons-lint-'));
  try {
    const file = join(dir, 'glyphs.mjs');
    writeFileSync(file, js);
    return (await import(pathToFileURL(file).href)).NAIF_ICONS;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Splits a glyph into its elements; null when anything else is in it. */
function elements(markup) {
  const out = [];
  const re = /<([a-z]+)((?:\s+[a-zA-Z:-]+="[^"]*")*)\s*\/>/g;
  let at = 0;
  for (const m of markup.matchAll(re)) {
    if (m.index !== at) return null;
    at = m.index + m[0].length;
    const attrs = Object.fromEntries(
      [...m[2].matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
    );
    out.push({ tag: m[1], attrs });
  }
  return at === markup.length ? out : null;
}

const NUM = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y;

/** Every point a path's `d` draws through, curves and arcs sampled. */
function pathPoints(d) {
  const pts = [];
  let i = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  const num = () => {
    skip();
    NUM.lastIndex = i;
    const m = NUM.exec(d);
    if (!m) throw new Error(`number expected at ${i} in "${d}"`);
    i = NUM.lastIndex;
    return parseFloat(m[0]);
  };
  // Arc flags may be written without separators ("a1 1 0 01 2 0").
  const flag = () => {
    skip();
    const c = d[i++];
    if (c !== '0' && c !== '1') throw new Error(`arc flag expected at ${i - 1} in "${d}"`);
    return c === '1';
  };
  const more = () => {
    skip();
    return i < d.length && /[-+.\d]/.test(d[i]);
  };
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let cmd = '';
  let prevCtrl = null;
  const add = (px, py) => pts.push([px, py]);
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    for (let k = 1; k <= 24; k++) {
      const t = k / 24;
      const u = 1 - t;
      add(
        u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
        u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
      );
    }
  };
  const quad = (x1, y1, x2, y2) => {
    for (let k = 1; k <= 24; k++) {
      const t = k / 24;
      const u = 1 - t;
      add(u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2);
    }
  };
  // SVG 1.1 F.6.5: endpoint to centre parameterisation, radii scaled up when
  // the chord is longer than the ellipse allows.
  const arc = (rx, ry, phiDeg, large, sweep, x2, y2) => {
    if (rx === 0 || ry === 0) return add(x2, y2);
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    const phi = (phiDeg * Math.PI) / 180;
    const cos = Math.cos(phi);
    const sin = Math.sin(phi);
    const dx = (x - x2) / 2;
    const dy = (y - y2) / 2;
    const x1p = cos * dx + sin * dy;
    const y1p = -sin * dx + cos * dy;
    const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lambda > 1) {
      rx *= Math.sqrt(lambda);
      ry *= Math.sqrt(lambda);
    }
    const num2 = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let co = Math.sqrt(Math.max(0, num2 / den));
    if (large === sweep) co = -co;
    const cxp = (co * rx * y1p) / ry;
    const cyp = (-co * ry * x1p) / rx;
    const cx = cos * cxp - sin * cyp + (x + x2) / 2;
    const cy = sin * cxp + cos * cyp + (y + y2) / 2;
    const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && dt > 0) dt -= 2 * Math.PI;
    if (sweep && dt < 0) dt += 2 * Math.PI;
    for (let k = 1; k <= 48; k++) {
      const t = t1 + (dt * k) / 48;
      add(
        cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin,
        cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos,
      );
    }
  };
  skip();
  while (i < d.length) {
    if (/[a-zA-Z]/.test(d[i])) cmd = d[i++];
    else if (!cmd) throw new Error(`command expected in "${d}"`);
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    let ctrl = null;
    switch (cmd.toUpperCase()) {
      case 'M':
        x = ox + num();
        y = oy + num();
        sx = x;
        sy = y;
        add(x, y);
        cmd = rel ? 'l' : 'L'; // further pairs are line-tos
        break;
      case 'L':
        x = ox + num();
        y = oy + num();
        add(x, y);
        break;
      case 'H':
        x = ox + num();
        add(x, y);
        break;
      case 'V':
        y = oy + num();
        add(x, y);
        break;
      case 'C': {
        const x1 = ox + num();
        const y1 = oy + num();
        const x2 = ox + num();
        const y2 = oy + num();
        const x3 = ox + num();
        const y3 = oy + num();
        cubic(x1, y1, x2, y2, x3, y3);
        [x, y, ctrl] = [x3, y3, [x2, y2, 'C']];
        break;
      }
      case 'S': {
        const [x1, y1] =
          prevCtrl?.[2] === 'C' ? [2 * x - prevCtrl[0], 2 * y - prevCtrl[1]] : [x, y];
        const x2 = ox + num();
        const y2 = oy + num();
        const x3 = ox + num();
        const y3 = oy + num();
        cubic(x1, y1, x2, y2, x3, y3);
        [x, y, ctrl] = [x3, y3, [x2, y2, 'C']];
        break;
      }
      case 'Q': {
        const x1 = ox + num();
        const y1 = oy + num();
        const x2 = ox + num();
        const y2 = oy + num();
        quad(x1, y1, x2, y2);
        [x, y, ctrl] = [x2, y2, [x1, y1, 'Q']];
        break;
      }
      case 'T': {
        const [x1, y1] =
          prevCtrl?.[2] === 'Q' ? [2 * x - prevCtrl[0], 2 * y - prevCtrl[1]] : [x, y];
        const x2 = ox + num();
        const y2 = oy + num();
        quad(x1, y1, x2, y2);
        [x, y, ctrl] = [x2, y2, [x1, y1, 'Q']];
        break;
      }
      case 'A': {
        const rx = num();
        const ry = num();
        const phi = num();
        const large = flag();
        const sweep = flag();
        const x2 = ox + num();
        const y2 = oy + num();
        arc(rx, ry, phi, large, sweep, x2, y2);
        [x, y] = [x2, y2];
        break;
      }
      case 'Z':
        x = sx;
        y = sy;
        add(x, y);
        break;
      default:
        throw new Error(`unknown command ${cmd} in "${d}"`);
    }
    prevCtrl = ctrl;
    if (cmd.toUpperCase() === 'Z') {
      skip();
      cmd = '';
      continue;
    }
    if (!more()) cmd = '';
    skip();
  }
  return pts;
}

/** Problems with one glyph, as sentences. */
function lintGlyph(markup) {
  const problems = [];
  if (Buffer.byteLength(markup) >= MAX_BYTES)
    problems.push(`${Buffer.byteLength(markup)} bytes (limit ${MAX_BYTES})`);
  const els = elements(markup);
  if (!els) return [...problems, 'markup is not a run of self-closing shape elements'];
  if (!els.length) return [...problems, 'draws nothing'];
  // The drawing's extent, reported once per glyph and edge.
  const worst = new Map();
  const out = (what, v) => {
    if (v >= MIN - EPS && v <= MAX + EPS) return;
    const edge = v < MIN ? `${what} below` : `${what} above`;
    const prev = worst.get(edge);
    if (
      prev === undefined ||
      Math.abs(v - (v < MIN ? MIN : MAX)) > Math.abs(prev - (v < MIN ? MIN : MAX))
    )
      worst.set(edge, v);
  };
  for (const { tag, attrs } of els) {
    const allowed = ALLOWED[tag];
    if (!allowed) {
      problems.push(`<${tag}> is not one of ${Object.keys(ALLOWED).join(', ')}`);
      continue;
    }
    const isDot = tag === 'circle' && ('fill' in attrs || 'stroke' in attrs);
    for (const key of Object.keys(attrs)) {
      if (allowed.includes(key)) continue;
      if (isDot && (key === 'fill' || key === 'stroke')) continue;
      problems.push(`<${tag}> carries ${key}="${attrs[key]}"`);
    }
    const n = (k) => {
      const v = Number(attrs[k]);
      if (attrs[k] === undefined || !Number.isFinite(v))
        problems.push(`<${tag}> ${k} is not a number`);
      return v;
    };
    switch (tag) {
      case 'path':
        try {
          pathPoints(attrs.d ?? '').forEach(([px, py]) => {
            out('path x', px);
            out('path y', py);
          });
        } catch (e) {
          problems.push(String(e.message));
        }
        break;
      case 'line':
        out('line x', n('x1'));
        out('line y', n('y1'));
        out('line x', n('x2'));
        out('line y', n('y2'));
        break;
      case 'polyline': {
        const v = (attrs.points ?? '')
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        if (v.length < 4 || v.length % 2 || v.some((c) => !Number.isFinite(c)))
          problems.push('<polyline> points are not pairs of numbers');
        v.forEach((c, k) => out(`polyline ${k % 2 ? 'y' : 'x'}`, c));
        break;
      }
      case 'rect': {
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n);
        if (!(w > 0 && h > 0)) problems.push('<rect> has no area');
        out('rect x', x);
        out('rect y', y);
        out('rect right', x + w);
        out('rect bottom', y + h);
        break;
      }
      case 'circle': {
        const [cx, cy, r] = ['cx', 'cy', 'r'].map(n);
        if (isDot) {
          if (attrs.fill !== 'currentColor' || attrs.stroke !== 'none')
            problems.push('a filled circle must be fill="currentColor" stroke="none"');
          if (!(r < DOT_MAX_R))
            problems.push(`a filled circle of radius ${r} is not a dot (< ${DOT_MAX_R})`);
        }
        out('circle left', cx - r);
        out('circle right', cx + r);
        out('circle top', cy - r);
        out('circle bottom', cy + r);
        break;
      }
    }
  }
  for (const [edge, v] of worst)
    problems.push(`${edge.split(' ')[0]} reaches ${+v.toFixed(2)}, outside ${MIN}–${MAX}`);
  return problems;
}

const failures = [];
const glyphs = await loadSet();
if (!glyphs || typeof glyphs !== 'object') {
  console.error('icons-lint: NAIF_ICONS was not found in glyphs.ts.');
  process.exit(1);
}
const names = Object.keys(glyphs).sort();
for (const name of names) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) failures.push(`${name}: a name is kebab-case`);
  for (const p of lintGlyph(glyphs[name])) failures.push(`${name}: ${p}`);
}

// The wrapper every glyph is drawn in.
const icon = readFileSync(ICON_FILE, 'utf8');
// The svg is built in code (review R-47): its fixed attributes are pairs,
// ['viewBox', '0 0 16 16'], in the component's constructor.
const fixedAttr = (k, v) => new RegExp(`\\['${k}',\\s*'${v}'\\]`).test(icon);
if (!fixedAttr('viewBox', '0 0 16 16'))
  failures.push('icon.ts: the svg is not viewBox="0 0 16 16"');
if (!fixedAttr('fill', 'none')) failures.push('icon.ts: the svg is not fill="none"');
if (!fixedAttr('stroke-linecap', 'butt')) failures.push('icon.ts: ends are not butt');
if (!fixedAttr('stroke-linejoin', 'miter')) failures.push('icon.ts: corners are not mitred');
// …and it is the shape vocabulary that draws, never markup (R-47).
if (/innerHTML|bypassSecurityTrust/.test(icon.replace(/\/\/.*$/gm, '')))
  failures.push('icon.ts: a drawing goes in as markup (innerHTML or a trust bypass)');
if (!/\.naif-icon > svg \*\s*\{\s*vector-effect: non-scaling-stroke;/.test(icon))
  failures.push('icon.ts: the drawn shapes are not vector-effect: non-scaling-stroke');

// The rules have to be able to fail: a glyph that breaks each one must be
// caught, or the checks above are reading nothing.
const canaries = [
  ['<path d="M1 8h14"/>', 'outside'],
  // The endpoints are inside; the arc between them rises to y = 0.
  ['<path d="M2 3a3 3 0 0 1 6 0"/>', 'outside'],
  ['<rect x="2.5" y="2.5" width="11" height="11" rx="1"/>', 'rx'],
  ['<circle cx="8" cy="8" r="2" fill="currentColor" stroke="none"/>', 'not a dot'],
  ['<path d="M3 3h10" stroke-width="2"/>', 'stroke-width'],
  ['<ellipse cx="8" cy="8" rx="4" ry="2"/>', 'ellipse'],
  ['<g><path d="M3 3h10"/></g>', 'not a run'],
];
for (const [markup, expect] of canaries) {
  if (!lintGlyph(markup).some((p) => p.includes(expect)))
    failures.push(`self-test: "${markup}" was not caught (${expect})`);
}

if (failures.length) {
  console.error(`icons-lint: ${failures.length} problem(s) in the icon set:\n`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `✓ icons-lint: ${names.length} glyphs — shapes and geometry only, inside ${MIN}–${MAX}, ` +
    `dots under r ${DOT_MAX_R}, each under ${MAX_BYTES} bytes; butt ends, mitred corners.`,
);
