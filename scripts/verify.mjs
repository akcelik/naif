/**
 * The Phase 6 checks that need a browser, again: every page of the showcase,
 * in both themes, through axe-core, at 320 px for reflow, and hydrated from
 * the server's drawing.
 *
 *   npm start                                    # the showcase, on :4200
 *   AXE_CORE=/path/to/axe.min.js npm run verify  # every page
 *   AXE_CORE=… npm run verify -- /kabuk /agac    # some pages
 *
 * - axe: WCAG 2.0 / 2.1 A and AA, and WCAG 2.2's target size (2.5.8). Any
 *   violation fails.
 * - Reflow (WCAG 1.4.10): at 320 CSS px no page is wider than the window;
 *   wide tables scroll in their own named regions.
 * - Server rendering (1.0 path, step 5): the showcase is drawn on the server
 *   and hydrated in the browser. On a development build Angular says how
 *   much it hydrated; every page must say it, with no component skipped and
 *   no NG0 warning — a component that draws itself by hand, or differs
 *   between server and browser, shows here. On a production build (Pages) a
 *   mismatch is a console error, which fails anyway.
 * - What jsdom cannot see: nothing that says it is unavailable with a
 *   reason (`aria-disabled`) is natively disabled too — a browser gives such
 *   an element no focus, so the keys and the reason's tooltip cannot reach
 *   it (K-13; review R-14, where jsdom let the unit test pass).
 *
 * Not a gate: it needs a running showcase, a Chrome and an axe-core the
 * repository does not carry (no dependency beyond Angular, K-1). Any
 * axe.min.js will do, e.g. from `npm pack axe-core` in a folder of its own.
 * Chrome is driven over its DevTools protocol with Node's own WebSocket;
 * `CHROME` names the binary when it is not `google-chrome`. `NAIF_URL` is the
 * showcase (default http://127.0.0.1:4200; a Pages URL works too).
 *
 * What it cannot judge — forced colours, the keyboard's walk, a screen
 * reader — is in docs/naif/naif-dogrulama.md, done by eye.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROUTES = [
  '/',
  '/durum',
  '/temel',
  '/ikonlar',
  '/kontroller',
  '/katmanlar',
  '/kabuk',
  '/kartlar',
  '/datagrid',
  '/agac',
  '/durumlar',
  '/grafikler',
];
const THEMES = ['light', 'dark'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const base = (process.env.NAIF_URL || 'http://127.0.0.1:4200').replace(/\/$/, '');
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ROUTES;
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

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const profile = mkdtempSync(join(tmpdir(), 'naif-verify-'));
const chrome = spawn(
  process.env.CHROME || 'google-chrome',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--hide-scrollbars',
    `--user-data-dir=${profile}`,
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
chrome.on('error', (e) => {
  console.error(`✗ verify: cannot start Chrome (${e.message}); set CHROME`);
  process.exit(2);
});

/** Chrome writes the port it chose into the profile. */
async function devtools() {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (existsSync(file)) {
      const [port] = readFileSync(file, 'utf8').split('\n');
      if (port) {
        const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        const page = pages.find((t) => t.type === 'page');
        if (page) return page.webSocketDebuggerUrl;
      }
    }
    await sleep(100);
  }
  throw new Error('Chrome did not open its DevTools port');
}

const socket = new WebSocket(await devtools());
await new Promise((done) => (socket.onopen = done));
let serial = 0;
const pending = new Map();
const waiting = new Map();
/**
 * What the page said in its console: a library diagnostic (`[naif-…]`) or an
 * error. The showcase is the reference use of the library: it says nothing.
 */
let said = [];
/** What Angular said of hydration on this load: development mode, and the count. */
let hydration = { dev: false, components: -1, skipped: -1 };
const HYDRATED =
  /Angular hydrated (\d+) component\(s\) and \d+ node\(s\), (\d+) component\(s\) were skipped/;
// NG0751 is the development server's own note: under HMR, @defer loads eagerly.
const NG_NOTE = /\bNG0(?!751)\d{3}\b/;
const words = (args) =>
  args.map((a) => (a.type === 'string' ? a.value : (a.description ?? String(a.value)))).join(' ');
socket.onmessage = (event) => {
  const m = JSON.parse(event.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  } else if (m.method === 'Runtime.consoleAPICalled') {
    const text = words(m.params.args ?? []);
    if (text.startsWith('Angular is running in development mode')) hydration.dev = true;
    const h = HYDRATED.exec(text);
    if (h) hydration = { ...hydration, components: +h[1], skipped: +h[2] };
    if (
      m.params.type === 'error' ||
      (m.params.type === 'warning' && (text.startsWith('[naif') || NG_NOTE.test(text)))
    )
      said.push(text.split('\n')[0].slice(0, 200));
  } else if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    said.push((d.exception?.description ?? d.text ?? 'exception').split('\n')[0].slice(0, 200));
  } else if (m.method && waiting.has(m.method)) {
    waiting.get(m.method)();
    waiting.delete(m.method);
  }
};
const send = (method, params = {}) =>
  new Promise((done, fail) => {
    const id = ++serial;
    pending.set(id, (m) =>
      m.error ? fail(new Error(`${method}: ${m.error.message}`)) : done(m.result),
    );
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate');
  return r.result.value;
};
const loaded = () => new Promise((done) => waiting.set('Page.loadEventFired', done));

/** Open a page in a theme, and wait for it: loaded, fonts in, drawn. */
async function open(route, theme, width) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const script = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('naif-theme', ${JSON.stringify(theme)});`,
  });
  const load = loaded();
  said = [];
  hydration = { dev: false, components: -1, skipped: -1 };
  await send('Page.navigate', { url: base + route });
  await load;
  await evaluate(
    'document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))',
  );
  await sleep(600);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script.identifier });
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

let failures = 0;
try {
  await send('Page.enable');
  await send('Runtime.enable');

  console.log(`axe — WCAG 2.0/2.1 A, AA and 2.2 target size, ${base}`);
  for (const theme of THEMES) {
    for (const route of routes) {
      await open(route, theme, 1280);
      await evaluate(`${axe}; true`);
      const found = await evaluate(AXE_RUN);
      failures += found.length;
      // Drawn on the server, taken over in the browser (development builds say so).
      const dry = hydration.dev && (hydration.components < 0 || hydration.skipped > 0);
      if (dry) failures++;
      const hydrated = !hydration.dev
        ? ''
        : hydration.components < 0
          ? ', not hydrated'
          : `, ${hydration.components} hydrated${hydration.skipped ? `, ${hydration.skipped} skipped` : ''}`;
      const mark = found.length || dry ? '✗' : '✓';
      console.log(
        `  ${mark} ${theme.padEnd(5)} ${route.padEnd(12)} ${found.length} violation(s)${hydrated}`,
      );
      for (const v of found)
        console.log(`      ${v.impact} ${v.id} ×${v.count}: ${v.nodes.join(' | ')}`);
      const stranded = await evaluate(STRANDED);
      failures += stranded.length;
      for (const s of stranded)
        console.log(`      ✗ aria-disabled and natively disabled, unreachable: ${s}`);
      failures += said.length;
      for (const s of said) console.log(`      ✗ console: ${s}`);
    }
  }

  console.log('reflow — 320 CSS px, no page wider than the window');
  for (const route of routes) {
    await open(route, 'light', 320);
    const { client, scroll } = await evaluate(
      '({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth })',
    );
    const wide = scroll > client;
    if (wide) failures++;
    console.log(`  ${wide ? '✗' : '✓'} ${route.padEnd(12)} ${scroll} / ${client} px`);
  }

  // Right to left (D-3): every page with dir="rtl" on <html> — axe in the
  // light theme, and no page wider than the window at 320 CSS px.
  const RTL = `document.documentElement.setAttribute('dir', 'rtl');
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`;
  console.log('rtl — right to left: axe, and no page wider than the window at 320 CSS px');
  for (const route of routes) {
    await open(route, 'light', 1280);
    await evaluate(RTL);
    await evaluate(`${axe}; true`);
    const found = await evaluate(AXE_RUN);
    failures += found.length;
    await open(route, 'light', 320);
    await evaluate(RTL);
    const { client, scroll } = await evaluate(
      '({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth })',
    );
    const wide = scroll > client;
    if (wide) failures++;
    const mark = found.length || wide ? '✗' : '✓';
    console.log(
      `  ${mark} ${route.padEnd(12)} ${found.length} violation(s), ${scroll} / ${client} px`,
    );
    for (const v of found)
      console.log(`      ${v.impact} ${v.id} ×${v.count}: ${v.nodes.join(' | ')}`);
  }
} finally {
  socket.close();
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}

if (failures) {
  console.error(`✗ verify: ${failures} problem(s)`);
  process.exit(1);
}
console.log(
  `✓ verify: ${routes.length} page(s), ${THEMES.length} themes and right to left — axe, reflow and hydration clean`,
);
