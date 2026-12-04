#!/usr/bin/env node
/**
 * The notes of a release: the CHANGELOG's entry for one version, without
 * its heading, as GitHub's release takes them.
 *
 *   node scripts/release-notes.mjs 0.7.0 > notes.md
 *
 * Fails (exit 1) when the version has no entry: a release says what it
 * changed, or it is not made.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const version = process.argv[2];
if (!version) {
  console.error('release-notes: give a version, as in `node scripts/release-notes.mjs 0.7.0`');
  process.exit(2);
}

const file = fileURLToPath(new URL('../projects/naif/CHANGELOG.md', import.meta.url));
const lines = readFileSync(file, 'utf8').split('\n');
const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const head = new RegExp(`^## ${escaped}(\\s|$)`);
const start = lines.findIndex((line) => head.test(line));
if (start < 0) {
  console.error(`release-notes: CHANGELOG.md has no entry "## ${version}"`);
  process.exit(1);
}
const next = lines.findIndex((line, i) => i > start && line.startsWith('## '));
const body = lines
  .slice(start + 1, next < 0 ? undefined : next)
  .join('\n')
  .trim();
if (!body) {
  console.error(`release-notes: the entry "## ${version}" is empty`);
  process.exit(1);
}
process.stdout.write(
  `${body}\n\nhttps://www.npmjs.com/package/@akcelik/naif/v/${version} · https://akcelik.github.io/naif/\n`,
);
