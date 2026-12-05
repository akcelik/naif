/**
 * The Phase 6 checks that need a browser, again: every page of the showcase,
 * in both themes, through axe-core, at 320 px for reflow, right to left, and
 * hydrated from the server's drawing — in Chrome and in Firefox.
 *
 *   npm start                                    # the showcase, on :4200
 *   AXE_CORE=/path/to/axe.min.js npm run verify  # every page, both browsers
 *   AXE_CORE=… npm run verify -- /kabuk /agac    # some pages
 *   BROWSERS=firefox AXE_CORE=… npm run verify   # one browser
 *
 * - axe: WCAG 2.0 / 2.1 A and AA, and WCAG 2.2's target size (2.5.8). Any
 *   violation fails.
 * - Reflow (WCAG 1.4.10): at 320 CSS px no page is wider than the window;
 *   wide tables scroll in their own named regions.
 * - Right to left (D-3): axe, and reflow at 320 px, with dir="rtl".
 * - Server rendering (1.0 path, step 5): the showcase is drawn on the server
 *   and hydrated in the browser. On a development build Angular says how
 *   much it hydrated; every page must say it, with no component skipped and
 *   no NG0 warning — a component that draws itself by hand, or differs
 *   between server and browser, shows here. On a production build (Pages) a
 *   mismatch is a console error, which fails anyway.
 * - The console: an error, an exception or a library diagnostic (`[naif-…]`)
 *   fails. The showcase is the reference use of the library: it says nothing.
 * - No page hangs the run: a step the browser does not answer in time
 *   (`NAIF_STEP_SECONDS`, scripts/browsers.mjs) fails that page, the browser
 *   starts again, and the run goes on with the next.
 * - What jsdom cannot see: nothing that says it is unavailable with a
 *   reason (`aria-disabled`) is natively disabled too — a browser gives such
 *   an element no focus, so the keys and the reason's tooltip cannot reach
 *   it (K-13; review R-14, where jsdom let the unit test pass).
 *
 * Not a gate: it needs a running showcase, the browsers and an axe-core the
 * repository does not carry (no dependency beyond Angular, K-1). Any
 * axe.min.js will do, e.g. from `npm pack axe-core` in a folder of its own.
 * The browsers are driven by scripts/browsers.mjs, with no dependency
 * either; `CHROME` and `FIREFOX` name their binaries. `NAIF_URL` is the
 * showcase (default http://127.0.0.1:4200; a Pages URL works too).
 *
 * What it cannot judge — forced colours, the keyboard's walk, a screen
 * reader — is in docs/naif/naif-dogrulama.md, done by eye.
 */
import { existsSync, readFileSync } from 'node:fs';
import { launch } from './browsers.mjs';
import { ROUTES } from './routes.mjs';
const THEMES = ['light', 'dark'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const base = (process.env.NAIF_URL || 'http://127.0.0.1:4200').replace(/\/$/, '');
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
const browsers = (process.env.BROWSERS || 'chrome,firefox').split(',').map((b) => b.trim());
const axePath = process.env.AXE_CORE;
if (!axePath || !existsSync(axePath)) {
  console.error('✗ verify: set AXE_CORE to an axe.min.js (axe-core is not a dependency of Naif)');
  process.exit(2);
}
const axe = readFileSync(axePath, 'utf8');

try {
  await fetch(base + '/');
} catch {
  console.error(`✗ verify: nothing answers at ${base} (npm start, or set NAIF_URL)`);
  process.exit(2);
}

const AXE_RUN = `axe.run(document, {
  runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} },
  rules: { 'target-size': { enabled: true } },
}).then((r) => r.violations.map((v) => ({
  id: v.id,
  impact: v.impact,
  nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  count: v.nodes.length,
})))`;

/** Elements that say why they cannot act, yet are natively disabled: no focus, no reason. */
const STRANDED = `[...document.querySelectorAll('[aria-disabled="true"]:disabled')].map(
  (e) => e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '') +
    ' “' + (e.textContent || '').trim().slice(0, 40) + '”',
)`;
const WIDTHS =
  '({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth })';
const RTL = `document.documentElement.setAttribute('dir', 'rtl');
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))).then(() => true)`;

const HYDRATED =
  /Angular hydrated (\d+) component\(s\) and \d+ node\(s\), (\d+) component\(s\) were skipped/;
// NG0751 is the development server's own note: under HMR, @defer loads eagerly.
const NG_NOTE = /\bNG0(?!751)\d{3}\b/;

/** What the page said that it should not have, one line each. */
function complaints(lines) {
  return lines
    .filter(
      ({ level, text }) =>
        level === 'error' ||
        level === 'exception' ||
        (level === 'warning' && (text.startsWith('[naif') || NG_NOTE.test(text))),
    )
    .map(({ text }) => text.split('\n')[0].slice(0, 200));
}

/** What Angular said of hydration: on a development build, how much, and how much skipped. */
function hydration(lines) {
  const dev = lines.some(({ text }) => text.startsWith('Angular is running in development mode'));
  const said = lines.map(({ text }) => HYDRATED.exec(text)).find(Boolean);
  return { dev, components: said ? +said[1] : -1, skipped: said ? +said[2] : -1 };
}

let failures = 0;
for (const name of browsers) {
  let driver = await launch(name);
  const open = (route, theme, width) => driver.open(base + route, { theme, width });
  /** One page's checks; one that throws or hangs fails the page, not the run. */
  const page = async (what, check) => {
    try {
      await check();
    } catch (e) {
      failures++;
      console.log(`  ✗ ${what}: ${String(e?.message ?? e).split('\n')[0]}`);
      await driver.close().catch(() => {});
      driver = await launch(name);
    }
  };
  try {
    console.log(`${name} · axe — WCAG 2.0/2.1 A, AA and 2.2 target size, ${base}`);
    for (const theme of THEMES) {
      for (const route of routes) {
        await page(`${theme.padEnd(5)} ${route}`, async () => {
          await open(route, theme, 1280);
          await driver.evaluate(`${axe}; true`);
          const found = await driver.evaluate(AXE_RUN);
          failures += found.length;
          // Drawn on the server, taken over in the browser (development builds say so).
          const h = hydration(driver.lines);
          const dry = h.dev && (h.components < 0 || h.skipped > 0);
          if (dry) failures++;
          const hydrated = !h.dev
            ? ''
            : h.components < 0
              ? ', not hydrated'
              : `, ${h.components} hydrated${h.skipped ? `, ${h.skipped} skipped` : ''}`;
          const mark = found.length || dry ? '✗' : '✓';
          console.log(
            `  ${mark} ${theme.padEnd(5)} ${route.padEnd(12)} ${found.length} violation(s)${hydrated}`,
          );
          for (const v of found)
            console.log(`      ${v.impact} ${v.id} ×${v.count}: ${v.nodes.join(' | ')}`);
          const stranded = await driver.evaluate(STRANDED);
          failures += stranded.length;
          for (const s of stranded)
            console.log(`      ✗ aria-disabled and natively disabled, unreachable: ${s}`);
          const said = complaints(driver.lines);
          failures += said.length;
          for (const s of said) console.log(`      ✗ console: ${s}`);
        });
      }
    }

    console.log(`${name} · reflow — 320 CSS px, no page wider than the window`);
    for (const route of routes) {
      await page(`reflow ${route}`, async () => {
        await open(route, 'light', 320);
        const { client, scroll } = await driver.evaluate(WIDTHS);
        const wide = scroll > client;
        if (wide) failures++;
        console.log(`  ${wide ? '✗' : '✓'} ${route.padEnd(12)} ${scroll} / ${client} px`);
      });
    }

    // Right to left (D-3): every page with dir="rtl" on <html> — axe in the
    // light theme, and no page wider than the window at 320 CSS px.
    console.log(
      `${name} · rtl — right to left: axe, and no page wider than the window at 320 CSS px`,
    );
    for (const route of routes) {
      await page(`rtl ${route}`, async () => {
        await open(route, 'light', 1280);
        await driver.evaluate(RTL);
        await driver.evaluate(`${axe}; true`);
        const found = await driver.evaluate(AXE_RUN);
        failures += found.length;
        await open(route, 'light', 320);
        await driver.evaluate(RTL);
        const { client, scroll } = await driver.evaluate(WIDTHS);
        const wide = scroll > client;
        if (wide) failures++;
        const mark = found.length || wide ? '✗' : '✓';
        console.log(
          `  ${mark} ${route.padEnd(12)} ${found.length} violation(s), ${scroll} / ${client} px`,
        );
        for (const v of found)
          console.log(`      ${v.impact} ${v.id} ×${v.count}: ${v.nodes.join(' | ')}`);
      });
    }
  } finally {
    await driver.close();
  }
}

if (failures) {
  console.error(`✗ verify: ${failures} problem(s)`);
  process.exit(1);
}
console.log(
  `✓ verify: ${routes.length} page(s) in ${browsers.join(' and ')}, ${THEMES.length} themes and right to left — axe, reflow and hydration clean`,
);
