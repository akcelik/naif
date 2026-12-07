<p><img src="https://akcelik.github.io/naif/naif-logo.svg" alt="" height="72"></p>

# @akcelik/naif

An Angular component library for infrastructure consoles.

Structure is drawn with a single 1px line, and a line means what its tone and
place say, not its weight. Controls are felt, not drawn: buttons, fields and
choices are borderless plates whose tone deepens under the hand, layers stand
on a mat, and focus is a soft halo. Colour appears only when there is a state
to tell; everything else is still.

- **No dependency beyond Angular.** Overlay, tree, data grid and charts are
  built in.
- **Standalone, signals, OnPush.** Inputs and outputs are `input()` /
  `output()`; two-way values are `model()`.
- **Fonts embedded:** Inter and IBM Plex Mono as woff2, under the OFL. No CDN.
- **Accessible:** WCAG 2.1 AA and 2.2's target size, forced colours, reduced
  motion, keyboard first; checked with axe-core in both themes, in Chrome
  and Firefox.

The showcase draws every component in every state, and finds one by its
name, class or selector (press `/`): https://akcelik.github.io/naif/

## Install

```sh
npm install @akcelik/naif
```

Angular 22 (`@angular/core`, `common`, `forms`, `router`) and RxJS 7, which
Angular itself depends on, are peer dependencies.

Add the theme to `angular.json` → `styles`:

```jsonc
"styles": ["node_modules/@akcelik/naif/styles/naif.css"]
```

Or from a Sass stylesheet, as a UIStruct app does:
`@use '@akcelik/naif/styles/theme';` (in `angular.json` the path needs its
extension: `@akcelik/naif/styles/theme.scss`).

## Use

```ts
import { NaifButton, NaifIcon } from '@akcelik/naif';
```

```html
<button naif-button variant="primary" icon="plus">Add CSV</button> <naif-icon name="host" />
```

- **Entry points:** each family is its own entry point —
  `@akcelik/naif/datagrid`, `/chart`, `/tree`, `/shell`, `/dialog`,
  `/button`… one per folder — and `@akcelik/naif` exports them all. Either
  import path splits the same way: a component used only on a lazy route
  is loaded with that route, not up front. The shell's task panel loads
  its ledger (and the datagrid under it) only when it opens, fetched ahead
  while the browser is idle. Names with `ɵ` in `@akcelik/naif/core` are the
  library's own and may change in any version.

- **Theme:** follows `<html data-theme="light|dark">`; without the attribute
  it follows the operating system. `NaifThemeService` writes the attribute.
- **Before the first paint:** `NaifThemeService` and `NaifDensity` act once
  Angular runs. So that a dark choice on a light system does not paint light
  first, and a compact page does not jump, put `NAIF_BOOT_SCRIPT` as it is in
  an inline script in `<head>`:

  <!-- prettier-ignore -->
  ```html
  <script>try{var s=localStorage,r=document.documentElement,t=s.getItem('naif-theme'),d=s.getItem('naif-density');if(t==='light'||t==='dark')r.setAttribute('data-theme',t);if(d==='compact')r.setAttribute('data-naif-density',d)}catch(e){}</script>
  ```

  Under a strict CSP allow it by its hash (see
  [Content Security Policy](#content-security-policy)). The keys are
  `NAIF_THEME_KEY` and `NAIF_DENSITY_KEY`.

  Where the policy allows no inline script at all, the package carries the
  same script as a file, `boot/naif-boot.js`. Copy it with the app's assets
  and load it, not deferred, in `<head>`:

  ```json
  "assets": [{ "glob": "naif-boot.js", "input": "node_modules/@akcelik/naif/boot", "output": "/" }]
  ```

  ```html
  <script src="naif-boot.js"></script>
  ```

- **Moving from UIStruct:** what UIStruct kept in `localStorage` is taken
  over the first time Naif reads it — a grid's columns (`strct-dg:<key>`), the
  theme (`strct-theme`) and the palette (`strct-palette`) are copied to Naif's
  keys. UIStruct's keys stay as they were, so going back to UIStruct finds
  every user's choices from before the move. A value Naif cannot read is
  left where it is. While the way back is open, `provideNaifUiStructWriteBack()`
  writes each change under UIStruct's keys too, in the form UIStruct reads;
  give it a function (`() => Date.now() < until`) and it stops by itself.

- **Right to left:** `dir="rtl"` on `<html>` (or any region) mirrors every
  component: sides are logical, what moves turns, directional icons turn.
  A number with its unit and a time axis read left to right in every
  language; names take their own direction.
- **Density:** comfortable by default; `data-naif-density="compact"` on any
  element makes that region compact. `NaifDensity` sets it for the page.
- **Words:** every built-in word (labels, states, counts) can be given in
  another language: `provideNaifText()` for the small components (tag,
  copy, meter, badge, modal, wizard, breadcrumb…), and `provideNaifDatagridText()`,
  `provideNaifTreeText()`, `provideNaifShellText()`,
  `provideNaifEmptyStateText()`, `provideNaifStateCompareText()`, `provideNaifLedgerText()` and
  `provideNaifChartText()` for the rest. A component's own input (`label`,
  `closeLabel`…) still wins for that one element. Give your language too
  (`provideNaifText({ lang: 'tr', … })`): Naif puts it on the labels it sets
  in capitals, so that a Turkish "i" becomes "İ" and an English one "I".
- **Numbers and time:** numbers follow Angular's `LOCALE_ID`, through
  `Intl`; capacities count in 1024s; a time is shown in the user's time
  zone, with its UTC in the tooltip.
- **Server rendering:** every component renders on the server and hydrates
  in the browser with nothing skipped — no `ngSkipHydration` needed. What
  needs a window (measuring, storage, the system's theme) waits for the
  browser; put `NAIF_BOOT_SCRIPT` in the page so a stored theme is applied
  before the server's drawing is shown. The showcase is prerendered this
  way, every chapter checked for a hydration mismatch.
- **Toasts:** place `<naif-toast-outlet />` in your shell to keep toasts in
  the app's theme and in its F6 cycle; otherwise one is made in `<body>`.
- **Diagnostics:** in development, a component given something it accepts
  but cannot honour says so once in the console, under its own name
  (`[naif-datagrid] 600 rows, and nobody listens to (query)…`). Production
  builds carry none of it.

## Browsers

Chrome and Edge 120, Firefox 121, Safari 16.4, and every later version.
What Naif needs — container queries, `:has()`, `:dir()`, logical
properties, `<dialog>`, `inert` — is in each of them. What came later is
used only where it is there: `light-dark()` (the themes have a fallback
without it) and the popover API (which keeps toasts above an open dialog).

On every push, every showcase page is checked in Chrome and Firefox — axe
in both themes, reflow at 320 px, right to left, hydration — and every
figure is compared, pixel for pixel, with the version before. Safari is
not checked by machine.

## Theming

Every colour a component uses is a semantic token — `--nf-surface-*`,
`--nf-line-*`, `--nf-text-*`, `--nf-fill-*`, `--nf-accent*`,
`--nf-status-*` — and each holds its light and its dark value.

**The accent is the colour meant to be yours.** It, and all that follows it
(the selected row, the accent plates, the focus halo), comes from one
scale, of which Naif uses eight steps. Give the scale your hue, keeping each
step's lightness; both themes, and the fallback for older browsers, follow:

```css
:root {
  --nf-blue-50: …; /* selection and accent plate, light */
  --nf-blue-100: …; /* their hover, the selected line, light */
  --nf-blue-300: …; /* pressed plate and focus halo, light; accent hover, dark */
  --nf-blue-400: …; /* accent, dark */
  --nf-blue-700: …; /* accent, light */
  --nf-blue-800: …; /* accent hover, light; pressed plate and focus halo, dark */
  --nf-blue-900: …; /* hover plate, the selected line, dark */
  --nf-blue-950: …; /* selection and accent plate, dark */
}
```

Naif's contrast is checked for its own values. With yours, keep the accent
at 4.5:1 or more as text on `--nf-surface-ground`, `-sheet`, `-band`, on
`--nf-fill-plate` and on `--nf-fill-accent-plate` and its hover, in both
themes; the plates stay pale in light and deep in dark, so that text on
them keeps its 4.5:1 too.

A scale step works only on `:root`, where the semantic tokens are made from
it. Every other `--nf-*` token can be set as well: a semantic or component
token on `:root` or on a region (`--nf-dialog-w-l`, `--nf-menu-max-w`…).
The status colours carry meaning — ok, watch, critical — and the greys carry
the contrast table: change them knowing that Naif's checks no longer speak
for them.

## Content Security Policy

Naif runs under a strict policy. It has no `eval` and no `innerHTML` (an
icon is built element by element), makes no style sheet at run time, and
works where Trusted Types are enforced. What it asks of the policy:

```text
script-src 'self' 'sha256-AbNSMYPSndfVHEevAJXfHQG7e6AH/xX+yS2J9rU2iwg='
style-src 'self' 'nonce-…'
style-src-attr 'unsafe-inline'
font-src 'self'
require-trusted-types-for 'script'; trusted-types angular angular#bundler
```

- **`script-src`:** the hash is `NAIF_BOOT_SCRIPT`'s, if you put it in the
  page. Load `boot/naif-boot.js` instead and `script-src 'self'` is the whole
  of it: no hash to carry from one version to the next.
- **`style-src`:** Angular writes component styles in `<style>` elements.
  Give it the page's nonce — `ngCspNonce="…"` on the root element, or the
  `CSP_NONCE` token — or allow `'unsafe-inline'`.
- **`style-src-attr`:** only for pages drawn on the server. Naif sets sizes
  and places (an icon's size, a meter's fill, a tree row's place) through the
  CSSOM, which a policy does not govern; but in the server's HTML they are
  `style` attributes. Refused, the page shows without them until it
  hydrates, when Angular writes them again. Allowing style attributes keeps
  the server's drawing whole and leaves scripts as strict as before.
- **`font-src`:** the fonts are in the package, served from your origin.

Checked under that policy (styles by nonce, Trusted Types enforced), in
Chrome and Firefox: every showcase page drawn in the browser, without a
violation; every page drawn on the server, without one once
`style-src-attr` allows attributes.

## Versioning

Naif follows [Semantic Versioning](https://semver.org/). Before 1.0 a minor
version may still break; from 1.0 only a major version does.

**What is public**

- Every name exported from `@akcelik/naif` and its entry points, as the
  repository's [`api/naif.api.md`](https://github.com/akcelik/naif/blob/main/api/naif.api.md)
  writes it down — not names starting with `ɵ`, not protected members, and
  not members whose documentation says `@internal` (one component's
  handshake with another).
- In templates: selectors, inputs and outputs by the names you bind
  (`aria-label`, `[(value)]`), and the slots a component projects
  (`[naifDatagridToolbar]`, `naif-modal-footer`).
- In styles: the `--nf-*` tokens; `data-theme` and `data-naif-density`; and
  the six component properties their documentation names —
  `--naif-icon-size`, `--naif-glyph-edge`, `--naif-glyph-ink`,
  `--naif-empty-state-inset`, `--naif-toasts-bottom`, `--naif-tree-pad`.
- The stored keys (`naif-theme`, `naif-density`), and `NAIF_BOOT_SCRIPT`
  with its CSP hash and its file, `boot/naif-boot.js`.

**Kept for UIStruct applications:** the class names of UIStruct's own parts
(`naif-dg__sortbtn`, `naif-tnode__label`, `naif-modal__dialog` …, after the
prefix rename) ride as second classes on the Naif elements that do the same
job, so selectors and tests written on UIStruct still find them. They stay
within a major version. They are hooks only: no Naif style reads them, and
styling through them is styling the markup.

**Not public:** a component's markup and its other `naif-*` classes, every other
`--naif-*` property, and the English the components say by default. Style a
component through its inputs and the tokens, and give your own words through
the providers: then a version that redraws a component, or says something
better, changes nothing for you.

**Which version a change needs**

- **Patch:** a fix that keeps the API — a drawing brought back to the
  specification, a keyboard or assistive-technology fix (even one that
  changes an ARIA attribute), a performance fix.
- **Minor:** anything added — a component, an input, an output, an icon, a
  token, an entry point, a word to translate; a token's value tuned; a
  default English word bettered; the next Angular major supported beside the
  current one; a name marked `@deprecated`, with what replaces it.
- **Major:** anything removed or renamed, or changed so that code that
  compiled no longer does — a name, an input, an output, a selector, a slot,
  an entry point, an icon name, a token; an Angular major no longer
  supported; the boot script or the stored keys changed. A deprecated name
  goes no sooner than the next major.

`npm run check:package` compares the built package with the API record and
fails on any difference, saying whether it is only an addition (a minor
version) or a removal or change (a major one). Decision K-35 in the
repository has the reasoning.

## Changes

What each version changed, and what to do about it, is in
[CHANGELOG.md](./CHANGELOG.md).

- **From 0.6:** everything 0.6 exports stays in 1.0; 1.0 adds to it.
- **From a version before 0.6** (withdrawn from npm): the 0.6.0 entry lists
  every name that was removed, and what replaces it.
- **Angular:** Naif 1.x is for Angular 22. The next Angular major comes
  beside it in a minor version; an Angular major is dropped only in a Naif
  major.

## License

MIT. The embedded fonts are under the SIL Open Font License; their licences
are in `styles/fonts/`.
