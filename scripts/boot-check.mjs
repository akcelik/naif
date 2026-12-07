// The boot script lives in four places — the library (NAIF_BOOT_SCRIPT),
// the file the package ships for a policy without hashes (boot/naif-boot.js,
// K-72), the showcase's index.html and the README with its CSP hash. They
// are one script: this check fails when they part (review R-46).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const source = readFileSync('projects/naif/theme/theme.ts', 'utf8');
const block = /export const NAIF_BOOT_SCRIPT =\s*([\s\S]*?);\n/.exec(source);
if (!block) {
  console.error('✗ boot: NAIF_BOOT_SCRIPT not found in theme.ts');
  process.exit(1);
}
const script = [...block[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join('');
const hash = `sha256-${createHash('sha256').update(script).digest('base64')}`;
const problems = [];
if (readFileSync('projects/naif/src/boot/naif-boot.js', 'utf8') !== `${script}\n`)
  problems.push('projects/naif/src/boot/naif-boot.js is another script');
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
console.log(`✓ boot: one script before the first paint — library, file, showcase, README; ${hash}`);
