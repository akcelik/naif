/**
 * The line language, held in every component stylesheet (CLAUDE.md, spec §2,
 * §16 "Lint kuralları").
 *
 * Reads the CSS of the library's components — the `styles` of each component
 * entry point under projects/naif and any .css beside them — and the showcase's own
 * styles, which speak the same language. For each declaration:
 *
 *   1. colour comes from tokens: no hex, rgb()/hsl(), or named colour
 *      (`transparent`, `currentColor`, `inherit` and the forced-colors system
 *      colours are fine), and no primitive colour token (--nf-gray-…,
 *      --nf-blue-…, --nf-black …) — those are the theme's, not a component's;
 *   2. one line weight: a border is 1px (or none/0);
 *   3. border-radius is 0, or 50% for the dot and the radio;
 *   4. box-shadow is none, inset, or a spread with no offset and no blur —
 *      or a shadow token: var(--nf-focus-halo) / -inset, keyboard focus
 *      (K-10, K-14); var(--nf-overlay-shadow), a layer's edge (K-76, K-79);
 *      var(--nf-sheet-shadow) / -hover, a sheet's edge on the page (K-80).
 *      A token may stand alone or as one layer of a list;
 *   5. no gradient, no blur, no filter, no text-shadow;
 *   6. nothing moves but what the language allows: a transition or animation
 *      must read --nf-motion-twist, --nf-motion-loading or --nf-motion-hover
 *      (the button's ruled hover, decision K-7), or be none;
 *   7. type comes from a role: `font:` is a --nf-type-* role (or inherit) and
 *      `font-size` is not written at all; weight and family may change;
 *   8. `user-select: none` only on a drag handle;
 *   9. a file that draws a mark with an inset box-shadow says what it is
 *      under `@media (forced-colors: active)`;
 *  10. in the library, sides are logical, so right to left mirrors (D-3):
 *      no margin/padding/border-left|right, no text-align: left|right, no
 *      left: or right: alone (both together, a symmetric inset, are fine),
 *      no four-value margin, padding or inset whose right and left differ,
 *      and a translateX() or a transform-origin: left|right turns with
 *      the direction (var(--naif-ltr) or a :dir(rtl) rule in the file);
 *  11. UIStruct's palette slots in the Sass theme (`--chart-N`,
 *      styles/uistruct.css) are the inks naif-chart draws series N in, the
 *      four in turn, so a page's own key matches the line (K-73).
 *
 * Usage: node scripts/style-lint.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

// The library's entry points: every folder of projects/naif with its own ng-package.json.
const LIB = resolve('projects/naif');
const LIBRARY = readdirSync(LIB)
  .filter((name) => name !== 'src' && existsSync(join(LIB, name, 'ng-package.json')))
  .map((name) => join(LIB, name));
if (LIBRARY.length === 0) throw new Error('style-lint: no entry point found under projects/naif');
const ROOTS = [...LIBRARY, resolve('projects/showcase/src')];
const ALLOWED_WORDS = new Set([
  'transparent',
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  'none',
  // forced-colors system colours
  'canvas',
  'canvastext',
  'linktext',
  'visitedtext',
  'activetext',
  'buttonface',
  'buttontext',
  'buttonborder',
  'field',
  'fieldtext',
  'highlight',
  'highlighttext',
  'selecteditem',
  'selecteditemtext',
  'mark',
  'marktext',
  'graytext',
  'accentcolor',
  'accentcolortext',
]);
const NAMED = new Set(
  'black white red green blue yellow orange purple pink gray grey silver maroon navy teal olive lime aqua fuchsia brown gold'.split(
    ' ',
  ),
);
const PRIMITIVE = /var\(--nf-(gray|blue|green|amber|red)-\d+\)|var\(--nf-(black|white)\)/;

function files(root) {
  const out = [];
  for (const name of readdirSync(root)) {
    const path = join(root, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (/\.(ts|css)$/.test(name) && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}

/** The CSS a file carries: a .css file whole, a .ts file's `styles` literals. */
function cssOf(path, text) {
  if (path.endsWith('.css')) return text;
  const out = [];
  for (const m of text.matchAll(
    /styles:\s*(\[[\s\S]*?\]|`[\s\S]*?`)\s*,?\s*\n\s*(?:host|\}|template|imports|providers|selector)/g,
  )) {
    for (const lit of m[1].matchAll(/`([\s\S]*?)`/g)) out.push(lit[1]);
  }
  // Shared style constants (export const SECTION_STYLES = `…`).
  for (const m of text.matchAll(/_STYLES\s*=\s*`([\s\S]*?)`/g)) out.push(m[1]);
  return out.join('\n');
}

/** Problems in one stylesheet, as sentences; `library` adds the direction rule. */
/** A value's words, a function's parentheses kept whole: `calc(1px + 2px) 0` → 2 words. */
function topLevelWords(value) {
  const words = [];
  let depth = 0;
  let word = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (word) words.push(word);
      word = '';
    } else word += ch;
  }
  if (word) words.push(word);
  return words;
}

function lintCss(css, library = false) {
  const found = [];
  const say = (what) => found.push(what);
  // Top-level @media (forced-colors) blocks may use system colours freely.
  for (const m of css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)) {
    const [, prop, rawValue] = m;
    const value = rawValue.trim();
    const lower = value.toLowerCase();
    if (prop.startsWith('--')) continue; // custom properties are checked where read
    declarations++;
    if (/#[0-9a-f]{3,8}\b/i.test(value)) say(`${prop}: ${value} — a hex colour`);
    if (/\b(rgb|rgba|hsl|hsla|oklch|lab|lch)\(/i.test(value))
      say(`${prop}: ${value} — a literal colour`);
    if (PRIMITIVE.test(value)) say(`${prop}: ${value} — a primitive token`);
    if (/color|background|border|outline|fill|stroke|shadow/.test(prop)) {
      for (const word of lower.replace(/var\([^)]*\)/g, ' ').split(/[\s,()/]+/))
        if (NAMED.has(word) && !ALLOWED_WORDS.has(word)) say(`${prop}: ${value} — a named colour`);
    }
    if (/^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-width)?$/.test(prop)) {
      const widths = [...lower.replace(/var\([^)]*\)/g, ' ').matchAll(/(-?[\d.]+)(px|em|rem)?/g)]
        .filter(([, n, u]) => u || n === '0')
        .map(([w]) => w);
      if (widths.some((w) => w !== '1px' && w !== '0' && w !== '0px'))
        say(`${prop}: ${value} — a line is 1px`);
    }
    if (prop === 'border-radius' || /^border-.*-radius$/.test(prop)) {
      if (!/^(0|0px|50%|inherit)$/.test(lower))
        say(`${prop}: ${value} — radius is 0 (50% for a dot or radio)`);
    }
    if (prop === 'box-shadow') {
      // The blurred shadows: keyboard focus (K-10), the same halo turned
      // inward for an item inside a sheet (K-14), a layer's edge (K-76,
      // K-79) and a sheet's edge on the page (K-80) — each a token, never a
      // value written in a component. A token may be one layer of a list
      // (the focus halo over a card's shadow).
      const tokens = [
        'var(--nf-focus-halo)',
        'var(--nf-focus-halo-inset)',
        'var(--nf-overlay-shadow)',
        'var(--nf-sheet-shadow)',
        'var(--nf-sheet-shadow-hover)',
      ];
      if (lower !== 'none' && !tokens.includes(lower)) {
        for (const layer of value.split(/,(?![^(]*\))/)) {
          const l = layer.trim();
          if (/^inset\b/.test(l) || tokens.includes(l.toLowerCase())) continue;
          const nums = l
            .replace(/var\([^)]*\)/g, (v) => (v.includes('overlay-mat)') ? 'MAT' : 'VAR'))
            .split(/\s+/);
          const [x, y, blur] = nums;
          const zero = (v) => v === '0' || v === '0px';
          if (!(zero(x) && zero(y) && zero(blur ?? '0')))
            say(`box-shadow: ${value} — only inset or a spread with no offset and no blur`);
        }
      }
    }
    if (/gradient\(/.test(lower)) say(`${prop}: ${value} — no gradients`);
    if (/^(filter|backdrop-filter|text-shadow)$/.test(prop) && lower !== 'none')
      say(`${prop}: ${value} — no filter, blur or text shadow`);
    if (
      /^(transition|animation)(-duration|-name)?$/.test(prop) &&
      lower !== 'none' &&
      lower !== '0s'
    ) {
      if (!/var\(--nf-motion-(twist|loading|hover)\)/.test(value) && !/^naif-/.test(lower))
        say(`${prop}: ${value} — only the twist, the loading line and the button rule move`);
    }
    if (prop === 'font' && !/^var\(--nf-type-[a-z-]+\)$/.test(value) && lower !== 'inherit')
      say(`font: ${value} — type comes from a --nf-type-* role`);
    if (prop === 'font-size' && lower !== 'inherit')
      say(`font-size: ${value} — size comes from a type role`);
    if (library) {
      const open = css.lastIndexOf('{', m.index);
      const block = css.slice(open, css.indexOf('}', m.index));
      if (/^(margin|padding|border)-(left|right)(-(color|width|style))?$/.test(prop))
        say(
          `${prop}: ${value} — a physical side; use ${prop.replace(/left|right/, (w) => (w === 'left' ? 'inline-start' : 'inline-end'))} (D-3)`,
        );
      if (/^(margin|padding|inset)$/.test(prop)) {
        const sides = topLevelWords(value);
        if (sides.length === 4 && sides[1] !== sides[3])
          say(
            `${prop}: ${value} — its right and left sides differ, so they do not mirror; use ${prop}-block and ${prop}-inline (D-3)`,
          );
      }
      const selector = css.slice(css.lastIndexOf('}', open) + 1, open);
      if (prop === 'text-align' && /^(left|right)$/.test(lower) && !/:dir\(/.test(selector))
        say(`text-align: ${value} — use start or end (D-3)`);
      if (
        (prop === 'left' || prop === 'right') &&
        !/(^|[\s;{])left\s*:/.test(block.replace(/^\{/, ' ')) !==
          !/(^|[\s;{])right\s*:/.test(block.replace(/^\{/, ' '))
      )
        say(
          `${prop}: ${value} — one side alone; use inset-inline-${prop === 'left' ? 'start' : 'end'} (D-3)`,
        );
      if (/translateX\(/.test(value) && !/var\(--naif-ltr/.test(value))
        say(
          `${prop}: ${value} — a move that does not turn with the direction (var(--naif-ltr), D-3)`,
        );
      if (prop === 'transform-origin' && /\b(left|right)\b/.test(lower) && !/:dir\(rtl\)/.test(css))
        say(`transform-origin: ${value} — no :dir(rtl) rule turns it (D-3)`);
    }
    if (prop === 'user-select' && lower === 'none') {
      const before = css.slice(Math.max(0, m.index - 300), m.index);
      const selector = before.slice(before.lastIndexOf('}') + 1);
      if (!/handle/.test(selector)) say('user-select: none — only on a drag handle');
    }
  }
  if (/box-shadow:\s*inset/.test(css) && !/@media \(forced-colors: active\)/.test(css))
    say('draws with an inset box-shadow but has no @media (forced-colors: active) block');
  return found;
}

const problems = [];
let declarations = 0;
let sheets = 0;

for (const root of ROOTS) {
  for (const path of files(root)) {
    const text = readFileSync(path, 'utf8');
    const css = cssOf(path, text).replace(/\/\*[\s\S]*?\*\//g, '');
    if (!css.trim()) continue;
    sheets++;
    const where = relative(process.cwd(), path);
    for (const p of lintCss(css, LIBRARY.includes(root))) problems.push(`${where}: ${p}`);
  }
}

// 11. A series' ink and UIStruct's slot for it are one: --chart-N is the ink
//     naif-chart gives series N (its line's stroke, the four in turn).
{
  const chart = readFileSync(resolve('projects/naif/chart/chart.ts'), 'utf8');
  const stroke = (selector) =>
    new RegExp(
      `${selector.replace(/[.-]/g, '\\$&')} \\{[^}]*?stroke: (var\\(--nf-[\\w-]+\\))`,
    ).exec(chart)?.[1];
  const inks = [
    stroke('.naif-chart__line'),
    ...[2, 3, 4].map((n) => stroke(`.naif-chart__line--ink-${n}`)),
  ];
  const theme = readFileSync(resolve('projects/naif/src/styles/uistruct.css'), 'utf8');
  for (let n = 1; n <= 8; n++) {
    const slot = new RegExp(`--chart-${n}:\\s*([^;]+);`).exec(theme)?.[1].trim();
    const ink = inks[(n - 1) % 4];
    if (!ink || slot !== ink)
      problems.push(
        `projects/naif/src/styles/uistruct.css: --chart-${n} is ${slot ?? 'missing'}, ` +
          `but naif-chart draws series ${n} in ${ink ?? 'an ink it does not name'} (K-73)`,
      );
  }
}

// The rules must be able to fail: a sheet that breaks each one is caught.
const canary = lintCss(
  `.x { color: #fff; border: 2px solid var(--nf-line-frame); border-radius: 4px;
  box-shadow: 0 2px 4px var(--nf-line-frame); transition: color 0.2s; font-size: 13px;
  background: var(--nf-gray-50); filter: blur(2px); margin-left: 4px; right: 0;
  transform: translateX(10%); text-align: left; padding: 0 8px 0 16px; }`,
  true,
);
for (const rule of [
  'hex',
  'a line is 1px',
  'radius',
  'box-shadow',
  'only the twist',
  'font-size',
  'primitive',
  'filter',
  'a physical side',
  'one side alone',
  'does not turn with the direction',
  'use start or end',
  'right and left sides differ',
])
  if (!canary.some((p) => p.includes(rule)))
    problems.push(`self-test: a sheet breaking "${rule}" was not caught`);

if (problems.length) {
  console.error(`✗ style-lint: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(
  `✓ style-lint: ${declarations} declarations in ${sheets} stylesheets — colour from tokens, 1px lines, ` +
    `square corners, no shadow but inset, a spread or a token, nothing moves unbidden, type from roles.`,
);
