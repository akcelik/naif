// The package as it will be published (review R-51): build it with
// `ng build naif`, then this reads dist/naif and fails on what a consumer
// would trip over. CI runs both (`npm run check:package`).
//
//   1. package.json: the name, the styles export, and every entry point —
//      the primary and each folder of projects/naif with an ng-package.json
//      — exported with its types and its bundle;
//   2. every bare import of the bundles is a declared peer or dependency,
//      or one of the package's own entry points, and every declared peer is
//      imported (no dependency beyond Angular, and none claimed that is not
//      used); the shell reaches the datagrid only once its task panel opens
//      (K-29: an app with a taskbar does not load a datagrid up front);
//   3. the theme: naif.css's @imports and fonts.css's url()s resolve inside
//      the package, each face with its licence;
//   4. no path that is not this package's (node_modules/naif/…);
//   5. README, LICENSE and CHANGELOG are in it, the changelog's newest entry
//      this version;
//   6. the types compile as a strict consumer reads them — `strict` and
//      `skipLibCheck: false`, every entry point through the package's own
//      exports — which the library's own build never does.
//   7. the primary entry re-exports each entry point by star: a list of
//      values re-exported there kept the bundler from shaking the barrel,
//      and an app that took one name from @akcelik/naif loaded it all (K-65).
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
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
const NAME = '@akcelik/naif';

// 1. every entry point, exported with its types and its bundle.
const sources = resolve('projects/naif');
const entries = readdirSync(sources)
  .filter((name) => name !== 'src' && existsSync(join(sources, name, 'ng-package.json')))
  .sort();
if (!entries.length) problems.push('projects/naif has no secondary entry point');
const bundleOf = new Map(); // module id → bundle file
for (const id of [NAME, ...entries.map((e) => `${NAME}/${e}`)]) {
  const key = id === NAME ? '.' : `./${id.slice(NAME.length + 1)}`;
  const entry = pkg.exports?.[key];
  for (const field of ['types', 'default']) {
    const file = entry?.[field];
    if (!file || !existsSync(join(dist, file)))
      problems.push(`exports["${key}"].${field} is missing: ${file}`);
  }
  if (entry?.default) bundleOf.set(id, join(dist, entry.default));
}
const exported = Object.keys(pkg.exports ?? {}).filter(
  (k) => k !== './package.json' && k !== './styles/*' && k !== './boot/*',
);
if (exported.length !== entries.length + 1)
  problems.push(
    `exports has ${exported.length} entry points; the sources have ${entries.length + 1}`,
  );
if (pkg.exports?.['./styles/*'] !== './styles/*') problems.push('exports has no "./styles/*"');
if (pkg.exports?.['./boot/*'] !== './boot/*') problems.push('exports has no "./boot/*"');
// The boot script as a file, for a policy that allows only 'self' (K-72):
// the same script as NAIF_BOOT_SCRIPT, which scripts/boot-check.mjs holds
// to the source file.
const bootFile = join(dist, 'boot/naif-boot.js');
if (!existsSync(bootFile)) problems.push('boot/naif-boot.js is missing');
else if (
  readFileSync(bootFile, 'utf8') !==
  readFileSync(resolve('projects/naif/src/boot/naif-boot.js'), 'utf8')
)
  problems.push('boot/naif-boot.js is not the source file');

// 2. imports against peers, and the package's own entry points.
const bundles = readdirSync(join(dist, 'fesm2022')).filter((f) => f.endsWith('.mjs'));
const imported = new Set();
const staticOwn = new Map(); // module id → the own entry points it imports statically
for (const file of bundles) {
  const code = readFileSync(join(dist, 'fesm2022', file), 'utf8');
  const id = [...bundleOf].find(([, path]) => path === join(dist, 'fesm2022', file))?.[0];
  if (!id) problems.push(`fesm2022/${file} is no exported entry point's bundle`);
  const own = new Set();
  // Import statements only, at the start of a line; never a word in a string.
  // A dynamic import() is the package's own deferred part, also checked.
  for (const [, a, b, c] of code.matchAll(
    /^import\s(?:[^;'"]*?\sfrom\s*)?["']([^"'./][^"']*)["']|^export\s[^;'"]*?\sfrom\s*["']([^"'./][^"']*)["']|\bimport\(\s*["']([^"'./][^"']*)["']\s*\)/gm,
  )) {
    const spec = a ?? b ?? c;
    if (spec === NAME || spec.startsWith(`${NAME}/`)) {
      if (!bundleOf.has(spec)) problems.push(`fesm2022/${file} imports ${spec}, no entry point`);
      if (!c) own.add(spec);
      continue;
    }
    const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
    imported.add(name);
  }
  if (id) staticOwn.set(id, own);
}
/** What loading an entry point loads with it: its static imports, all the way down. */
function closure(id, seen = new Set()) {
  for (const next of staticOwn.get(id) ?? [])
    if (!seen.has(next)) {
      seen.add(next);
      closure(next, seen);
    }
  return seen;
}
if (closure(`${NAME}/shell`).has(`${NAME}/datagrid`))
  problems.push(
    `${NAME}/shell loads ${NAME}/datagrid up front; the taskbar's ledger is to be deferred (K-29)`,
  );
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
for (const [, ref] of css('theme.scss').matchAll(/^@use\s+['"]([^'"]+)['"]/gm))
  if (!['.css', '.scss'].some((ext) => existsSync(join(styles, ref + ext))))
    problems.push(`theme.scss uses ${ref}, not in the package`);
if (/uistruct/.test(css('naif.css')))
  problems.push(
    "naif.css loads UIStruct's theme variables; they are the Sass theme's alone (K-67)",
  );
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

// 7. the primary entry: star re-exports (and type-only lists), nothing else.
const primary = readFileSync(resolve('projects/naif/src/public-api.ts'), 'utf8').replace(
  /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
  '',
);
for (const line of primary.split(';').map((s) => s.trim().replace(/\s+/g, ' ')))
  if (
    line &&
    !/^export \* from '@akcelik\/naif\/[\w-]+'$/.test(line) &&
    !/^export type \{/.test(line)
  )
    problems.push(
      `the primary entry has "${line.slice(0, 50)}…": re-export an entry by star, so the bundler can shake it (K-65)`,
    );

// 5. what goes with it — and the changelog's newest entry is this version.
for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md'])
  if (!existsSync(join(dist, file))) problems.push(`${file} is not in the package`);
if (existsSync(join(dist, 'CHANGELOG.md'))) {
  // The newest released entry; an "Unreleased" section above it is what comes next.
  const newest = /^## (?!Unreleased\b)(\S+)/m.exec(
    readFileSync(join(dist, 'CHANGELOG.md'), 'utf8'),
  )?.[1];
  if (newest !== pkg.version)
    problems.push(`CHANGELOG.md's newest entry is ${newest}; the package is ${pkg.version}`);
}

// 6. the types, as a strict consumer compiles them (a fresh Angular app with
// skipLibCheck off found a field widened to string; the library's own build
// reads its sources, never its emitted declarations).
// A consumer's folder: the package under node_modules, a file importing
// every entry point by its name, resolved through package.json's exports.
if (!problems.some((p) => p.startsWith('exports['))) {
  const dir = mkdtempSync(join(tmpdir(), 'naif-types-'));
  mkdirSync(join(dir, 'node_modules', '@akcelik'), { recursive: true });
  symlinkSync(dist, join(dir, 'node_modules', '@akcelik', 'naif'), 'dir');
  const consumer = join(dir, 'consumer.ts');
  writeFileSync(
    consumer,
    [...bundleOf.keys()].map((id, i) => `export * as e${i} from '${id}';`).join('\n') + '\n',
  );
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
      files: [consumer],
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
  `✓ package: @akcelik/naif ${pkg.version} — ${entries.length + 1} entry points; ` +
    `imports ${[...imported].sort().join(', ')}; the shell defers the datagrid; ` +
    `theme and ${faces.length} faces resolve; README, LICENSE, CHANGELOG in it; the types compile strictly`,
);
