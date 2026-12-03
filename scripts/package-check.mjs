// The package as it will be published (review R-51): build it with
// `ng build naif`, then this reads dist/naif and fails on what a consumer
// would trip over. CI runs both (`npm run check:package`).
//
//   1. package.json: the name, the entry, the types, the styles export;
//   2. every bare import of the bundle is a declared peer or dependency,
//      and every declared peer is imported (no dependency beyond Angular,
//      and none claimed that is not used);
//   3. the theme: naif.css's @imports and fonts.css's url()s resolve inside
//      the package, each face with its licence;
//   4. no path that is not this package's (node_modules/naif/…);
//   5. README, LICENSE and CHANGELOG are in it, the changelog's newest entry
//      this version;
//   6. the types compile as a strict consumer reads them — `strict` and
//      `skipLibCheck: false` — which the library's own build never does.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dist = resolve('dist/naif');
const problems = [];
if (!existsSync(dist)) {
  console.error('✗ package: dist/naif is missing — run `ng build naif` first');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8'));
if (pkg.name !== '@akcelik/naif') problems.push(`package.json: name is ${pkg.name}`);
const root = pkg.exports?.['.'];
for (const key of ['types', 'default']) {
  const file = root?.[key];
  if (!file || !existsSync(join(dist, file)))
    problems.push(`exports["."].${key} is missing: ${file}`);
}
if (pkg.exports?.['./styles/*'] !== './styles/*') problems.push('exports has no "./styles/*"');

// 2. imports against peers.
const bundles = readdirSync(join(dist, 'fesm2022')).filter((f) => f.endsWith('.mjs'));
const imported = new Set();
for (const file of bundles) {
  const code = readFileSync(join(dist, 'fesm2022', file), 'utf8');
  // Import statements only, at the start of a line; never a word in a string.
  for (const [, a, b] of code.matchAll(
    /^import\s(?:[^;'"]*?\sfrom\s*)?["']([^"'./][^"']*)["']|^export\s[^;'"]*?\sfrom\s*["']([^"'./][^"']*)["']/gm,
  )) {
    const spec = a ?? b;
    const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
    imported.add(name);
  }
}
const declared = { ...pkg.peerDependencies, ...pkg.dependencies };
for (const name of imported)
  if (!declared[name])
    problems.push(`the bundle imports ${name}, which package.json does not declare`);
for (const name of Object.keys(pkg.peerDependencies ?? {}))
  if (!imported.has(name))
    problems.push(`peerDependencies has ${name}, which the bundle never imports`);
for (const name of Object.keys(pkg.dependencies ?? {}))
  if (name !== 'tslib' && !imported.has(name))
    problems.push(`dependencies has ${name}, never imported`);

// 3. the theme resolves inside the package.
const styles = join(dist, 'styles');
const css = (file) => readFileSync(join(styles, file), 'utf8');
for (const [, ref] of css('naif.css').matchAll(/@import\s+['"]([^'"]+)['"]/g))
  if (!existsSync(join(styles, ref))) problems.push(`naif.css imports ${ref}, not in the package`);
const faces = [...css('fonts.css').matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]);
if (!faces.length) problems.push('fonts.css names no font file');
for (const ref of faces)
  if (!existsSync(join(styles, ref))) problems.push(`fonts.css loads ${ref}, not in the package`);
for (const licence of ['LICENSE-Inter.txt', 'LICENSE-IBM-Plex-Mono.txt'])
  if (!existsSync(join(styles, 'fonts', licence)))
    problems.push(`styles/fonts/${licence} is missing`);
if (faces.some((f) => /^(https?:)?\/\//.test(f)))
  problems.push('fonts.css loads a font from the network');

// 4. no path of another package.
const texts = [
  'README.md',
  ...readdirSync(styles)
    .filter((f) => f.endsWith('.css'))
    .map((f) => `styles/${f}`),
];
for (const file of texts)
  if (/node_modules\/naif\//.test(readFileSync(join(dist, file), 'utf8')))
    problems.push(`${file} names node_modules/naif/…; the package is @akcelik/naif`);

// 5. what goes with it — and the changelog's newest entry is this version.
for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md'])
  if (!existsSync(join(dist, file))) problems.push(`${file} is not in the package`);
if (existsSync(join(dist, 'CHANGELOG.md'))) {
  const newest = /^## (\S+)/m.exec(readFileSync(join(dist, 'CHANGELOG.md'), 'utf8'))?.[1];
  if (newest !== pkg.version)
    problems.push(`CHANGELOG.md's newest entry is ${newest}; the package is ${pkg.version}`);
}

// 6. the types, as a strict consumer compiles them (a fresh Angular app with
// skipLibCheck off found a field widened to string; the library's own build
// reads its sources, never its emitted declarations).
const types = root?.types ? join(dist, root.types) : null;
if (types && existsSync(types)) {
  const dir = mkdtempSync(join(tmpdir(), 'naif-types-'));
  const config = join(dir, 'tsconfig.json');
  writeFileSync(
    config,
    JSON.stringify({
      compilerOptions: {
        strict: true,
        skipLibCheck: false,
        noEmit: true,
        target: 'es2022',
        lib: ['es2022', 'dom', 'dom.iterable'],
        module: 'preserve',
        moduleResolution: 'bundler',
        types: [],
      },
      files: [types],
    }),
  );
  const tsc = spawnSync(
    process.execPath,
    [resolve('node_modules/typescript/bin/tsc'), '-p', config],
    {
      encoding: 'utf8',
    },
  );
  rmSync(dir, { recursive: true, force: true });
  if (tsc.status !== 0)
    problems.push(
      `the types do not compile for a strict consumer (skipLibCheck: false):\n${(
        tsc.stdout || tsc.stderr
      )
        .trim()
        .split('\n')
        .map((l) => `      ${l}`)
        .join('\n')}`,
    );
}

if (problems.length) {
  console.error(`✗ package: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(
  `✓ package: @akcelik/naif ${pkg.version} — imports ${[...imported].sort().join(', ')}; ` +
    `theme and ${faces.length} faces resolve; README, LICENSE, CHANGELOG in it; the types compile strictly`,
);
