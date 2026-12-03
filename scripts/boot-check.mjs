// The boot script lives in three places — the library (NAIF_BOOT_SCRIPT),
// the showcase's index.html and the README with its CSP hash. They are
// one script: this check fails when they part (review R-46).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const source = readFileSync('projects/naif/src/lib/theme/theme.ts', 'utf8');
const block = /export const NAIF_BOOT_SCRIPT =\s*([\s\S]*?);\n/.exec(source);
if (!block) {
  console.error('✗ boot: NAIF_BOOT_SCRIPT not found in theme.ts');
  process.exit(1);
}
const script = [...block[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join('');
const hash = `sha256-${createHash('sha256').update(script).digest('base64')}`;
const problems = [];
const index = readFileSync('projects/showcase/src/index.html', 'utf8');
if (!index.includes(`<script>${script}</script>`))
  problems.push('the showcase index.html runs another script');
const readme = readFileSync('projects/naif/README.md', 'utf8');
if (!readme.includes(`<script>${script}</script>`))
  problems.push('the README shows another script');
if (!readme.includes(hash)) problems.push(`the README's hash is not ${hash}`);
if (problems.length) {
  for (const p of problems) console.error(`✗ boot: ${p}`);
  process.exit(1);
}
console.log(`✓ boot: one script before the first paint — library, showcase, README; ${hash}`);
