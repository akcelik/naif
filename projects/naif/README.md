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
  motion, keyboard first; checked with axe-core in both themes.

The showcase draws every component in every state:
https://akcelik.github.io/naif/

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
  it follows the operating system. `NaifTheme` writes the attribute.
- **Before the first paint:** `NaifTheme` and `NaifDensity` act once
  Angular runs. So that a dark choice on a light system does not paint light
  first, and a compact page does not jump, put `NAIF_BOOT_SCRIPT` as it is in
  an inline script in `<head>`:

  <!-- prettier-ignore -->
  ```html
  <script>try{var s=localStorage,r=document.documentElement,t=s.getItem('naif-theme'),d=s.getItem('naif-density');if(t==='light'||t==='dark')r.setAttribute('data-theme',t);if(d==='compact')r.setAttribute('data-naif-density',d)}catch(e){}</script>
  ```

  Under a strict CSP allow it by its hash:
  `script-src 'sha256-AbNSMYPSndfVHEevAJXfHQG7e6AH/xX+yS2J9rU2iwg='`.
  The keys are `NAIF_THEME_KEY` and `NAIF_DENSITY_KEY`.

- **Right to left:** `dir="rtl"` on `<html>` (or any region) mirrors every
  component: sides are logical, what moves turns, directional icons turn.
  A number with its unit and a time axis read left to right in every
  language; names take their own direction.
- **Density:** comfortable by default; `data-naif-density="compact"` on any
  element makes that region compact. `NaifDensity` sets it for the page.
- **Words:** every built-in word (labels, states, counts) can be given in
  another language: `provideNaifText()` for the small components (tag,
  copy, meter, status, dialog, breadcrumb…), and `provideNaifDatagridText()`,
  `provideNaifTreeText()`, `provideNaifShellText()`,
  `provideNaifStateText()`, `provideNaifStateCompareText()`, `provideNaifLedgerText()` and
  `provideNaifChartText()` for the rest. A component's own input (`label`,
  `closeLabel`…) still wins for that one element.
- **Toasts:** place `<naif-toast-outlet />` in your shell to keep toasts in
  the app's theme and in its F6 cycle; otherwise one is made in `<body>`.
- **Diagnostics:** in development, a component given something it accepts
  but cannot honour says so once in the console, under its own name
  (`[naif-datagrid] 600 rows, and nobody listens to (query)…`). Production
  builds carry none of it.

## Changes

What each version changed, and what to do about it, is in
[CHANGELOG.md](./CHANGELOG.md).

## License

MIT. The embedded fonts are under the SIL Open Font License; their licences
are in `styles/fonts/`.
