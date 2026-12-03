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

Angular 22 (`@angular/core`, `common`, `forms`, `platform-browser`, `router`)
is a peer dependency.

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

- **Theme:** follows `<html data-theme="light|dark">`; without the attribute
  it follows the operating system. `NaifTheme` writes the attribute.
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

## License

MIT. The embedded fonts are under the SIL Open Font License; their licences
are in `styles/fonts/`.
