/**
 * Two browsers, driven without a dependency, with Node's own WebSocket:
 * Chrome over its DevTools protocol, Firefox over WebDriver BiDi. Each gives
 * verify.mjs the same small driver:
 *
 *   await driver.open(url, { theme, width })  load it, fonts in, drawn
 *   await driver.evaluate(source)             run a script; its value as data
 *   driver.lines                              what the page said since open()
 *   await driver.screenshot({ whole })        a PNG Buffer: the page, or the window
 *   await driver.close()
 *
 * A line is `{ level, text }`, level one of log, info, debug, warning, error
 * or exception. `CHROME` and `FIREFOX` name the binaries when they are not
 * `google-chrome` and `firefox`. Each run gets a fresh profile of its own,
 * removed afterwards; Firefox starts as a new instance, so a Firefox the user
 * has open is never touched.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
/** A profile gone; a browser's last helper may still be writing as it goes. */
function forget(profile) {
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    console.warn(`  (left ${profile} behind)`);
  }
}
const HEIGHT = 900;
/** After load: the fonts in, two frames drawn, and a moment for what settles late. */
const SETTLED =
  'document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => true)';
const storeTheme = (theme) =>
  `try { localStorage.setItem('naif-theme', ${JSON.stringify(theme)}); } catch (e) {}`;

/** A request–answer channel over a WebSocket; events go to `onEvent`. */
async function channel(url, onEvent) {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(new Error(`cannot connect to ${url}`));
  });
  let serial = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const m = JSON.parse(event.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method) onEvent(m.method, m.params);
  };
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      const id = ++serial;
      pending.set(id, (m) =>
        m.error
          ? fail(new Error(`${method}: ${m.message ?? m.error.message ?? m.error}`))
          : done(m.result),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  return { send, close: () => socket.close() };
}

function start(binary, args, name) {
  const child = spawn(binary, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise((done) => child.on('exit', done));
  child.on('error', (e) => {
    console.error(`✗ verify: cannot start ${name} (${e.message}); set ${name.toUpperCase()}`);
    process.exit(2);
  });
  return { child, exited };
}

async function chrome() {
  const profile = mkdtempSync(join(tmpdir(), 'naif-verify-'));
  const { child, exited } = start(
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
    'chrome',
  );
  // Chrome writes the port it chose into the profile.
  let url;
  for (let i = 0; i < 100 && !url; i++) {
    const file = join(profile, 'DevToolsActivePort');
    if (existsSync(file)) {
      const [port] = readFileSync(file, 'utf8').split('\n');
      if (port) {
        const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        url = pages.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
      }
    }
    if (!url) await sleep(100);
  }
  if (!url) throw new Error('Chrome did not open its DevTools port');

  const driver = { name: 'chrome', lines: [] };
  const waiting = new Map();
  const words = (args) =>
    args.map((a) => (a.type === 'string' ? a.value : (a.description ?? String(a.value)))).join(' ');
  const { send, close } = await channel(url, (method, params) => {
    if (method === 'Runtime.consoleAPICalled')
      driver.lines.push({ level: params.type, text: words(params.args ?? []) });
    else if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails;
      driver.lines.push({ level: 'exception', text: d.exception?.description ?? d.text ?? '' });
    } else if (waiting.has(method)) {
      waiting.get(method)();
      waiting.delete(method);
    }
  });
  await send('Page.enable');
  await send('Runtime.enable');

  driver.evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate');
    return r.result.value;
  };
  driver.open = async (target, { theme, width }) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const script = await send('Page.addScriptToEvaluateOnNewDocument', {
      source: storeTheme(theme),
    });
    const load = new Promise((done) => waiting.set('Page.loadEventFired', done));
    driver.lines = [];
    await send('Page.navigate', { url: target });
    await load;
    await driver.evaluate(SETTLED);
    await sleep(600);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script.identifier });
  };
  driver.screenshot = async ({ whole = true } = {}) => {
    const { cssContentSize: size } = await send('Page.getLayoutMetrics');
    const { data } = await send(
      'Page.captureScreenshot',
      whole
        ? {
            format: 'png',
            captureBeyondViewport: true,
            clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
          }
        : { format: 'png' },
    );
    return Buffer.from(data, 'base64');
  };
  driver.close = async () => {
    close();
    child.kill();
    await Promise.race([exited, sleep(3000)]);
    forget(profile);
  };
  return driver;
}

/** A WebDriver BiDi value, as plain data. */
function plain(v) {
  switch (v?.type) {
    case 'undefined':
    case 'null':
      return null;
    case 'string':
    case 'boolean':
      return v.value;
    case 'number':
      return typeof v.value === 'number' ? v.value : Number(v.value);
    case 'bigint':
      return BigInt(v.value);
    case 'array':
    case 'set':
      return (v.value ?? []).map(plain);
    case 'object':
    case 'map':
      return Object.fromEntries(
        (v.value ?? []).map(([k, x]) => [typeof k === 'string' ? k : plain(k), plain(x)]),
      );
    default:
      return v?.value ?? null;
  }
}

async function firefox() {
  // A snap's Firefox sees its own /tmp; its profile goes where it can read it.
  const snap = join(homedir(), 'snap', 'firefox', 'common');
  const profile = mkdtempSync(join(existsSync(snap) ? snap : tmpdir(), 'naif-verify-'));
  const { child, exited } = start(
    process.env.FIREFOX || 'firefox',
    [
      '--headless',
      '--new-instance',
      '--no-remote',
      '--profile',
      profile,
      '--remote-debugging-port=0',
      'about:blank',
    ],
    'firefox',
  );
  let err = '';
  const url = await new Promise((done, fail) => {
    child.stderr.on('data', (d) => {
      err += d;
      const m = /WebDriver BiDi listening on (ws:\/\/\S+)/.exec(err);
      if (m) done(m[1]);
    });
    setTimeout(
      () => fail(new Error(`Firefox did not open WebDriver BiDi:\n${err.slice(-600)}`)),
      60000,
    );
  });

  const driver = { name: 'firefox', lines: [] };
  const { send, close } = await channel(`${url}/session`, (method, params) => {
    if (method !== 'log.entryAdded') return;
    const level =
      params.type === 'javascript'
        ? 'exception'
        : params.method === 'warn'
          ? 'warning'
          : params.method;
    driver.lines.push({ level, text: params.text ?? '' });
  });
  await send('session.new', { capabilities: {} });
  const context = (await send('browsingContext.getTree', {})).contexts[0].context;
  await send('session.subscribe', { events: ['log.entryAdded'] });

  driver.evaluate = async (expression) => {
    const r = await send('script.evaluate', {
      expression,
      target: { context },
      awaitPromise: true,
      resultOwnership: 'none',
      serializationOptions: { maxObjectDepth: 20, maxDomDepth: 0 },
    });
    if (r.type === 'exception') throw new Error(r.exceptionDetails?.text ?? 'evaluate');
    return plain(r.result);
  };
  driver.open = async (target, { theme, width }) => {
    await send('browsingContext.setViewport', {
      context,
      viewport: { width, height: HEIGHT },
      devicePixelRatio: 1,
    });
    const { script } = await send('script.addPreloadScript', {
      functionDeclaration: `() => { ${storeTheme(theme)} }`,
    });
    driver.lines = [];
    await send('browsingContext.navigate', { context, url: target, wait: 'complete' });
    await driver.evaluate(SETTLED);
    await sleep(600);
    await send('script.removePreloadScript', { script });
  };
  driver.screenshot = async ({ whole = true } = {}) => {
    const { data } = await send('browsingContext.captureScreenshot', {
      context,
      origin: whole ? 'document' : 'viewport',
    });
    return Buffer.from(data, 'base64');
  };
  driver.close = async () => {
    try {
      await Promise.race([send('session.end', {}), sleep(2000)]);
    } catch {
      // the browser may already be going
    }
    close();
    child.kill();
    await Promise.race([exited, sleep(5000)]);
    forget(profile);
  };
  return driver;
}

/** Start a browser by name: chrome or firefox. */
export async function launch(name) {
  if (name === 'chrome') return chrome();
  if (name === 'firefox') return firefox();
  throw new Error(`no driver for "${name}" (chrome, firefox)`);
}
