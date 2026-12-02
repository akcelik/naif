/**
 * The showcase, built for GitHub Pages.
 *
 *   npm run build:pages                 # served from /naif/
 *   BASE_HREF=/other/ npm run build:pages
 *
 * A project site lives under the repository's name, so the showcase is built
 * with that base href; links, fonts and the fihrist's anchors resolve under
 * it. Pages has no fallback for an app's own routes: a link straight to
 * /naif/kontroller would be Pages' 404. So the built index.html is also the
 * site's 404.html — the app starts there and the router shows the page asked
 * for. `.nojekyll` keeps Pages from treating the files as a Jekyll site.
 *
 * No dependency: Angular's own build, then two files written by Node.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = process.env.BASE_HREF || '/naif/';
if (!/^\/([\w.-]+\/)*$/.test(base)) {
  console.error(`✗ pages: BASE_HREF must start and end with "/" (got "${base}")`);
  process.exit(1);
}

const out = resolve('dist/showcase/browser');
execFileSync('npx', ['ng', 'build', 'showcase', '--base-href', base], { stdio: 'inherit' });

const index = resolve(out, 'index.html');
if (!existsSync(index)) {
  console.error(`✗ pages: ${index} was not built`);
  process.exit(1);
}
copyFileSync(index, resolve(out, '404.html'));
writeFileSync(resolve(out, '.nojekyll'), '');
console.log(`✓ pages: dist/showcase/browser, base ${base}, with 404.html and .nojekyll`);
