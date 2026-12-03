/**
 * The showcase, built for GitHub Pages.
 *
 *   npm run build:pages                 # served from /naif/
 *   BASE_HREF=/other/ npm run build:pages
 *
 * A project site lives under the repository's name, so the showcase is built
 * with that base href; links, fonts and the fihrist's anchors resolve under
 * it. Every chapter is prerendered (main.server.ts) into a folder of its own,
 * so /naif/kontroller is a page Pages serves as it is, drawn before any
 * script runs, then hydrated. An address that is no chapter falls to Pages'
 * 404: that is the app's empty shell (index.csr.html), which the router
 * sends home — never a prerendered page, whose drawing would be hydrated
 * against another route. `.nojekyll` keeps Pages from treating the files as
 * a Jekyll site.
 *
 * No dependency: Angular's own build and prerender, then two files written
 * by Node.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = process.env.BASE_HREF || '/naif/';
if (!/^\/([\w.-]+\/)*$/.test(base)) {
  console.error(`✗ pages: BASE_HREF must start and end with "/" (got "${base}")`);
  process.exit(1);
}

const out = resolve('dist/showcase/browser');
execFileSync('npx', ['ng', 'build', 'showcase', '--base-href', base], { stdio: 'inherit' });

const shell = resolve(out, 'index.csr.html');
const routes = JSON.parse(readFileSync(resolve('dist/showcase/prerendered-routes.json'), 'utf8'));
const pages = Object.keys(routes.routes ?? routes);
const missing = ['index.html', shell].filter((f) => !existsSync(resolve(out, f)));
if (missing.length) {
  console.error(`✗ pages: ${missing.join(', ')} was not built`);
  process.exit(1);
}
copyFileSync(shell, resolve(out, '404.html'));
writeFileSync(resolve(out, '.nojekyll'), '');
console.log(
  `✓ pages: dist/showcase/browser, base ${base}, ${pages.length} prerendered pages, 404.html and .nojekyll`,
);
