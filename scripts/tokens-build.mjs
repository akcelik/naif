/**
 * docs/naif/naif-tokens.json → projects/naif/src/styles/tokens.css
 *
 * The JSON is the one source of Naif's values (spec §3). This writes the CSS
 * the library ships, in the exact shape of the reference output
 * docs/naif/naif-tokens.css: primitives, semantic colours as light-dark(),
 * type roles as a `font` shorthand plus tracking, sizes, icon pens, overlay,
 * motion, component values, the density switch, then the fallback for
 * browsers without light-dark().
 *
 *   node scripts/tokens-build.mjs          # write the reference and library files
 *   node scripts/tokens-build.mjs --check  # fail unless both files are what
 *                                          # the JSON says, byte for byte
 *
 * `--check` holding the reference file too is the point: a value changed in
 * one of the three places and not the others fails here.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const JSON_FILE = resolve('docs/naif/naif-tokens.json');
const REFERENCE = resolve('docs/naif/naif-tokens.css');
const OUT = resolve('projects/naif/src/styles/tokens.css');

const tokens = JSON.parse(readFileSync(JSON_FILE, 'utf8'));
const entries = (group) => Object.entries(group).filter(([k]) => !k.startsWith('$'));

/** `{primitive.color.gray.50}` → `var(--nf-gray-50)`. */
function ref(value) {
  if (typeof value !== 'string') return String(value);
  return value.replace(/\{([^}]+)\}/g, (_, path) => {
    const parts = path.split('.');
    if (parts[0] === 'primitive' && parts[1] === 'color')
      return `var(--nf-${parts.slice(2).join('-')})`;
    if (parts[0] === 'primitive') return `var(--nf-${parts[1]}-${parts.slice(2).join('-')})`;
    return `var(--nf-${parts[parts.length - 1]})`;
  });
}

const lines = [];
const push = (s = '') => lines.push(s);

push('/* Naif tokens — generated from naif-tokens.json. Do not edit by hand.');
push('   Theme: <html data-theme="light|dark">; no attribute = OS preference.');
push('   Component CSS reads semantic/component tokens only; never primitives or hex. */');
push();
push(':root {');
push('  color-scheme: light dark;');
push();
push('  /* primitive */');
for (const [ramp, steps] of entries(tokens.primitive.color)) {
  if ('$value' in steps) push(`  --nf-${ramp}: ${steps.$value};`);
  else for (const [step, t] of entries(steps)) push(`  --nf-${ramp}-${step}: ${t.$value};`);
}
for (const [name, t] of entries(tokens.primitive.font)) push(`  --nf-font-${name}: ${t.$value};`);
for (const [name, t] of entries(tokens.primitive.space)) push(`  --nf-space-${name}: ${t.$value};`);
push();

push('  /* semantic colour — light-dark() */');
const colours = entries(tokens.semantic.color);
const width = Math.max(...colours.map(([n]) => `--nf-${n}:`.length)) + 1;
for (const [name, t] of colours) {
  const { light, dark } = t.$value;
  push(`  ${`--nf-${name}:`.padEnd(width)}light-dark(${ref(light)}, ${ref(dark)});`);
}
const mat = tokens.semantic.overlay['overlay-mat-color'];
push(`  --nf-overlay-mat-color: ${ref(mat.$value)};`);
push();

push('  /* type: font shorthand + tracking */');
for (const [name, t] of entries(tokens.semantic.type)) {
  const v = t.$value;
  push(`  --nf-type-${name}: ${v.fontWeight} ${v.fontSize}/${v.lineHeight} ${ref(v.fontFamily)};`);
  push(`  --nf-type-${name}-tracking: ${v.letterSpacing};`);
}
push();

push('  /* size, icon, overlay, motion */');
for (const group of ['size', 'icon', 'overlay', 'motion'])
  for (const [name, t] of entries(tokens.semantic[group])) {
    if (name === 'overlay-mat-color') continue;
    push(`  --nf-${name}: ${ref(t.$value)};`);
  }
push();

push('  /* component */');
// A value given per density ({ comfortable, compact }) is comfortable here and
// switched below by the nearest data-naif-density.
const dense = (t) => typeof t.$value === 'object' && t.$value !== null && 'compact' in t.$value;
for (const [name, t] of entries(tokens.component))
  push(`  --nf-${name}: ${ref(dense(t) ? t.$value.comfortable : t.$value)};`);
push('}');
push();
push(':root[data-theme="light"] { color-scheme: light; }');
push(':root[data-theme="dark"]  { color-scheme: dark; }');
push();
const densities = entries(tokens.component).filter(([, t]) => dense(t));
push(
  '/* Density: data-naif-density="compact|comfortable" on any element; the nearest one holds. */',
);
for (const density of ['compact', 'comfortable'])
  push(
    `[data-naif-density="${density}"] { ` +
      densities.map(([name, t]) => `--nf-${name}: ${ref(t.$value[density])};`).join(' ') +
      ' }',
  );
push();

const fallback = (side, indent) =>
  colours.map(([name, t]) => `${indent}--nf-${name}: ${ref(t.$value[side])};`);
push(
  '/* Fallback for browsers without light-dark() (Chrome < 123, Firefox < 120, Safari < 17.5). */',
);
push('@supports not (color: light-dark(#000, #fff)) {');
push('  :root {');
fallback('light', '    ').forEach((l) => push(l));
push('  }');
push('  :root[data-theme="dark"] {');
fallback('dark', '    ').forEach((l) => push(l));
push('  }');
push('  @media (prefers-color-scheme: dark) {');
push('    :root:not([data-theme="light"]) {');
fallback('dark', '      ').forEach((l) => push(l));
push('    }');
push('  }');
push('}');
push();
push('/* Base: every Naif surface starts here. */');
push(
  'html { font: var(--nf-type-body); font-feature-settings: var(--nf-font-features); color: var(--nf-text-primary); background: var(--nf-surface-ground); }',
);
const moving = entries(tokens.semantic.motion)
  .filter(([name]) => name.startsWith('motion-'))
  .map(([name]) => `--nf-${name}: 0s;`)
  .join(' ');
push(`@media (prefers-reduced-motion: reduce) { :root { ${moving} } }`);

const css = lines.join('\n') + '\n';

if (process.argv.includes('--check')) {
  const problems = [];
  for (const [label, file] of [
    ['docs/naif/naif-tokens.css', REFERENCE],
    ['projects/naif/src/styles/tokens.css', OUT],
  ]) {
    let have = '';
    try {
      have = readFileSync(file, 'utf8');
    } catch {
      problems.push(`${label} is missing`);
      continue;
    }
    if (have === css) continue;
    const a = have.split('\n');
    const b = css.split('\n');
    const at = a.findIndex((l, i) => l !== b[i]);
    problems.push(
      `${label} differs from what naif-tokens.json gives, first at line ${at + 1}:\n` +
        `      file: ${a[at] ?? '(end of file)'}\n      json: ${b[at] ?? '(end of output)'}`,
    );
  }
  if (problems.length) {
    console.error('✗ tokens:');
    for (const p of problems) console.error(`  ✗ ${p}`);
    console.error(
      '  Run `npm run tokens:build` after changing the JSON; never edit the CSS by hand.',
    );
    process.exit(1);
  }
  console.log(
    `✓ tokens: naif-tokens.json, the reference CSS and the library's tokens.css agree, byte for byte ` +
      `(${lines.length} lines).`,
  );
} else {
  // The reference output and the library's copy are the same file.
  writeFileSync(REFERENCE, css);
  writeFileSync(OUT, css);
  console.log(`wrote ${REFERENCE} and ${OUT} (${lines.length} lines)`);
}
