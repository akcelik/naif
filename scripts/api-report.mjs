// The public API, written down (K-35). Reads the declarations ng-packagr
// built in dist/naif/types, keeps what a consumer can reach, and compares it
// with api/naif.api.md. A difference fails the check until it is meant:
// `npm run api:update` writes the record anew, and the change goes into the
// CHANGELOG under the version it needs.
//
// Kept: every exported declaration, and a component's or directive's
// selector, inputs, outputs and slots (its ɵcmp / ɵdir). Left out: comments,
// imports, private and protected members (a template's own), members marked
// `@internal` (one component's handshake with another), the factory and
// injectable markers, and names exported with ɵ, which are the library's own.
//
// Usage: node scripts/api-report.mjs [--write]

import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

const TYPES = resolve('dist/naif/types');
const RECORD = resolve('api/naif.api.md');
const write = process.argv.includes('--write');

if (!existsSync(TYPES)) {
  console.error('✗ api: dist/naif/types is missing; build the library first (ng build naif).');
  process.exit(1);
}

const DECLARES = { ɵcmp: 'Component', ɵdir: 'Directive', ɵpipe: 'Pipe' };
const DROP_STATIC = /^ɵ/;

/**
 * A component's, directive's or pipe's compiled declaration, as the decorator
 * a reader knows: selector, exportAs, inputs (required ones marked, aliases
 * shown), outputs, content slots, host directives — one to a line, so that
 * one more is an addition and not a changed line.
 */
function declared(kind, member, source) {
  const args = member.type?.typeArguments ?? [];
  const text = (i) => args[i]?.getText(source) ?? 'never';
  const literal = (node) => (node && ts.isLiteralTypeNode(node) ? node.literal.text : undefined);
  const strings = (node) =>
    node && ts.isTupleTypeNode(node) ? node.elements.map((e) => literal(e)) : [];
  if (kind === 'Pipe') return `@Pipe(${text(1)})`;
  const lines = [`@${kind}`, `  selector: ${text(1)}`];
  const exportAs = strings(args[2]);
  if (exportAs.length) lines.push(`  exportAs: ${exportAs.join(', ')}`);
  const map = (node, each) =>
    node && ts.isTypeLiteralNode(node) ? node.members.map((m) => each(m.name.text, m.type)) : [];
  const inputs = map(args[3], (name, type) => {
    const field = (key) =>
      type && ts.isTypeLiteralNode(type)
        ? type.members.find((f) => f.name.text === key)?.type?.getText(source)
        : undefined;
    const alias = JSON.parse(field('alias') ?? JSON.stringify(name));
    const required = field('required') === 'true';
    return `${alias}${alias !== name ? ` (${name})` : ''}${required ? ' required' : ''}`;
  });
  for (const i of inputs) lines.push(`  input ${i}`);
  const outputs = map(args[4], (name, type) => {
    const alias = literal(type) ?? name;
    return `${alias}${alias !== name ? ` (${name})` : ''}`;
  });
  for (const o of outputs) lines.push(`  output ${o}`);
  if (kind === 'Component') {
    const slots = strings(args[6]);
    for (const c of slots) lines.push(`  content ${c}`);
  }
  const hosts = text(8);
  if (hosts !== 'never') lines.push(`  hostDirectives: ${hosts}`);
  return lines.join('\n');
}

const memberName = (m) => (m.name && ts.isIdentifier(m.name) ? m.name.text : m.name?.getText?.());
const hasModifier = (node, kind) => !!node.modifiers?.some((m) => m.kind === kind);

/** One declaration file, down to its public surface. */
function surface(file) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  // What the file declares, and how each local is exported. A bundle built
  // from an explicit list writes `interface X` and, at its end,
  // `export { type X, … }`: the record says `export interface X` instead, so
  // one more name is one more line. Locals exported only under a ɵ name are
  // the library's own.
  const declaredHere = new Set();
  for (const s of source.statements) {
    if (s.name && ts.isIdentifier(s.name)) declaredHere.add(s.name.text);
    if (ts.isVariableStatement(s))
      for (const d of s.declarationList.declarations) declaredHere.add(d.name.getText(source));
  }
  const hidden = new Set();
  const exportedPublicly = new Set();
  for (const s of source.statements) {
    if (
      ts.isExportDeclaration(s) &&
      !s.moduleSpecifier &&
      s.exportClause &&
      ts.isNamedExports(s.exportClause)
    )
      for (const e of s.exportClause.elements) {
        const local = (e.propertyName ?? e.name).text;
        if (e.name.text.startsWith('ɵ')) hidden.add(local);
        else if (local === e.name.text) exportedPublicly.add(local);
      }
  }
  for (const name of exportedPublicly) hidden.delete(name);
  const isExported = (s) =>
    hasModifier(s, ts.SyntaxKind.ExportKeyword) ||
    (s.name && ts.isIdentifier(s.name) && exportedPublicly.has(s.name.text)) ||
    (ts.isVariableStatement(s) &&
      s.declarationList.declarations.some((d) => exportedPublicly.has(d.name.getText(source))));
  const exporting = (s, text) =>
    !hasModifier(s, ts.SyntaxKind.ExportKeyword) && isExported(s) ? `export ${text}` : text;

  const out = [];
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
  const print = (node) => printer.printNode(ts.EmitHint.Unspecified, node, source);

  for (const s of source.statements) {
    if (ts.isImportDeclaration(s)) continue;
    if (ts.isExportDeclaration(s) && s.exportClause && ts.isNamedExports(s.exportClause)) {
      // One name to a line; a local already marked `export` above is not
      // said twice, and a ɵ name not at all.
      for (const e of s.exportClause.elements) {
        if (e.name.text.startsWith('ɵ')) continue;
        const local = (e.propertyName ?? e.name).text;
        if (!s.moduleSpecifier && local === e.name.text && declaredHere.has(local)) continue;
        const one = ts.factory.updateExportDeclaration(
          s,
          s.modifiers,
          s.isTypeOnly,
          ts.factory.updateNamedExports(s.exportClause, [e]),
          s.moduleSpecifier,
          s.attributes,
        );
        out.push(print(one));
      }
      continue;
    }
    const name = s.name && ts.isIdentifier(s.name) ? s.name.text : undefined;
    if (name && hidden.has(name)) continue;
    if (ts.isVariableStatement(s)) {
      const names = s.declarationList.declarations.map((d) => d.name.getText(source));
      if (names.every((n) => hidden.has(n))) continue;
    }
    if (ts.isClassDeclaration(s)) {
      const decorators = [];
      const members = s.members.filter((m) => {
        if (hasModifier(m, ts.SyntaxKind.PrivateKeyword)) return false;
        if (hasModifier(m, ts.SyntaxKind.ProtectedKeyword)) return false;
        if (m.name && ts.isPrivateIdentifier(m.name)) return false;
        if (ts.getJSDocTags(m).some((t) => t.tagName.text === 'internal')) return false;
        const n = memberName(m);
        if (hasModifier(m, ts.SyntaxKind.StaticKeyword) && n && DROP_STATIC.test(n)) {
          if (DECLARES[n]) decorators.push(declared(DECLARES[n], m, source));
          return false;
        }
        return true;
      });
      out.push(...decorators);
      out.push(
        exporting(
          s,
          print(
            ts.factory.updateClassDeclaration(
              s,
              s.modifiers,
              s.name,
              s.typeParameters,
              s.heritageClauses,
              members,
            ),
          ),
        ),
      );
      continue;
    }
    out.push(exporting(s, print(s)));
  }
  return (
    out
      .join('\n')
      // An icon's drawing and a stylesheet's text are not API: a name in
      // NAIF_ICONS is, the markup it draws is not; NAIF_LAYER_STYLES is, its CSS
      // is not. Short values (a storage key) stay as they are.
      .replace(/: "<(?:[^"\\]|\\.)*";/g, ': "…";')
      .replace(
        /^((?:export )?declare const \w+) = "(?:[^"\\]|\\.)*\\n(?:[^"\\]|\\.)*";$/gm,
        '$1: string;',
      )
      // A union has no order, but the compiler prints an inferred one in
      // the order it met the members, which differs from build to build.
      // A run of literals is written sorted, so only a real change shows.
      .replace(LITERAL_RUN, (run) => run.match(LITERALS).sort().join(' | '))
  );
}

const LITERAL = String.raw`(?:"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?|null|undefined|true|false)`;
const LITERAL_RUN = new RegExp(String.raw`${LITERAL}(?:\s*\|\s*${LITERAL})+`, 'g');
const LITERALS = new RegExp(LITERAL, 'g');

// The entries, in the order of the folders; the primary first.
const files = readdirSync(TYPES)
  .filter((f) => f.endsWith('.d.ts'))
  .sort((a, b) =>
    a === 'akcelik-naif.d.ts' ? -1 : b === 'akcelik-naif.d.ts' ? 1 : a.localeCompare(b),
  );
const sections = files.map((f) => {
  const entry =
    f === 'akcelik-naif.d.ts'
      ? '@akcelik/naif'
      : `@akcelik/naif/${f.slice('akcelik-naif-'.length, -'.d.ts'.length)}`;
  return { entry, body: surface(resolve(TYPES, f)) };
});

const HEAD = `# @akcelik/naif — public API

Written by \`scripts/api-report.mjs\` from the published declarations; do not
edit by hand. \`npm run check:package\` fails while the package and this record
differ; \`npm run api:update\` writes it anew. What counts as public, and which
change needs which version, is in the README ("Versioning") and K-35.
`;
const text =
  HEAD + sections.map((s) => `\n## ${s.entry}\n\n\`\`\`ts\n${s.body}\n\`\`\`\n`).join('');

if (write) {
  mkdirSync(dirname(RECORD), { recursive: true });
  writeFileSync(RECORD, text);
  console.log(`✓ api: wrote ${sections.length} entry points to api/naif.api.md`);
  process.exit(0);
}

if (!existsSync(RECORD)) {
  console.error('✗ api: api/naif.api.md is missing; run npm run api:update and commit it.');
  process.exit(1);
}

// Compare entry by entry; a line diff for the ones that changed.
const parse = (md) => {
  const map = new Map();
  for (const m of md.matchAll(/^## (\S+)\n\n```ts\n([\s\S]*?)\n```$/gm)) map.set(m[1], m[2]);
  return map;
};
const before = parse(readFileSync(RECORD, 'utf8'));
const after = new Map(sections.map((s) => [s.entry, s.body]));

function diff(a, b) {
  const x = a.split('\n');
  const y = b.split('\n');
  const n = x.length;
  const m = y.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i][j] = x[i] === y[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const lines = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) {
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) lines.push(`+ ${y[j++]}`);
    else lines.push(`- ${x[i++]}`);
  }
  return lines;
}

const changes = [];
let removed = false;
for (const entry of new Set([...before.keys(), ...after.keys()])) {
  const a = before.get(entry);
  const b = after.get(entry);
  if (a === b) continue;
  if (a === undefined) {
    changes.push(`  + ${entry}: a new entry point`);
    continue;
  }
  if (b === undefined) {
    removed = true;
    changes.push(`  - ${entry}: the entry point is gone`);
    continue;
  }
  const lines = diff(a, b);
  if (lines.some((l) => l.startsWith('- '))) removed = true;
  changes.push(`  ${entry}:`, ...lines.map((l) => `      ${l}`));
}

if (changes.length) {
  console.error(
    `✗ api: the package's public API differs from api/naif.api.md — ` +
      (removed
        ? 'something was removed or changed: after 1.0 that is a major version.'
        : 'only additions: a minor version.'),
  );
  for (const c of changes) console.error(c);
  console.error(
    '  If it is meant: npm run api:update, commit the record, say it in the CHANGELOG.',
  );
  process.exit(1);
}
console.log(`✓ api: the public API of ${sections.length} entry points matches api/naif.api.md`);
