/**
 * Visual regression (1.0 path, step 6; decision K-39): the showcase as it
 * is, against the showcase as it was, drawn by the same browser on the same
 * machine, and compared pixel for pixel — figure by figure.
 *
 *   node scripts/visual.mjs                    the working tree against HEAD
 *   node scripts/visual.mjs --base main~3      against another commit
 *   node scripts/visual.mjs --routes /kontroller,/katmanlar
 *   BROWSERS=chrome,firefox node scripts/visual.mjs
 *
 * No picture is kept in the repository: a stored picture is a picture of
 * one machine's fonts and one browser's version. The base is built again,
 * in a worktree of its own, each time.
 *
 * - Both showcases are production builds, served as the browser draws them
 *   by itself (index.csr.html for every page): what is compared is the
 *   library's drawing, not the server's.
 * - Nothing may move between the two: the clock stands at one instant, in
 *   UTC; Math.random repeats itself; motion is reduced (every animation of
 *   the library stops there); each page is drawn when its short timeouts
 *   have run and it has stopped changing; text is antialiased in grey;
 *   every unit starts on a whole pixel, and every block of the page (a
 *   section, the fihrist, the ketebe) stands at the same height in both
 *   drawings — an SVG path is antialiased a little otherwise at another
 *   height of the page.
 * - Each page is taken whole, in three variants (light, dark; light
 *   compact), at 1280 CSS px, and cut into units: the bar, the page's own
 *   parts, and in every section each figure ("Şekil A") and each künye.
 *   A unit is matched by its name, so a figure added above another does
 *   not make the other differ.
 * - A unit that differs or is gone fails; a new one is listed. The report
 *   (visual-artifacts/index.html) shows each as base, head and the
 *   difference (red: changed pixels; orange: where one is larger).
 * - A difference meant is said in a commit: a `Visual-change:` line in the
 *   message of any commit between the base and HEAD ("Visual-change: the
 *   wizard is in the index of Katmanlar"), at the start of a line, in any
 *   paragraph — not only in git's trailer block, which is the last
 *   paragraph alone. Then the run passes, and still reports.
 *
 * Exit: 0 the same, or the differences acknowledged; 1 differences not
 * acknowledged; 2 it could not run.
 */
import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { launch } from './browsers.mjs';
import { crop, decode, encode } from './png.mjs';
import { ROUTES } from './routes.mjs';

const VARIANTS = [
  { id: 'light', theme: 'light' },
  { id: 'dark', theme: 'dark' },
  { id: 'light-compact', theme: 'light', density: 'compact' },
];
const WIDTH = 1280;
const INSTANT = '2026-12-03T11:46:00Z';
const SHORT = 5000; // ms: a timeout up to this long is waited for
/**
 * The noise of rasterisation: the same path drawn 2500 px further down a
 * page is antialiased a level or three otherwise at a pixel or two (Skia's
 * floats). A unit that differs by no more than this is the same. A token
 * changed differs in thousands of pixels; a line moved or a glyph drawn
 * otherwise, by far more than 8 levels.
 */
const NOISE = { pixels: 8, levels: 8 };
const TRAILER = 'Visual-change';
const MARK = '<!-- naif-visual -->';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const fail = (why) => {
  console.error(`✗ visual: ${why}`);
  process.exit(2);
};

const run = (cmd, argv, cwd, quiet = true) =>
  execFileSync(cmd, argv, {
    cwd,
    encoding: 'utf8',
    stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
  });
const git = (...argv) => run('git', argv, root).trim();

const root = run('git', ['rev-parse', '--show-toplevel'], process.cwd()).trim();
const baseRef = option('--base', 'HEAD');
let base;
try {
  base = git('rev-parse', '--verify', `${baseRef}^{commit}`);
} catch {
  fail(`no commit "${baseRef}"`);
}
const routes = option('--routes', '').split(',').filter(Boolean);
const pages = routes.length ? routes : ROUTES;
const browsers = (process.env.BROWSERS || 'chrome').split(',').map((b) => b.trim());
const report = resolve(root, option('--report', 'visual-artifacts'));
const work = join(tmpdir(), 'naif-visual');
mkdirSync(work, { recursive: true });

// The report folder is ours to empty only if it is empty or ours.
if (existsSync(report)) {
  const index = join(report, 'index.html');
  const ours = existsSync(index) && readFileSync(index, 'utf8').includes(MARK);
  if (!ours && readdirSync(report).length) fail(`${report} is not a report of this script`);
  rmSync(report, { recursive: true, force: true });
}
mkdirSync(report, { recursive: true });

// ── Build ────────────────────────────────────────────────────────────────

/** The showcase built from `cwd` into `out`; the folder the browser is served from. */
function build(cwd, out, label) {
  console.log(`  building ${label}…`);
  const t = Date.now();
  try {
    run('npx', ['--no-install', 'ng', 'build', 'showcase', `--output-path=${out}`], cwd);
  } catch (e) {
    console.error(e.stdout?.slice(-2000), e.stderr?.slice(-2000));
    fail(`the ${label} showcase does not build`);
  }
  console.log(`  built ${label} in ${Math.round((Date.now() - t) / 1000)} s`);
  return join(out, 'browser');
}

/** The base: a worktree of the commit, with this tree's packages if the lockfile is the same. */
function buildBase() {
  const out = join(work, `build-${base.slice(0, 12)}`);
  const served = join(out, 'browser');
  if (existsSync(join(served, 'index.html'))) {
    console.log(`  base ${base.slice(0, 8)}: built before, reused`);
    return served;
  }
  const tree = join(work, 'base');
  try {
    git('worktree', 'remove', '--force', tree);
  } catch {
    // none there
  }
  rmSync(tree, { recursive: true, force: true });
  git('worktree', 'prune');
  git('worktree', 'add', '--detach', tree, base);
  try {
    let sameLock = true;
    try {
      git('diff', '--quiet', base, '--', 'package-lock.json');
    } catch {
      sameLock = false;
    }
    if (sameLock) symlinkSync(join(root, 'node_modules'), join(tree, 'node_modules'), 'dir');
    else {
      console.log('  base: its own packages (npm ci)…');
      run('npm', ['ci', '--no-audit', '--no-fund'], tree);
    }
    return build(tree, out, `base ${base.slice(0, 8)}`);
  } finally {
    try {
      git('worktree', 'remove', '--force', tree);
    } catch {
      // leave it; the next run removes it
    }
  }
}

// ── Serve ────────────────────────────────────────────────────────────────

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** A build served as the browser draws it alone: every page is the empty shell. */
function serve(dir) {
  const shell = existsSync(join(dir, 'index.csr.html')) ? 'index.csr.html' : 'index.html';
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    let file = normalize(join(dir, path));
    if (!file.startsWith(dir + sep) && file !== dir) {
      res.writeHead(403).end();
      return;
    }
    if (!existsSync(file) || statSync(file).isDirectory() || extname(file) === '.html')
      file = join(dir, shell);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) =>
    server.listen(0, '127.0.0.1', () =>
      done({ server, url: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}

// ── Draw ─────────────────────────────────────────────────────────────────

/**
 * Before the page's scripts: one instant, a Math.random that repeats, and a
 * count of the short timeouts still to run (a demo that loads for 2.6 s is
 * drawn when it has loaded, not when it looked still for a while).
 */
const STILL = `(() => {
  const pending = new Set();
  const realSet = setTimeout;
  const realClear = clearTimeout;
  globalThis.setTimeout = function (fn, ms, ...rest) {
    if (typeof fn !== 'function') return realSet.call(this, fn, ms, ...rest);
    const id = realSet.call(this, function (...given) {
      pending.delete(id);
      return fn.apply(this, given);
    }, ms, ...rest);
    if (!(ms > ${SHORT})) pending.add(id);
    return id;
  };
  globalThis.clearTimeout = function (id) {
    pending.delete(id);
    return realClear.call(this, id);
  };
  globalThis.__naifVisual = { pending, wait: (fn, ms) => realSet.call(globalThis, fn, ms) };
  const at = Date.parse(${JSON.stringify(INSTANT)});
  const Real = Date;
  function Still(...given) {
    if (!new.target) return new Real(at).toString();
    return given.length ? new Real(...given) : new Real(at);
  }
  Still.prototype = Real.prototype;
  Still.now = () => at;
  Still.parse = Real.parse;
  Still.UTC = Real.UTC;
  globalThis.Date = Still;
  let seed = 0x2f6b1d3;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();`;

/**
 * Waits until no short timeout is left and nothing in the page has changed
 * for 800 ms (at most 15 s); true if it came to rest.
 */
const STEADY = `new Promise((done) => {
  const start = performance.now();
  let last = start;
  let height = document.documentElement.scrollHeight;
  const { pending, wait } = globalThis.__naifVisual || { pending: new Set(), wait: setTimeout };
  const seen = new MutationObserver(() => { last = performance.now(); });
  seen.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  const check = () => {
    const now = performance.now();
    const h = document.documentElement.scrollHeight;
    if (h !== height) { height = h; last = now; }
    if ((now - last < 800 || pending.size) && now - start < 15000) { wait(check, 100); return; }
    seen.disconnect();
    document.fonts.ready.then(() => requestAnimationFrame(() =>
      requestAnimationFrame(() => done(now - start < 15000))));
  };
  wait(check, 100);
})`;

/**
 * The page cut into named units, in document pixels. Each unit, from the
 * top down, is first moved down by what it lacks of a whole pixel: a
 * section added above with a height of 412.5 px would otherwise draw
 * everything below it on another sub-pixel, and edges and glyphs would
 * round otherwise. It is moved by its margin, in the layout: a relative
 * offset becomes a layer of its own, which Chrome rounds otherwise again.
 * (A section is a grid; its children's margins do not collapse.)
 */
const UNITS = `(() => {
  const found = [];
  const name = (el) => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\\s+/)[0] : '';
    return el.tagName.toLowerCase() + (c ? '.' + c : '');
  };
  const add = (key, el) => found.push([key, el]);
  const bar = document.querySelector('header.bar');
  if (bar) add('bar', bar);
  const article = document.querySelector('main article');
  for (const child of article ? article.children : []) {
    // A section, or a host holding several: every one of them, not only the first.
    const sections = child.matches('section.component[id]')
      ? [child]
      : [...child.querySelectorAll(':scope > section.component[id]')];
    if (!sections.length) { add(name(child), child); continue; }
    for (const section of sections)
      for (const part of section.children) {
        const tag = part.tagName.toLowerCase();
        let key = name(part);
        if (tag === 'app-demo')
          key = (part.querySelector('.cap__no') || part.querySelector('.cap__title') || part).textContent.trim();
        else if (tag === 'app-api-table') key = 'künye ' + (part.getAttribute('of') || '');
        add(section.id + ' · ' + key, part);
      }
  }
  const foot = document.querySelector('footer.ketebe');
  if (foot) add('ketebe', foot);

  for (const [, el] of found) {
    const style = getComputedStyle(el);
    if (style.position !== 'static') continue;
    const y = Math.round((el.getBoundingClientRect().top + scrollY) * 64) / 64;
    const by = Math.ceil(y) - y;
    if (by) el.style.marginTop = parseFloat(style.marginTop) + by + 'px';
  }

  const units = [];
  const count = new Map();
  for (const [key, el] of found) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const n = (count.get(key) || 0) + 1;
    count.set(key, n);
    const x = Math.floor(r.left + scrollX);
    const y = Math.floor(r.top + scrollY);
    units.push({
      key: n > 1 ? key + ' #' + n : key,
      x, y,
      width: Math.ceil(r.right + scrollX) - x,
      height: Math.ceil(r.bottom + scrollY) - y,
    });
  }
  return { units, height: document.documentElement.scrollHeight };
})()`;

/**
 * The page's blocks, in order: each child of the article (a section is
 * taken by its content's top, under its own padding) and the ketebe. A
 * block is where two drawings are brought to one height (see ALIGN).
 */
const BLOCKS = `(() => {
  const blocks = [];
  const count = new Map();
  const add = (key, el, section) => {
    const n = (count.get(key) || 0) + 1;
    count.set(key, n);
    const style = getComputedStyle(el);
    if (style.display === 'contents' || style.display === 'none') return;
    const top = el.getBoundingClientRect().top + scrollY + (section ? parseFloat(style.paddingTop) : 0);
    blocks.push({ key: n > 1 ? key + ' #' + n : key, y: Math.round(top * 64) / 64, section });
  };
  const article = document.querySelector('main article');
  for (const child of article ? article.children : []) {
    const section = child.matches('section.component[id]')
      ? child
      : child.querySelector(':scope > section.component[id]');
    if (section) add('#' + section.id, section, true);
    else add(child.tagName.toLowerCase() + '.' + (child.classList[0] || ''), child, false);
  }
  const foot = document.querySelector('footer.ketebe');
  if (foot) add('ketebe', foot, false);
  return blocks;
})()`;

/**
 * Brings each block down to its target height, from the top: a section by
 * its padding, anything else by its margin. Chrome antialiases an SVG path
 * a little otherwise at another height of the page — even a whole pixel
 * lower, even 256 lower — so a figure is the same picture only where it is
 * drawn at the same height. A block is never moved up; how many could not
 * be brought down is returned.
 */
const align = (targets) => `((targets) => {
  const blocks = ${BLOCKS};
  const elements = [];
  const article = document.querySelector('main article');
  for (const child of article ? article.children : []) {
    const section = child.matches('section.component[id]')
      ? child
      : child.querySelector(':scope > section.component[id]');
    const el = section || child;
    const style = getComputedStyle(el);
    if (style.display === 'contents' || style.display === 'none') continue;
    elements.push(el);
  }
  const foot = document.querySelector('footer.ketebe');
  if (foot) elements.push(foot);
  let missed = 0;
  blocks.forEach((block, i) => {
    const target = targets[block.key];
    if (target === undefined) return;
    const el = elements[i];
    const style = getComputedStyle(el);
    const now = el.getBoundingClientRect().top + scrollY + (block.section ? parseFloat(style.paddingTop) : 0);
    const by = target - Math.round(now * 64) / 64;
    if (by < -1 / 128) missed++;
    if (by <= 1 / 128) return;
    if (block.section) el.style.paddingTop = parseFloat(style.paddingTop) + by + 'px';
    else el.style.marginTop = parseFloat(style.marginTop) + by + 'px';
  });
  return missed;
})(${JSON.stringify(targets)})`;

/**
 * Where each block of both drawings is to stand: the lower of the two, from
 * the top, the moves above it counted in. A block in one drawing only is not
 * aligned; it moves with what is above it.
 */
function plan(before, after) {
  const was = new Map(before.map((b) => [b.key, b.y]));
  const targets = {};
  let moveBefore = 0;
  let moveAfter = 0;
  let needsBefore = false;
  let needsAfter = false;
  // Blocks keep their order: walk the head's, and the base's moves come
  // from the blocks they share.
  const shared = after.filter((b) => was.has(b.key));
  const order = new Map(before.map((b, i) => [b.key, i]));
  let last = -1;
  for (const b of shared) {
    const i = order.get(b.key);
    if (i < last) continue; // moved out of order: leave it be
    last = i;
    const yBefore = was.get(b.key) + moveBefore;
    const yAfter = b.y + moveAfter;
    const target = Math.max(yBefore, yAfter);
    if (target > yBefore) needsBefore = true;
    if (target > yAfter) needsAfter = true;
    moveBefore += target - yBefore;
    moveAfter += target - yAfter;
    targets[b.key] = target;
  }
  return { targets, needsBefore, needsAfter };
}

/** Opens a page and waits for it to come to rest. */
async function open(driver, url, variant) {
  await driver.open(url, {
    theme: variant.theme,
    width: WIDTH,
    density: variant.density,
    script: STILL,
  });
  const steady = await driver.evaluate(STEADY);
  if (!steady) console.warn(`    ! ${url} never stopped changing; drawn as it was after 15 s`);
}

/** The open page as it stands: the whole of it, decoded, and its units. */
async function capture(driver) {
  const { units } = await driver.evaluate(UNITS);
  const image = decode(await driver.screenshot({ whole: true }));
  return { image, units };
}

/**
 * A page drawn from both builds, each block at the same height in both: the
 * base is taken first; the head is brought down where the base is lower;
 * the base is drawn again, brought down, only where the head is lower.
 */
async function drawBoth(driver, beforeUrl, afterUrl, variant) {
  await open(driver, beforeUrl, variant);
  const blocksBefore = await driver.evaluate(BLOCKS);
  let a = await capture(driver);
  await open(driver, afterUrl, variant);
  const blocksAfter = await driver.evaluate(BLOCKS);
  const { targets, needsBefore, needsAfter } = plan(blocksBefore, blocksAfter);
  let missed = needsAfter ? await driver.evaluate(align(targets)) : 0;
  const b = await capture(driver);
  if (needsBefore) {
    await open(driver, beforeUrl, variant);
    missed += await driver.evaluate(align(targets));
    a = await capture(driver);
  }
  if (missed) console.warn(`    ! ${missed} block(s) could not be brought to one height`);
  return { a, b };
}

// ── Compare ──────────────────────────────────────────────────────────────

/**
 * How two crops differ: null when they are the same. `worst` is the largest
 * difference of one channel of one pixel.
 */
function differ(a, b) {
  if (a.width === b.width && a.height === b.height && a.data.equals(b.data)) return null;
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const data = Buffer.alloc(width * height * 4);
  let changed = 0;
  let worst = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      const ia = (y * a.width + x) * 4;
      const ib = (y * b.width + x) * 4;
      if (inA && inB) {
        const same =
          a.data[ia] === b.data[ib] &&
          a.data[ia + 1] === b.data[ib + 1] &&
          a.data[ia + 2] === b.data[ib + 2] &&
          a.data[ia + 3] === b.data[ib + 3];
        if (same) {
          // The unchanged picture, faint.
          const lum = (b.data[ib] * 0.3 + b.data[ib + 1] * 0.59 + b.data[ib + 2] * 0.11) | 0;
          data[o] = data[o + 1] = data[o + 2] = 255 - ((255 - lum) >> 2);
        } else {
          changed++;
          for (let c = 0; c < 4; c++)
            worst = Math.max(worst, Math.abs(a.data[ia + c] - b.data[ib + c]));
          data[o] = 220;
          data[o + 1] = 20;
          data[o + 2] = 60;
        }
      } else {
        changed++;
        worst = 255;
        data[o] = 245;
        data[o + 1] = 150;
        data[o + 2] = 20;
      }
      data[o + 3] = 255;
    }
  return {
    changed,
    worst,
    size: a.width !== b.width || a.height !== b.height,
    diff: { width, height, data },
  };
}

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'home';

// ── Run ──────────────────────────────────────────────────────────────────

console.log(`visual — the working tree against ${baseRef} (${base.slice(0, 8)})`);
const headServed = build(root, join(work, 'build-head'), 'head');
const baseServed = buildBase();
const before = await serve(baseServed);
const after = await serve(headServed);

const found = []; // { browser, variant, route, key, kind, changed, files }
let units = 0;
let noise = 0; // units within the noise of rasterisation
try {
  for (const name of browsers) {
    const driver = await launch(name, { reducedMotion: true, timezone: 'UTC', pictures: true });
    try {
      for (const variant of VARIANTS) {
        console.log(`${name} · ${variant.id}`);
        for (const route of pages) {
          const { a, b } = await drawBoth(driver, before.url + route, after.url + route, variant);
          const was = new Map(a.units.map((u) => [u.key, u]));
          const is = new Map(b.units.map((u) => [u.key, u]));
          const here = [];
          const folder = join(name + '-' + variant.id, slug(route));
          const save = (key, kind, parts, changed = 0) => {
            const files = {};
            mkdirSync(join(report, folder), { recursive: true });
            for (const [which, image] of Object.entries(parts)) {
              const file = join(folder, `${slug(key)}.${which}.png`);
              writeFileSync(join(report, file), encode(image));
              files[which] = file;
            }
            here.push({ browser: name, variant: variant.id, route, key, kind, changed, files });
          };
          for (const [key, u] of is) {
            units++;
            const old = was.get(key);
            const now = crop(b.image, u);
            if (!old) {
              save(key, 'new', { head: now });
              continue;
            }
            const then = crop(a.image, old);
            const d = differ(then, now);
            if (d && d.changed <= NOISE.pixels && d.worst <= NOISE.levels) {
              noise++;
              continue;
            }
            if (d)
              save(
                key,
                d.size ? 'resized' : 'changed',
                { base: then, head: now, diff: d.diff },
                d.changed,
              );
          }
          for (const [key, u] of was)
            if (!is.has(key)) save(key, 'gone', { base: crop(a.image, u) });
          found.push(...here);
          const bad = here.filter((f) => f.kind !== 'new').length;
          const fresh = here.length - bad;
          console.log(
            `  ${bad ? '✗' : '✓'} ${route.padEnd(12)} ${b.units.length} units` +
              (bad ? `, ${bad} differ` : '') +
              (fresh ? `, ${fresh} new` : ''),
          );
          for (const f of here)
            console.log(
              `      ${f.kind.padEnd(7)} ${f.key}${f.changed ? ` (${f.changed} px)` : ''}`,
            );
        }
      }
    } finally {
      await driver.close();
    }
  }
} finally {
  before.server.close();
  after.server.close();
}

// ── Report ───────────────────────────────────────────────────────────────

const differing = found.filter((f) => f.kind !== 'new');
const fresh = found.filter((f) => f.kind === 'new');
let acknowledged = [];
if (differing.length) {
  // Every message whole: a line set apart from Co-Authored-By by a blank
  // line is no trailer to git, and it was meant all the same.
  const said = git('log', '--format=%B', `${base}..HEAD`);
  acknowledged = [...said.matchAll(new RegExp(`^${TRAILER}:[ \\t]*(.+)$`, 'gm'))]
    .map((m) => m[1].trim())
    .filter(Boolean);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const rows = found
  .map(
    (f) => `<section><h2>${esc(f.key)}</h2>
<p>${esc(f.kind)} · ${esc(f.route)} · ${esc(f.browser)} ${esc(f.variant)}${f.changed ? ` · ${f.changed} px` : ''}</p>
<div class="row">${['base', 'head', 'diff']
      .filter((w) => f.files[w])
      .map(
        (w) =>
          `<figure><img src="${esc(f.files[w])}" alt="${w}"><figcaption>${w}</figcaption></figure>`,
      )
      .join('')}</div></section>`,
  )
  .join('\n');
writeFileSync(
  join(report, 'index.html'),
  `<!doctype html>${MARK}<html lang="en"><meta charset="utf-8"><title>Naif visual report</title>
<style>body{font:14px/1.4 system-ui;margin:24px;color:#1b1d21;background:#f3f4f6}h1{font-size:20px}
h2{font-size:15px;margin:32px 0 4px}p{margin:0 0 8px;color:#555}.row{display:flex;gap:12px;overflow-x:auto}
figure{margin:0}img{display:block;max-width:600px;border:1px solid #ccc;background:#fff}figcaption{color:#555}</style>
<h1>${esc(base.slice(0, 8))} → working tree: ${differing.length} differ, ${fresh.length} new, ${units} units</h1>
${noise ? `<p>${noise} within the noise of rasterisation (at most ${NOISE.pixels} pixels, ${NOISE.levels} levels).</p>` : ''}
${acknowledged.length ? `<p>Acknowledged: ${acknowledged.map(esc).join(' · ')}</p>` : ''}
${rows || '<p>No difference.</p>'}
</html>\n`,
);

const summary = [
  `### Visual regression — ${base.slice(0, 8)} → ${git('rev-parse', '--short', 'HEAD')}`,
  '',
  `${units} units in ${pages.length} pages × ${VARIANTS.length} variants (${browsers.join(', ')}): ` +
    `${differing.length} differ, ${fresh.length} new` +
    (noise ? `, ${noise} within the noise of rasterisation.` : '.'),
  ...(differing.length || fresh.length
    ? ['', '| | Unit | Page | Variant |', '| --- | --- | --- | --- |']
    : []),
  ...found.map((f) => `| ${f.kind} | ${f.key} | ${f.route} | ${f.browser} ${f.variant} |`),
  ...(acknowledged.length ? ['', `Acknowledged (${TRAILER}): ${acknowledged.join(' · ')}`] : []),
].join('\n');
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');

const where = `report: ${join(report, 'index.html')}`;
if (!differing.length) {
  const also =
    (fresh.length ? `, ${fresh.length} new` : '') + (noise ? `, ${noise} within noise` : '');
  console.log(`✓ visual: ${units} units the same${also}; ${where}`);
  process.exit(0);
}
if (acknowledged.length) {
  console.log(
    `✓ visual: ${differing.length} unit(s) differ, acknowledged — ${acknowledged.join(' · ')}; ${where}`,
  );
  process.exit(0);
}
console.error(
  `✗ visual: ${differing.length} unit(s) differ from ${base.slice(0, 8)}; ${where}\n` +
    `  If meant, say what changed in a commit message line: "${TRAILER}: …"`,
);
process.exit(1);
