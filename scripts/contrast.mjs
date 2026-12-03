/**
 * The contrast table of docs/naif/naif-spec.md §15, measured from the tokens.
 *
 * The spec publishes, per text and line token, the weakest contrast it reaches
 * on the four surfaces it is set on — ground, sheet, band and selected — in
 * each theme. A table typed once is a claim; this reads the values out of
 * naif-tokens.json (primitive → semantic, the way the CSS resolves them) and
 * holds the table to them:
 *
 *   1. every reading clears its threshold (4.5:1 for text, 3:1 for the control
 *      edge);
 *   2. every reading equals the table to its printed precision (±0.05);
 *   3. inverse text on a filled primary and a filled danger button is the
 *      table's too;
 *   4. text also clears AA on the hover surface, and every word a button
 *      plate carries clears it on that plate; marks — the check, the dot, the
 *      knob, the focus halo — clear 3:1;
 *   5. the prefers-contrast block in base.css only ever raises a reading.
 *
 * `text-disabled` is deliberately under AA (WCAG exempts inactive controls).
 *
 * Usage: node scripts/contrast.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const tokens = JSON.parse(readFileSync(resolve('docs/naif/naif-tokens.json'), 'utf8'));
const base = readFileSync(resolve('projects/naif/src/styles/base.css'), 'utf8');

/** primitive name (gray-50, black) → hex */
const primitives = new Map();
for (const [ramp, steps] of Object.entries(tokens.primitive.color)) {
  if (ramp.startsWith('$')) continue;
  if ('$value' in steps) primitives.set(ramp, steps.$value);
  else
    for (const [step, t] of Object.entries(steps))
      if (!step.startsWith('$')) primitives.set(`${ramp}-${step}`, t.$value);
}
const resolveRef = (v) => {
  const m = /^\{primitive\.color\.(.+)\}$/.exec(v);
  return m ? primitives.get(m[1].replace(/\./g, '-')) : null;
};
/** theme → semantic name → hex */
const scheme = { light: new Map(), dark: new Map() };
for (const [name, t] of Object.entries(tokens.semantic.color)) {
  if (name.startsWith('$')) continue;
  for (const mode of ['light', 'dark']) {
    const hex = resolveRef(t.$value[mode]);
    if (hex) scheme[mode].set(name, hex);
  }
}
/** The prefers-contrast overrides: name → [light hex, dark hex]. */
const more = new Map();
const block = base.match(/@media \(prefers-contrast: more\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
for (const [, name, a, b] of block.matchAll(
  /--nf-([a-z-]+): light-dark\(var\(--nf-([a-z0-9-]+)\), var\(--nf-([a-z0-9-]+)\)\);/g,
))
  more.set(name, [primitives.get(a), primitives.get(b)]);
/**
 * The same block for browsers without light-dark() (review R-49): the
 * light side of each override, by name — read, so the two cannot part.
 */
const older = new Map();
const olderBlock =
  base.match(
    /@supports not \(color: light-dark\(#000, #fff\)\) \{\s*@media \(prefers-contrast: more\) \{([\s\S]*?)\n\}/,
  )?.[1] ?? '';
for (const [, name, v] of olderBlock.matchAll(/--nf-([a-z-]+): var\(--nf-([a-z0-9-]+)\);/g))
  older.set(name, primitives.get(v));

const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (hex) =>
  [1, 3, 5]
    .map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255))
    .reduce((acc, c, i) => acc + [0.2126, 0.7152, 0.0722][i] * c, 0);
const ratio = (a, b) => {
  const [x, y] = [lum(a) + 0.05, lum(b) + 0.05];
  return Math.max(x, y) / Math.min(x, y);
};

// token, table light, table dark, threshold (spec §15)
const TABLE = [
  ['text-primary', 15.3, 12.4, 4.5],
  ['text-secondary', 7.5, 7.6, 4.5],
  ['text-tertiary', 5.3, 5.5, 4.5],
  ['accent', 6.2, 6.7, 4.5],
  ['status-ok', 5.1, 6.2, 4.5],
  ['status-watch', 5.0, 6.6, 4.5],
  ['status-critical', 5.6, 5.3, 4.5],
  ['line-control', 3.2, 3.1, 3],
];
const SURFACES = ['surface-ground', 'surface-sheet', 'surface-band', 'surface-selected'];
// text-inverse on a filled primary (text-primary) and a filled danger button
const INVERSE = { 'text-primary': [16.6, 14.1], 'status-critical': [6.1, 6.0] };

const problems = [];
let readings = 0;
let weakest = { r: Infinity };
const close = (got, want) => Math.abs(got - want) <= 0.05 + 1e-9;

for (const [i, mode] of ['light', 'dark'].entries()) {
  const s = scheme[mode];
  if (s.size < 25) problems.push(`${mode}: only ${s.size} semantic colours resolved`);
  const min = (token, set = s) => {
    let best = { r: Infinity };
    for (const surface of SURFACES) {
      const r = ratio(set.get(token), set.get(surface));
      if (r < best.r) best = { r, surface };
    }
    return best;
  };
  for (const [token, ...rest] of TABLE) {
    const [want, floor] = [rest[i], rest[2]];
    const { r, surface } = min(token);
    readings++;
    if (floor === 4.5 && r < weakest.r) weakest = { r, what: `${token} on ${surface}, ${mode}` };
    if (r < floor)
      problems.push(`${mode}: ${token} is ${r.toFixed(2)}:1 on ${surface}, under ${floor}:1`);
    if (!close(r, want))
      problems.push(`${mode}: ${token} measures ${r.toFixed(2)}:1; the §15 table says ${want}:1`);
    if (more.has(token)) {
      const merged = new Map(s);
      for (const [name, pair] of more) merged.set(name, pair[i]);
      const hc = min(token, merged).r;
      readings++;
      if (hc < r)
        problems.push(
          `${mode} (prefers-contrast): ${token} drops to ${hc.toFixed(2)}:1 from ${r.toFixed(2)}:1`,
        );
    }
  }
  for (const [ground, values] of Object.entries(INVERSE)) {
    const r = ratio(s.get('text-inverse'), s.get(ground));
    readings++;
    if (r < 4.5) problems.push(`${mode}: text-inverse on ${ground} is ${r.toFixed(2)}:1`);
    if (!close(r, values[i]))
      problems.push(
        `${mode}: text-inverse on ${ground} measures ${r.toFixed(2)}:1; §15 says ${values[i]}:1`,
      );
  }
  // Felt buttons (decision K-7): every word on every tone a plate takes.
  for (const [ink, ground] of [
    ['text-primary', 'fill-plate'],
    ['text-primary', 'fill-plate-hover'],
    ['text-primary', 'fill-plate-pressed'],
    ['status-critical', 'fill-plate'],
    ['status-critical', 'fill-critical-quiet'],
    ['accent', 'fill-accent-plate'],
    ['accent', 'fill-accent-plate-hover'],
    ['accent-hover', 'fill-accent-plate-pressed'],
    ['status-critical-pressed', 'fill-critical-pressed'],
    ['accent', 'fill-plate'],
    ['accent-hover', 'fill-plate-hover'],
    // Felt controls (K-8): field values, placeholders, units, marks and counts
    // on every plate tone they sit on.
    ['text-primary', 'fill-accent-plate-hover'],
    ['text-primary', 'fill-critical-quiet'],
    ['text-tertiary', 'fill-plate'],
    ['text-tertiary', 'fill-critical-quiet'],
    ['text-tertiary', 'fill-accent-plate'],
    ['text-secondary', 'fill-plate'],
    ['text-secondary', 'fill-plate-hover'],
    ['text-secondary', 'fill-accent-plate-hover'],
    ['accent', 'fill-accent-plate'],
    // A state's ink where it sits on a tone (review R-52): a troubled
    // segment's word and count on its plate, the chosen segment's count on
    // the accent plate, a breached cell or a danger menu item under the
    // pointer. On the hover plates the ink steps back to text-secondary
    // (K-8), so status ink on fill-plate-hover is never drawn.
    ['status-watch', 'fill-plate'],
    ['status-watch', 'fill-accent-plate'],
    ['status-critical', 'fill-accent-plate'],
    ['status-watch', 'surface-hover'],
    ['status-critical', 'surface-hover'],
  ]) {
    const r = ratio(s.get(ink), s.get(ground));
    readings++;
    if (r < 4.5)
      problems.push(`${mode}: ${ink} on ${ground} (button) is ${r.toFixed(2)}:1, under 4.5:1`);
    if (r < weakest.r) weakest = { r, what: `${ink} on ${ground}, ${mode}` };
  }
  // Marks that are not text (WCAG 1.4.11, 3:1): the check, the radio dot, the
  // switch knob on and off, and — under prefers-contrast: more — the button's
  // focus halo (K-10) where it meets every surface a button stands on. The
  // default halo is a pale tint by choice (naif, K-10), like text-disabled.
  for (const [mark, ground] of [
    ['accent', 'surface-ground'],
    ['accent', 'surface-sheet'],
    ['accent', 'surface-band'],
    ['text-primary', 'fill-plate-pressed'],
    ['text-tertiary', 'fill-plate-pressed'],
    ['accent', 'fill-accent-plate-hover'],
    // Under prefers-contrast: more, the inward halo is a 1px accent line
    // inside a menu item or option, also under the pointer (K-14).
    ['accent', 'surface-hover'],
  ]) {
    const r = ratio(s.get(mark), s.get(ground));
    readings++;
    if (r < 3) problems.push(`${mode}: mark ${mark} on ${ground} is ${r.toFixed(2)}:1, under 3:1`);
  }
  // A menu item under the pointer: its words, its note and a danger item's word.
  for (const t of ['text-primary', 'text-secondary', 'text-tertiary', 'status-critical']) {
    const r = ratio(s.get(t), s.get('surface-hover'));
    readings++;
    if (r < 4.5) problems.push(`${mode}: ${t} on surface-hover is ${r.toFixed(2)}:1, under 4.5:1`);
  }
}
if (!/--nf-focus-halo: 0 0 6px 2px var\(--nf-accent\);/.test(block))
  problems.push('base.css: under prefers-contrast the focus halo must turn to the accent (K-10)');
if (!/--nf-focus-halo-inset: inset 0 0 0 1px var\(--nf-accent\);/.test(block))
  problems.push(
    'base.css: under prefers-contrast the inward halo must turn to the accent line (K-14)',
  );
if (more.size < 5)
  problems.push(`base.css: the prefers-contrast block was not read (${more.size} overrides)`);
for (const [name, [light]] of more)
  if (older.get(name) !== light)
    problems.push(
      `base.css: without light-dark(), more contrast must give --nf-${name} its light side (R-49)`,
    );
if (older.size !== more.size)
  problems.push(
    `base.css: the block for browsers without light-dark() has ${older.size} overrides, not ${more.size}`,
  );

if (problems.length) {
  console.error(`✗ contrast: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(
  `✓ contrast: ${readings} readings in both themes match the §15 table and clear their thresholds; ` +
    `weakest text ${weakest.r.toFixed(2)}:1 (${weakest.what}).`,
);
