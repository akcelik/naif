# Changelog

All notable changes to `@akcelik/naif`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/) — before 1.0, a minor version may
change what was there; from 1.0 on, only a major version does.

## 1.9.0 — 2026-12-08

Picking rows in a datagrid moves nothing: the selection's actions stand in
the toolbar at all times, on or off by what is picked, and the footer only
counts (K-82). The quick filter is quiet and sits at the toolbar's end;
typing in it moves nothing either (K-83). A busy button fills as a glass
of water seen from the side (K-84). The showcase gains an Examples
chapter: four plates — a dashboard, an inventory, a host's page and an
alerts console — each drawn with the library alone (K-81).

### Added

- **Datagrid:** a bulk action takes `when(rows)`: `true` when it fits the
  picked rows, or the sentence that says why not, which keeps it off and
  is said in its tooltip. `NaifDatagridBulkAction` takes the row type
  (`NaifDatagridBulkAction<T>`, `unknown` by default).
- **Datagrid text:** `nothingSelected` ("No rows are selected."), the
  reason the selection's actions are off; optional, English when not
  given.

### Changed

- **Datagrid (K-82):** the selection band under the toolbar is gone. The
  selection's actions — the `bulkActions`, "Select all 214" when the rows
  run past a page, Clear selection — are a group in the toolbar after the
  page's slots, there at all times: off with the reason while nothing is
  picked, on when rows are. The footer says only what there is: the
  range, the total and, after them, "**2** selected"; its one set of
  buttons is the pager. Picking and letting go change tones and that
  count, nothing else: no row, no toolbar, no footer moves. A grid with
  bulk actions always has its toolbar; a grid that picks several rows
  always has its footer. The offer "All 25 rows on this page are
  selected" left with the band. `naif-dg__count-sel` is in the footer,
  still absent with no selection.
- **Datagrid (K-83):** the quick filter is a quiet field at the end of the
  toolbar, beside the tools: no plate at rest, only the magnifier and its
  quiet words; the plate under the pointer, the accent's tint in the hand,
  the plate kept while it holds words. Its count ("1 / 214") stands inside
  it, at its end. `filtering.align` now defaults to `end`, as UIStruct's
  did; `start` keeps the old place, and either way the keyboard meets it
  where the eye does.
  "Select all 214" stands whenever the rows run past a page, whatever the
  quick filter leaves: typing changes its number, not whether it is there
  nor its width; with nothing left it is off ("No rows match the filter").
- **Button (K-84):** `loading` fills the plate as water fills a glass seen
  from the side: the hover's tone rises from the foot, its surface a 2 px
  line in the pressed tone, and the words stay put. A number is the
  water's height (it was the width); `true` pours it to the brim at the
  loading line's pace, holds it a moment, lets it go and pours again, in
  place of the tone that drifted across. Under reduced motion the glass
  stands full and still; under forced colours only its surface is drawn,
  in the highlight, so the words stay legible.

## 1.8.0 — 2026-12-08

Every layer is lifted off the page by a shadow, as menus were in 1.7.0:
no mat, no frame (K-79). Every object on the page is lifted by a softer
one in place of its four-sided line (K-80). Three gaps found in the last check of a UIStruct
application on Naif (K-77), and two app-wide datagrid defaults that let a
table fit its sheet and its values wrap, as UIStruct's did (K-78).

### Added

- **Datagrid:** `provideNaifDatagridDefaults()` takes `fit` and `wrap`.
  `fit: 'sheet'` makes a table its sheet's width: a stated column width
  stands where the row fits and gives way toward the column's content
  where it does not; a column that states none takes what is left, never
  narrower than its header. `wrap: 'unless-single-line'` wraps the values
  of every grid that is not `singleLine` — a number with its unit, a name
  of a machine (`mono`) and a column that says `wrap: false` keep one line.
  No value is cut; a table still scrolls sideways where a value cannot
  wrap, or once a column has been dragged. Given neither, nothing changes.
- **Tree:** `issueInsideCount` is also given the ring's state and the
  tree's word for it, `worst` and `worstText`; a function that takes only
  the first two says what it said.
- **Tokens:** `--nf-sheet-shadow` and `--nf-sheet-shadow-hover`, the
  shadow an object on the page rests on and the one it takes under the
  pointer (K-80).

### Changed

- **Objects (K-80):** no object on the page is closed by a line on four
  sides. A sheet, a datagrid, a table, the tree panel and a `framed` tree,
  a card, an object card, a metric tile, the wizard as a page, a hero, a
  stack, a `boxed` accordion panel, `cards` steps, the transfer's sides,
  the code box, the diff, the log viewer, a chart frame, a media frame,
  the `split` login frame, flow and wiring nodes and the state's error
  code box keep a transparent 1 px border and rest on
  `--nf-sheet-shadow`. A card, an object card, a metric tile, an
  interactive media frame and a flow box under the pointer take
  `--nf-sheet-shadow-hover` in place of a darker line; the focus halo is
  laid over the shadow. `frameless` and `flush` grids and charts, and the
  login on a narrow screen, have no shadow. Forced colours draw the
  border in `CanvasText`. Band lines, row lines, dividers, the shell's
  seams, the selected line, key caps, colour swatches and glyph tiles keep
  their lines. UIStruct's `--sh` and `--shadow-rest` are the new shadow.
- **Layers:** a dialog and the wizard in it, a popover, the select,
  combobox, cascade and tree-select panels, the date, time and colour
  pickers, the command palette, the notification centre, a drawer, a
  window, a toast, the tour's card — every `.naif-layer` — is lifted off
  the page by `--nf-overlay-shadow`, the menus' shadow (K-76), in place of
  the 6 px mat. The shell's drawers cast it on the side they lay over the
  content; the tree's refusal note takes it too. UIStruct's `--shh`,
  `--shadow-elevated` and `--shadow-floating` are that shadow. The 6 px
  gaps — to the anchor, between toasts, from the window's edge — stay.
  `--nf-overlay-mat` and `--nf-overlay-mat-color` stay as tokens; the
  library no longer draws a mat with them.
- **Tour:** the light round the target has no ring of the ground's colour;
  the scrim starts 6 px out and the strip between is the page itself.
- **Cascade select:** a group's column stands edge to edge with its
  column, as a submenu does.
- **Datagrid:** `minWidth` is `undefined` unless set: the table is still
  at least its one-line width (`max-content`) unless the app's `fit` or
  `wrap` default says otherwise. A grid's own `minWidth` wins over both.
- **Tree:** a closed branch says how bad the worst of its trouble is, in
  the tree's own word for the state: ", 2 issues inside, the worst
  critical"; ", 1 issue inside, watch". The ring's colour is no longer the
  only place it is said.

### Fixed

- **Modal:** in a `chromeless` modal a footer written in the body — a
  flush wizard's — ends at the modal's lower edge; it was pushed 18 px past
  it, its buttons cut.
- **Login:** the frame fills the window with no environment band too; with
  the band not drawn it fell into the band's row and stood its content's
  height.

## 1.7.0 — 2026-12-07

Menus are lifted off the page by a shadow, and a submenu opens by a press
(K-76).

### Changed

- **Menus:** an open menu — a dropdown, a context menu, a submenu, the
  menu service's and the tree's and the grid's — has no mat any more: it
  is lifted off the page by a soft shadow, `--nf-overlay-shadow` (a new
  token, with `--nf-overlay-shadow-color`), whose first ring is one
  unblurred pixel so a menu on a sheet of its own tone keeps its edge. A
  submenu sits edge to edge with its menu. Popovers, select panels,
  dialogs and toasts keep the mat.
- **Submenus:** open by a press, Enter, Space or →, no longer by the
  pointer passing over their item; the pointer passing over another item
  no longer closes an open one, and a second press closes it. Focus still
  follows the pointer.

### Fixed

- **Menu items:** when the end words — a reason, a hint, a shortcut — wrap
  under an item's name, the icon and the second action stay on the name's
  line instead of moving to the middle of the item. A one-line item keeps
  its height.

## 1.6.0 — 2026-12-07

Two things left over from the last trial of a UIStruct application on
Naif (K-74), and a way back to UIStruct that keeps every user's choices
(K-75).

### Added

- **Core:** `provideNaifUiStructWriteBack()`. While an application can
  still go back to UIStruct, each change Naif stores — a grid's columns,
  the theme, the palette — is written under UIStruct's key too, in the form
  UIStruct reads. It takes a function, asked at every write, so it closes
  itself when the way back does.

- **Icons:** `activity` (a pulse line) and `move` (arrows to four sides),
  and `play` as another name for `start`. A UIStruct application wrote
  these three names; UIStruct drew nothing for them, and neither did
  Naif. `NaifIconName` takes them.

### Changed

- **Storage:** UIStruct's stored choices (`strct-dg:<key>`, `strct-theme`,
  `strct-palette`) are copied to Naif's keys the first time and no longer
  removed. Going back to UIStruct finds every user's layout and theme from
  before the move; Naif reads and writes only its own keys.

### Documentation

- **Migration guide:** the sign-in page's row, which K-73 named but did
  not write. Controls stay their size (give them `size="lg"`), the form is
  at most 440 px whatever `mainWidth` is, and only `critical` lays the
  band on a plate.

## 1.5.0 — 2026-12-07

A UIStruct application was tried again, and deeply, on 1.4.0: every
behaviour it relies on had to be the same in Naif, or better. What broke
it, or fell short, is closed here (K-73).

### Added

- **Tree:** `NaifTreeIndex.keys` gives each node's key as the tree uses
  it: its id, else its label, or its path where an id-less label repeats.
- **Chart:** in development, a chart given more than four series warns
  once and points at `naif-small-multiples` (§20); so does a donut with
  more than four slices and no status.

### Changed

- **Empty words say nothing:** an empty string a page gives to a content
  text means "say nothing", as in UIStruct; left unset, the text keeps
  Naif's words. This covers `emptyText` (datagrid, wiring, select,
  combobox, cascade-select, tree-select, hotkeys, table, heatmap,
  notification center, status matrix, chart, log viewer, transfer,
  command palette), `unlinkedText`, `placeholder` (select, cascade-select,
  tree-select, datepickers, inline edit), `gapText`, `nowLabel`,
  `loadingText`, `wrapLimitNote`, `emptyLabel`, `capsLockText`,
  `unreadText`, and the diff's labels. These inputs are typed
  `string | undefined` now (the datagrid's `emptyText`
  `string | null | undefined`); a template binding is unaffected. Text
  that names a control or a button keeps its default. A datagrid column's
  `emptyText: ''` leaves the cell blank.
- **Retry:** drawn only when `retryable` and someone listens to `(retry)`
  — empty state, datagrid, tree, time series, bar ranking, small
  multiples. A Retry nobody heard did nothing.
- **Datagrid:** thousands are grouped only in `numeric` columns; a VLAN,
  a PID or a revision is written as given.
- **Tree:** an unreachable node's glyph is cut by a 1 px line (dashed when
  orphaned), an off or suspended node carries the off ring on its glyph,
  and a stale one only steps its name back: the three no longer look
  alike.
- **Tree:** under `stale`, a failed refresh, or a node's stale or
  unreachable reach, the last known watch and critical marks stay, with a
  closed branch's ring and count; only a healthy mark becomes the unknown
  ring (it was every mark).
- **Dropdown:** one opened from an element follows it while the page
  scrolls and closes once it leaves view; a point menu and the menu
  service's menus still close on scroll.
- **Menu item:** a hint, shortcut or disabled reason that does not fit
  beside the name goes under it; the name is never cut, and nothing is
  drawn past the menu.
- **Modal:** its sizing has no weight (`:where`) and the width is a
  `max-width`, so a page rule with one class widens the dialog or fixes
  its height, as in UIStruct. The K-72 widths are unchanged.
- **Toast:** while a modal, confirm, drawer or command palette is open,
  the toast stack moves inside it, so it can be pressed and reached with
  Tab; it goes back when the layer closes.
- **Shell:** with `naif-vertical-nav`, the navigation stays a column down
  to 769 px and becomes a drawer at 768 px, as in UIStruct; Naif's own
  navigator keeps 1080 px.
- **Login:** fills at least the window (`100vh`, `100dvh`) in every
  layout.
- **Theme (UIStruct):** `--chart-1…8` are the inks the series are drawn
  with: 1–3 the text tones, 4 the control line, 5–8 repeat 1–4. A legend
  and a donut read `chart-N` as that ink.
- **Alert:** draws a LABEL only when `label` is given, as UIStruct's did;
  warning and critical still say their status to screen readers. It wrote
  "ADVISORY" before every warning and critical notice.
- **Meter, progress:** an unread value (`null`) is a 1 px dashed track,
  said as "Not read", not an empty bar that reads as 0 %.
- **Segmented, radio:** the native group name is the instance's own
  (`<name>-<n>`), so two groups with the same `name` no longer interfere.

### Fixed

- **Modal:** a page's capture guard on `.naif-modal__overlay` keeps a
  dismissible modal open again: a press on the scrim is sent to the
  overlay, as UIStruct's click was. Pressing a nested modal's fallback
  scrim no longer closes the outer one.
- **Datagrid:** `maxHeight: 'fill'` follows the window, its pane and a
  band inserted above it, and counts the flex or grid gap.
- **Datagrid:** Esc anywhere in the grid closes the detail pane and
  returns focus to its row; an inner layer's, a used key's and a search
  field's Esc are left alone.
- **Datagrid:** a select column shows a matching option's label when its
  value is `''` or `null`, not "—".
- **Datagrid:** while the order is held, a new row goes where the fresh
  order puts it, not after every held row.
- **Tree:** id-less nodes that share a label no longer vanish with their
  subtree; and an open context menu follows its source.
- **Select, combobox, cascade-select:** an option whose value is `null`
  ("None") shows as chosen while the value is empty, not the placeholder.
- **Segmented, radio group:** a page's `aria-label` and
  `aria-labelledby` survive; `aria-describedby` joins the page's.
- **Card:** a status card without a header keeps its status: a dot in the
  leading gutter, and its word.
- **Timeline:** each item says its status with its title ("Root CA,
  done").
- **Shell:** after choosing a destination in the drawer, focus lands on
  the content, its `<main>` or the ☰ toggle, never on `<body>`.

## 1.4.0 — 2026-12-07

A UIStruct application was moved to 1.3.1 by its prefix alone and its own
tests run. Six gaps were left, all Naif's; they are closed here (K-72).

### Added

- **Theme:** the boot script ships as a file too, `boot/naif-boot.js`
  (exported as `@akcelik/naif/boot/*`). A policy that allows no inline
  script copies it with the app's assets and loads it in `<head>`;
  `script-src 'self'` is then the whole of it, with no hash to carry from
  one version to the next. It is `NAIF_BOOT_SCRIPT`, byte for byte.
- **Modal:** `--nf-dialog-w-xl`, 1080 px. `size="xl"` draws at it; it drew
  as `lg` before.

### Changed

- **Modal:** a `chromeless` modal is as wide as the wizard it holds: the
  200 px step list beside a form as wide as `lg`, which is `xl`; a summary
  adds its own 220 px rather than narrowing the form. It was `lg` (880 px),
  where a wizard with a summary left its form 460 px.
- **Tree:** a closed branch draws how many below it are in trouble, a plain
  mono number 4 px beside its ring; the colour stays in the ring. The number
  is the one already said (", 2 issues inside"); unknowns get none. The
  record of the drawn row gains `issues` for it.
- **Datagrid:** `singleLine` cuts a long value, as UIStruct's does, rather
  than only keeping `wrap` columns on one line. A body value cell ends in an
  ellipsis at its column's stated width (a length: px, em, rem, ch), else at
  360 px; a dragged column is cut where it was dragged. The pick, the detail
  and expand arrows, the row's actions, group, section and detail rows and
  an edited cell are left alone. A cut cell says its whole text in the Naif
  tooltip under the pointer and under the keyboard; the text stays in the
  page, whole for a screen reader and for copying.

### Fixed

- **Datagrid, theme:** what UIStruct stored is taken over the first time
  Naif reads it — a grid's columns (`strct-dg:<key>`), the theme
  (`strct-theme`) and the palette (`strct-palette`) move to Naif's keys and
  the old ones are removed. An app moved by its prefix lost every user's
  layout at its first opening. A stored value Naif cannot read is left
  alone, and Naif's own key, where there is one, wins.
- **Search box:** `clear()` empties the input at once, not at the next change
  detection: a second Esc in a dialog reached the dialog only after one ran.

## 1.3.1 — 2026-12-06

### Fixed

- **Tree select:** a scroll over its open panel, with nothing in the tree
  left to scroll, goes on to the page, which puts the panel away, as a
  select's list does. The tree keeps its scroll to itself on a page; in the
  panel, Chrome left the page still and the panel open under the pointer.

## 1.3.0 — 2026-12-06

A review of 1.2.0 measured a UIStruct application again, moved by its
prefix alone: its surface, its production build, the browser and its own
tests. Behind the tests it found nine gaps, all Naif's; they are closed here
(K-71). The public API gains four additions and one changed parameter list,
below.

### Added

- **Tree:** `NaifTreeText.issueInsideCount` and `unknownInsideCount`, counted
  words for a closed branch (", 2 issues inside"), and
  `NaifTreeEntry.issues` / `unknowns`, the counts below a node, worked out
  once per data change in `naifTreeIndex`.

### Changed

- **Datagrid:** `NaifDatagridLabels.selectRowFor` takes the row's identity
  first, as UIStruct gives it, then its name: `(id: string, name: string)`.
  The identity is the row's `rowId` value; without one (or where an earlier
  row took it), its place among the rows, from 1. Naif's own text says the
  name, as before. An override written against 1.2.0 as `(name) => …` now
  receives the id; write it `(_id, name) => …`.
- **Toast:** the toasts are read through `NaifAnnouncer`, whose line is in
  the page before any toast comes: politely, a critical one at once. A toast
  has no live role of its own any more (it was `status` or `alert`, inserted
  with its words, which not every screen reader reads), so none is read
  twice. A running job is still not read; its result is, when `update()`
  ends it.

### Fixed

- **Format:** the pipes (`naifBytes`, `naifCapacity`, `naifRate`,
  `naifDuration`, `naifSi`) can be made with `new` outside an injector, as
  UIStruct's can; they take the page's locale when there is an injector.
- **Datagrid:** rows whose first column says the same get checkbox and
  action names no other row has. Each takes the words of the next columns
  that tell them apart ("Select web-01, 8080"), else its place ("row 3"). A
  column the rows share is passed over. An app's `rowName` is used as given.
- **Shell:** a flat button in a layer opened from the header (a menu, a
  popover, a dialog) keeps its own ink; the header's quiet tool ink leaked
  into it.
- **Tree:** a row says its meta, its tag and its count after its state, and
  a closed branch says how many are inside. Before, they were seen but not
  heard. States are said in UIStruct's order: reach, mode, power, health.
- **Window:** a control's hint (`minimizeHint` …) is its
  `aria-description` too, not only its tooltip.
- **Legend:** a row's description, and a disabled row's reason, are its
  `aria-description` when the row is a button; in a plain legend the
  description is said after the value.

## 1.2.0 — 2026-12-06

A third migration rehearsal opened an application written on UIStruct, moved
to Naif by its prefix alone, in the browser, and laid each of its pages
beside its UIStruct build: screenshots, the console, axe, 320 px. It found
six breaks no unit test could see; all six were Naif's, and are closed here
(K-70). The public API report is unchanged. What behaves differently now
behaves as UIStruct's component did, so an application moving by its prefix
meets what it was written for.

### Changed

- **Shell:** what is written in the shell besides its bar, ribbon and foot
  sits in a body. Where a content region (`[naifShellMain]` or a plain
  `<main>`) stands in it, the body is no box of its own and the regions are
  the grid's, as before. Where none does — the app wrote its sidebar and its
  column, each in a wrapper of its own, as UIStruct's shell takes them — the
  body is UIStruct's row: under the bar, across every column, its children
  side by side; a navigator anywhere in it is the drawer under 1080 px. The
  body carries UIStruct's `naif-shell__main` class as a hook; the content
  region's own class is now `naif-shell__content` (the classes are not
  public, README).
- **Theme:** with no choice stored, `NaifThemeService` follows the system, as
  UIStruct's does. The `data-theme` a page is written with decides only where
  there is no system to ask (server rendering); before, it was taken as a
  choice.
- **Button:** an `iconOnly` button with no `icon` of its own draws what is
  written in it — UIStruct's `<naif-icon>` inside — where it hid it as words.
  With `icon`, the words stay its name for the ear alone.
- **List:** under 400 px a row's meta goes under its title and its trailing
  stays at the end of the title's line, as UIStruct's list does; both went
  under before.
- **Sass theme (`styles/theme`):** gives the page the window's height
  (`html, body { height: 100% }`), as UIStruct's base did, so a shell or a
  sign-in page written in elements that give it none fills the window.
  `naif.css` leaves the page's height alone.

### Fixed

- **Datagrid:** its held head and columns stack inside it and no longer show
  above a drawer's scrim.
- **Radio group:** its development check for `2` against `"2"` waits for the
  render, so radios written by an `@for` in a layer drawn later no longer
  throw Angular's NG0950.

## 1.1.0 — 2026-12-06

A second migration rehearsal ran an application's own test suite, written
on UIStruct, against Naif by its prefix alone. What it found is closed here
(K-69). What stays as it is, because a binding rule asks for it, is listed
for the application in the migration guide (`docs/naif/naif-gecis.md`, §6).
The public API only grows: UIStruct's class names as hooks, and two
lifecycle interfaces in the API report. What behaves differently now
behaves as UIStruct's component did, so an application moving by its
prefix meets what it was written for.

### Added

- **UIStruct's class names:** where an application's selectors or tests
  reach into UIStruct's own parts (`naif-dg__sortbtn`, `naif-tnode__label`,
  `naif-wiz__foot`, `naif-sel__opt` …, after the prefix rename), the Naif
  element that does the same job carries the class as a second one, its
  modifiers under UIStruct's conditions. Datagrid, tree, shell, section
  menu, window dock, product switcher, state ribbon, command palette, chat,
  button, wizard, select, input-otp, card, list, empty state, metric tile,
  icon, dropdown item, accordion, status dot, hero, login, flow, badge,
  alert, input and progress. They are hooks only: no Naif style reads them,
  nothing is drawn differently, and they stay within a major version
  (README).

### Changed

- **Modal:** a closed modal leaves nothing in the page, as UIStruct's: its
  dialog, heading and body are drawn when it opens and taken away when it
  closes. A page that looked for a closed modal's heading or fields finds
  none. The dialog carries UIStruct's `naif-modal__dialog` class and
  `role="dialog"`, in a `naif-modal__overlay` that draws nothing, so a
  page's rules written for that frame still reach it. An Escape from
  outside every surface closes the topmost modal, as UIStruct's did; one
  inside a dialog, menu, listbox, tree or popover stays that surface's.
- **Field:** a segmented, a radio group, a switch, a checkbox or a grid
  written in a field is named by the field's label (`aria-labelledby`) and
  described by its hint and error; a switch and a checkbox keep their own
  words in the name. A field that holds no field control of Naif's — one of
  these, a value, a code — draws no plate round it.
- **Select:** an option is chosen on the pointer's press, as UIStruct's
  select chose it; the click that follows does nothing.
- **Datagrid:** `editor: 'select'` opens the library's select instead of a
  native one. A sorted head's words are its label alone; the arrow is drawn
  by the stylesheet, `aria-sort` says the order. A paged grid whose rows fit
  on one page says its count in the footer ("2 rows"), as UIStruct's did,
  not "1–2 of 2"; with more pages it says the range.
- **Product switcher:** a row's state is a status dot and its words, as in
  UIStruct's row, instead of a badge.
- **Tree:** a node with `hasChildren: true` stays a branch with
  `children: []`: it opens, empty, as UIStruct's did. Without
  `hasChildren`, `children: []` is still a leaf.

### Fixed

- **Field:** says in development only what it must — a native `input`,
  `select` or `textarea` written in it without `naif-input` — and no longer
  when it holds a segmented, a switch, a grid or words, or a control that
  comes after its first render. A text input's `placeholder` or `title`
  counts as its name of last resort, as the browser computes it.
- **Field controls:** an `aria-label` written on a control that holds its
  native one — `naif-select`, `naif-combobox`, `naif-number`, a date picker
  …, static or bound with `[attr.aria-label]` — names that native control,
  where it named nothing before; the control's own `ariaLabel` still comes
  first. Outside a field, a select's `listLabel` names its trigger where no
  `ariaLabel` does. The warning about an unnamed control names the first
  one on the page (`<naif-select formcontrolname="action">`).
- **Button:** an icon-only button named by the icon inside it
  (`<naif-icon ariaLabel="…">`) is not said to have no name.
- **Shell:** a shell given `skipLinkTarget` is not said to have no content
  region. A shell not yet measured takes its tier from the window's width,
  and a finished navigation closes an open drawer at any width.
- **Rail:** a rail drawn as icons alone — collapsed, or in the shell's
  column under 720 px — names each line by its label and shows it in the
  tooltip.
- **Tree:** a name bound as `[attr.aria-label]` on `naif-tree` names its
  `role="tree"`, not the element round it; `NaifTree` reads it in
  `ngAfterContentChecked`, which the API report now shows. A key event sent
  from a row acts on that row.
- **Searchbox, filter bar, datagrid quick filter:** the search input says
  `role="searchbox"`.
- **Tooltip:** answers the mouse's own `mouseenter` and `mouseleave` where
  no pointer event came first.
- **File:** a file zone outside a field is named by its prompt.
- **Metric tile, description list:** their words read whole with spaces
  between them ("Uptime 99.9 %", "Where Gold-01"), not run together; nothing
  drawn changes.
- **Form controls:** a value a form writes to a control after it is gone is
  dropped, instead of emitting `valueChange` to no one (Angular's NG0953).

## 1.0.0 — 2026-12-05

The first stable release: the code of 1.0.0-rc.1, unchanged. The public
API, written down in `api/naif.api.md`, is now fixed: a minor version adds
to it, and only a major version narrows or changes it (K-35). An
application built on UIStruct 7.27.1 moves to Naif by its prefix (K-61);
the transition table (`docs/naif/naif-gecis.md`) lists what is drawn the
Naif way. Coming from 0.10, read the CHANGELOG's entries for 1.0.0-rc.0
and 1.0.0-rc.1: they say each change, the breaking ones first.

## 1.0.0-rc.1 — 2026-12-05

The second release candidate for 1.0. A migration rehearsal moved an
application written on UIStruct to Naif by its prefix alone, and built it.
It found two gaps; both are closed here (K-67). Four small things round 3
left open are closed too (K-68).

### Added

- **Spinner** (`@akcelik/naif/spinner`): `naif-spinner` and
  `NaifSpinnerSize`, under UIStruct's name and inputs (`size`, `label`,
  `caption`), plus `delayed` as on the loading line. Naif has no turning
  ring: the spinner draws the loading line, the 2px accent stroke, in a box
  of its own (sm 28 × 14, md 48 × 24, lg 64 × 36). A caption stands on the
  line, which runs its width, and names it. It waits `--nf-delay-loading`
  (400 ms) in its place, unseen and unsaid, so nothing moves when it shows.
- **UIStruct's theme variables in the Sass theme**: the Sass theme
  (`@akcelik/naif/styles/theme`) now also defines UIStruct 7.27.1's
  unprefixed variables (`--bg-0` … `--bg-a`, `--b1` … `--b3`, `--t1` …
  `--t4`, `--acc` and its tints, status colours, `--space-*`, `--text-*`,
  `--radius-*`, `--shadow-*`, `--control-h-*`, `--icon-size-*`, `--chart-*`,
  `--z-*` …), each pointing to the Naif token with the same job, so an
  application's own stylesheets draw in Naif's look unedited. No new value:
  corners are square, shadows are none or the layer's mat, type sizes are
  those of Naif's roles. The file is `styles/uistruct.css`; `naif.css` does
  not load it.
- **Tree:** a written `naif-tree-node` takes an `id`, a data node's field
  name. A page that draws its nodes anew on each update keeps the row open,
  selected and focused. The id is not set on the element.

### Changed

- **Alert:** the line is drawn in a row inside the host (`naif-alert__row`),
  and the host is a block, as in UIStruct: a page may set its margin, or its
  display to block. Narrower than 560 px the mark, the LABEL and the × keep
  the first line, the sentence wraps under them and the actions go under
  it, at the end; the × no longer drops to a row of its own. The mark and
  the × stand by the sentence's first line. The alert takes the width it is
  given (`container: naif-alert / inline-size`).
- **Dev-mode display checks** are wired where UIStruct wires them:
  `naif-alert` (block), `naif-alert-bar` (block), `naif-state-ribbon` (flex,
  grid in the shell). A host hidden with `display: none` is not reported.

### Fixed

- **Menu panel:** opened beside `anchorRect` (no element), a second press on
  the button that opened it was counted as outside, so the menu closed and
  the button's click opened it again. A press in the anchor's box now
  belongs to the button, as with an element anchor; the layer counts an
  anchor that takes no presses by its box.

## 1.0.0-rc.0 — 2026-12-05

The first release candidate for 1.0. UIStruct is the measure (decisions
K-60, K-61): an application built on UIStruct moves to Naif by its prefix
(`strct-` → `naif-`, `Strct` → `Naif`). Where UIStruct names a component,
input, output, slot, type or value, Naif now names it the same, and takes
the part's whole API; where UIStruct departs from its own vocabulary, Naif
keeps one canonical name and accepts UIStruct's as well (K-62,
`docs/naif/naif-sozluk.md`). Values are UIStruct's words everywhere
(`neutral`, `accent`, `success`, `warning`, `critical`; `sm`, `md`, `lg`),
drawn as before. What UIStruct asks for and a visual rule refuses is
accepted and drawn the Naif way; the transition table
(`docs/naif/naif-gecis.md`) lists each case. Naif is used nowhere yet, so
Naif's own old names are renamed outright, without aliases.

### Breaking changes

- **Entry points (K-64):** each entry point is named after its part, as
  UIStruct names its folders: `@akcelik/naif/advisory` → `alert`,
  `dialog` → `modal` and `confirm`, `menu` → `dropdown`, `state` →
  `empty-state`, `status` → `badge` and `status-dot`, `loading` →
  `loading-line`. `NaifStatus`, `NaifStatusExtra` and `NAIF_STALE` are
  in `@akcelik/naif/core`. Imports from `@akcelik/naif` are unchanged.
- **Status (K-61):** `naif-status` is UIStruct's badge, `naif-badge`
  (`NaifBadge`: `state` → `status`, `srLabel` → `label`; adds `solid`,
  `tone`). `NaifStatus` is UIStruct's status type
  (`neutral | accent | success | warning | critical`); Naif's other marks
  are `NaifStatusExtra` (`off`, `pending`, `unknown`). New
  `naif-status-dot`. Every status-valued type takes UIStruct's words:
  `NaifStatTone` → `NaifMetricStatus`, `NaifChartLevel` →
  `NaifChartStatus`, and `watch` → `warning`, `ok` → `success`, `info` →
  `accent` in the card, property, tab count, gauge, heatmap, alarm
  summary, datagrid tone and scopes, segmented options, flow, wiring,
  legend and tree. The datagrid's tone class is
  `naif-datagrid__tone--warning`, and a bulk action's `tone` is
  `critical`.
- **Empty state:** `naif-state` is `naif-empty-state` (`NaifEmptyState`):
  `state` → `variant` (`forbidden` → `denied`, `not-found` → `notfound`),
  `heading` → `title`, `headingLevel` → `titleLevel`, `sentence` →
  `description`; adds `icon`, `tone`, `size`. `NaifStateText` →
  `NaifEmptyStateText`, `provideNaifStateText` → `provideNaifEmptyStateText`,
  `NaifProblem.sentence` → `description`.
- **Button:** variants `primary`, `neutral`, `critical`, `outline`, `flat`,
  `link` (`secondary` → `neutral`, `danger` → `critical`, `quiet` and
  `ghost` → `flat`), sizes `sm | md | lg | mini` (`s/m/l` → `sm/md/lg`),
  `busy` → `loading`; adds `solid`, `disabledReasonPosition`. A reason
  acts while the button is `disabled`, as in UIStruct.
- **Modal:** `naif-dialog` → `naif-modal` (`NaifDialog*` → `NaifModal*`),
  `heading` → `title` (optional), `dismissable` → `dismissible`, sizes
  `sm | md | lg | xl`, `ng-template[naifDialogBody]` →
  `[naifModalContent]`, `naif-dialog-footer` → `naif-modal-footer` and
  `[naifModalFooter]`. Esc and the scrim close only a `dismissible` modal
  (or with `closeOnEscape` / `closeOnBackdrop`), as in UIStruct; the
  confirm dialog keeps Esc as Cancel. `NaifConfirmOptions.danger` →
  `tone` (`NaifConfirmTone`: `default | critical`, UIStruct's words).
- **Alert:** `naif-advisory` → `naif-alert` (`NaifAlert`): `tone` →
  `type` (`info | success | warning | critical`), the action slot is
  `[naifAlertActions]`, `NaifText.advisory` → `NaifText.alert`.
- **Toasts:** `NaifToasts` → `NaifToastService`; `show(options)` →
  `show(message, options?)` returning an id; `tone` → `type`, `meta` →
  `description`, `close` → `dismiss`, `items` → `toasts`; the item's
  `(dismissed)` → `(closed)`, `(acted)` → `(activated)`.
- **Dropdown:** the menu family is UIStruct's dropdown: `naif-menu` →
  `naif-dropdown` (the trigger is projected inside, or given by
  reference), `naif-menu-item` → `naif-dropdown-item` /
  `a[naifDropdownItem]` / `button[naifDropdownItem]` (`danger` →
  `critical`, `note` → `hint`), `naif-menu-divider` →
  `naif-dropdown-divider`, `[naifMenuTrigger]` → `[naifDropdownTrigger]`,
  `context` → `title`, `open(anchor)` → `openFrom(anchor)`, `isOpen` →
  `open`; `NaifContextMenu` → `NaifContextMenuTrigger`. `NaifMenuItem` is
  now UIStruct's item interface.
- **Forms:** `naif-switch` → `naif-toggle` (entry `@akcelik/naif/toggle`);
  `select[naif-select]` → `select[naif-input]`; `naif-select` is
  UIStruct's options-array select and `NaifOption` its option interface
  (the `naif-option` element is gone); `naif-combobox` is UIStruct's
  editable combobox; `noMatchText` → `emptyText`; control sizes `s/m/l`
  → `sm/md/lg` (`NaifControlSize`); radio group and segmented `label` →
  `ariaLabel`; radio group `choose()` → `select()`; checkbox and toggle
  `toggle()` → `onToggle()`.
- **Datagrid:** rebuilt on UIStruct's model. `trackBy` → `rowId`;
  `label`/`labelledby` → `ariaLabel`/`ariaLabelledby`; `searchable` and
  `[(search)]` → `filtering.quick` and `[(quickFilter)]`; `filters` →
  `scopes` (`NaifDatagridFilter` → `NaifDatagridScope`); `[(sort)]` and
  `[(hiddenColumns)]` → `[(columnState)]`; `tools` → `columnChooser` and
  `densityToggle`; `density` → `compact`; `framed` → `flush`; `pageSize`,
  `total`, `mode`, `(query)` → `paging` and `(lazyLoad)`
  (`NaifDatagridQuery` → `NaifDatagridLazyState`); `selectable` and the
  `Set` selection → `selection` and `[(selectedIds)]`; `activatable` →
  `interactionMode="grid"`; `groupBy` → `sections`; column `sub` →
  `description`, `compare` → `comparator`; `[naifDatagridToolbar]` →
  `[naifDatagridActionBar]`; `[naifDatagridCell]` → `[naifCell]`.
- **Table:** `NaifTableColumn` → `NaifColumn`, `NaifTableRow` →
  `NaifRow`, `NaifTableCellContext` → `NaifCellContext`,
  `[naifTableCell]` → `[naifCell]`.

- **Searchbox:** `(searched)` → `(search)`, UIStruct's name; the input's
  own native `search` event is stopped inside, as in the filter bar.
- **Disabled (K-64):** on every part, `disabled` decides and
  `disabledReason` explains, as in UIStruct's button and list. A reason
  alone no longer disables the checkbox, toggle, radio, segmented and its
  options, select, combobox and `NaifOption`, cascade select, tree select,
  datepicker, datetime picker, colour picker, dropdown item, menubar,
  transfer, state compare's row actions, tabs (`NaifTabItem.disabled`),
  list item, tag-add or section menu; give `disabled` with the reason.
- **Canonical names (K-62, K-64):** where UIStruct's part departs from the
  vocabulary, the canonical name is added and UIStruct's stays: alert
  `status`, `dismissible`, `closeLabel`; drawer `dismissible`; empty
  state `level`, `status`; status dot, list, pagination, toast outlet,
  code and breadcrumb `ariaLabel`; signpost and tooltip `placement`;
  splitter, divider and wizard `orientation`; tour `(closed)`; transfer
  and log viewer `emptyText`; command palette and menubar `(select)`;
  datagrid `dense`; card header, section header, accordion and hero
  `title`; `variant` beside `appearance`; `description` beside `caption`,
  `subtitle` and `note`; chat `loading`; tree `flush` and
  `(nodeActivate)`; state ribbon `status`; login `bandStatus`. Naif's own
  old names are renamed outright: `heading` → `title`, `headingLevel` →
  `level`, `note` and `sub` → `description`, `tone` and `toneLabel` →
  `status` and `statusLabel` (stat, object card measure, desc, segmented
  option, datagrid column, row and scope, chart frame row),
  `labelledby` → `ariaLabelledby`, `framed` → `flush`, `busy` →
  `loading`, `limitLevel`/`thresholdLevel`/`guardrailLevel` → `…Status`,
  `itemSelect` → `(select)`, the glyph's sizes `m`, `l` → `md`, `lg`.
- **Providers (K-64):** `provideNaifToasts(NaifToastsConfig)` →
  `provideNaifToastDefaults(NaifToastDefaults)` (`NAIF_TOAST_DEFAULTS`;
  the item's `dismissLabel` → `closeLabel`); `provideNaifLedgerText` and
  `provideNaifStateCompareText` take `Partial<…Text>`;
  `NaifLedgerTextOverrides` is gone.
- **Confirm:** `NaifConfirm` → `NaifConfirmService`, UIStruct's (`active`,
  `settle()`, one question at a time, `naif-confirm-outlet`); options
  `body` → `message` (required, as in UIStruct), `action` →
  `confirmLabel`, `note` → `description`.
- **Cards (K-65):** `naif-card` is UIStruct's card (header, block,
  footer, collapsing); Naif's object card is `naif-object-card` in
  `@akcelik/naif/object-card` (`NaifCard*` → `NaifObjectCard*`). The
  property row is `naif-desc` / `div[naifDesc]` in
  `@akcelik/naif/description-list` (`NaifProperty` → `NaifDesc`, `copy`
  → `copyable`, `helper` → `hint`, `[naifPropertyAction]` →
  `[naifDescActions]`). Copy has its own entry point; `[naifCode]` is a
  directive (`NaifCodeInline`).
- **List, tabs, accordion:** list slots `[naifListLead|Detail|Meta|Action]`
  → `[naifListItemLeading|Description|Meta|Trailing]`; tabs `tabs` →
  `items`, `NaifTab` (interface) → `NaifTabItem` (`NaifTab` is the
  `naif-tab` child), `countTone` → `countStatus`; `[naifAccordionMeta]` →
  `[naifAccordionPanelMeta]`; the page header's badge slot →
  `[naifPageHeaderTitleMeta]`; `naif-code`'s `label` → `title`;
  `NaifHeroStatus` → `NaifStatus`.
- **Shell, tree, wizard, login:** `skipLabel` → `skipLinkLabel`. The tree:
  `NaifTreeNode` → `NaifTreeNodeData` (`name` → `label`, `lazy` →
  `hasChildren`, `off` → `power`), `label` → `ariaLabel`,
  `(selectionChange)` → `(nodeActivate)`, `[(expanded)]` →
  `[(expandedIds)]`. The wizard: `naif-wizard-step` → `naif-step`,
  `NaifWizardSummary` → `NaifWizardAside`. Sign-in is `naif-login` in
  `@akcelik/naif/login` (`product` → `brandName`, `glyph` → `brandIcon`,
  `tone` → `bandStatus`).
- **Charts, theme, icon:** the time series' `NaifChartSeries` →
  `NaifTimedSeries`, `NaifChartType` → `NaifTimeSeriesType`,
  `NaifChartEvent.level` → `status`; the chart frame's `trackBy` →
  `rowId`. `NaifTheme` → `NaifThemeService` (`mode` → `choice`,
  `resolved` → `mode`, `set` → `setMode`, `toggle` → `toggleMode`). The
  icon's `label` → `ariaLabel`. `NaifMetricStatus` moves to
  `@akcelik/naif/metric-tile`; `NaifGaugeThresholds` and
  `NaifHeatmapThresholds` → `NaifThresholds` (core).
- **Datagrid:** `NaifDatagridTone` → `NaifDatagridStatus`; state compare's
  `density` → `dense` (a switch), `NaifStateProperty.busy` → `loading`;
  ledger and state compare `label` → `ariaLabel`.
- **Heatmap (K-20, K-65):** a value equal to a threshold has not passed
  it, as in the gauge and the progress bar; the summary word
  `atOrAbove` → `above`.
- **Avatar:** UIStruct's `accent` and `accent-soft` tones are taken and
  drawn neutral: the accent is for interaction.
- **No longer public:** `isDisabled` on the cascade select, chips,
  datepicker, datetime picker, inline edit, searchbox and tree select;
  `NaifDatetimePicker.date`, `hour` and `minute`;
  `NaifTreeSelect.expandedIds`; `NaifMarkdownToken.template`. `open` on
  the colour picker, the speed dial and the notification center is a
  read-only `Signal`: `toggle()` and `close()` open and close them, with
  the layer placed and the focus kept.
- **Services (K-66):** `NaifHotkeys` → `NaifHotkeysService` and
  `NaifWindows` → `NaifWindowService`, as UIStruct names them. The window
  service takes UIStruct's members: `windows` is a writable signal,
  `register()` and `unregister()` are new, and `raise()` returns the next
  stacking order (it was `raise(window)`; a window raises itself with its
  own `raise()`).
- **Cascade select (K-66):** its panel is drawn by `naif-cascade-column`,
  and the panel's CSS classes take the column's name:
  `naif-cascade-select__columns`, `__column`, `__column--sub`, `__item`,
  `__label`, `__more`, `__check` and `__empty` →
  `naif-cascade-column`, `naif-cascade-column--sub`,
  `naif-cascade-column__item`, `__label`, `__more`, `__check` and
  `__empty`.

### Added

- **Round 3 (K-66): the rest of UIStruct's surface.**
  - `naif-tree-node`: a tree written as content, drawn by the same code
    as `nodes` (`health` and `(nodeActivated)` are UIStruct's names for
    `status` and `(nodeActivate)`).
  - `naif-shell` lays out `naif-header`, `naif-state-ribbon` and
    `naif-footer` in UIStruct's order; `NaifShellService.leadColumns` is
    measured. The wizard takes a default slot.
  - `naif-alert-bar` with `NaifAlertBarItem`, `NaifAlertBarLabels`,
    `NAIF_ALERT_BAR_LABELS` and `provideNaifAlertBarText` (`closable` is
    UIStruct's name for `dismissible`).
  - `naif-nav` and `naif-nav-item` (`@akcelik/naif/nav`);
    `naif-split-button` (`@akcelik/naif/split-button`; `(picked)` is
    UIStruct's name for `(select)`); `NaifText.moreActions`.
  - `naif-menu-panel` (the dropdown's panel, now public) and
    `naif-submenu`; `naif-cascade-column` and `NaifCascadeHost`; the
    cascade select's `size`, `isSelected()`, `openPanel()` and
    `closePanel()`. `(close)` is UIStruct's name for `(closed)` on the
    panel and the column.
  - `[naifOverlay]` and `NaifOverlayPlacement`.
  - `NaifAnnouncer` (`@akcelik/naif/announcer`); the reorder list speaks
    through it.
  - The window's `title` (`heading` is UIStruct's name for it).
  - The knob's `status` (`NaifKnobStatus`) and `thickness`; `size` on the
    input mask, datepicker, datetime picker, colour picker and tree
    select; the tree select's `openPanel()` and `closePanel()`, the
    colour picker's `toggle()` and `pick()`; the watermark's `fontSize`;
    the markdown's `inheritedTokens`.
  - `[naifModalContent]` on any element (`*naifModalContent`); the stack
    item as `div[naifStackItem]` and `naif-stack-item`.
  - `NaifConfirmRequest`; `naifShowTooltip`; `naifCheckHostInputs` and
    `naifCheckHostDisplay`, the first run in development by the alert,
    badge, status dot and tag; `NAIF_DP_MONTHS`, `NAIF_DP_DOW`,
    `NAIF_DP_DOW_FULL` and `naifDpPad`.
  - `NaifTextPart<T>` in core: every `provideNaif…Text` takes a deep
    partial and merges it key by key.
- **Round 2 (K-65):** UIStruct's frame beside Naif's shell
  (`naif-header` and header actions, `naif-vertical-nav`, `naif-rail`,
  `naif-footer`, `NaifShellService`); the tree's data, menus, drag and
  drop and state words; the wizard's whole API and
  `provideNaifWizardDefaults`; the card family; `naif-description-list`;
  the list's element forms; `naif-tab`; the page header, breadcrumb item
  and timeline elements; `naif-metric-tile` and `[naifMetricMeter]`;
  UIStruct's general chart; `naif-theme-switcher`; the icon's names,
  sets, defaults and marks and five vendor glyphs; the progress bar's
  segments, markers and thresholds; the tag's status, link and button
  forms; `naifFormatBytes`, `-Rate`, `-Duration`, `-Si` and the
  `naifBytes` pipe; the datagrid's `rowActions` and `(rowAction)`;
  `naif-confirm-outlet`.
- **Text classes and the Sass theme:** `naif-text-hint`, `-muted`,
  `-secondary`, `-lede`, `-overline`, `-success`, `-warning`,
  `-critical`, `-accent`, `naif-mono`, `naif-sr-only` in the theme;
  `@use '@akcelik/naif/styles/theme'` from Sass.
- **UIStruct's API on every part the four batches touched:** the modal's
  `hideFooter`, `chromeless`, `draggable`, `panelClass`,
  `backdropClass`, `variant`; the alert's `icon`, `closable`,
  `(closed)`; the toast service's `info`, `success`, `warning`,
  `critical`, `update`, `pause`, `resume` and read history; the
  dropdown's `align`, `popover`, item slots and groups, item-array menus
  (`NaifMenuService`, `[naifContextMenu]` with items); the tooltip's
  `tooltipPosition`; the field's `layout`, prefix and suffix slots,
  `[naifFieldValue]`, `ng-template[naifFieldHint]`,
  `provideNaifFieldDefaults`, an optional label; `[naifControlSize]` and
  `[naifControlDescription]`; the input's `size` and `mono`; the
  combobox's `clearable`, `multiple`, `loading`, `allowCustomValue`; the
  radio group's `card` variant; segmented `size`, `block` and counts;
  sizes on the searchbox, number, password, input-otp and time range;
  the datagrid's virtual rows, paging, header filters, resizing and
  reordering, in-place editing, row detail, detail pane, grouping,
  `(syncChange)`, `toCSV`/`toXLSX` (a dependency-free writer) and
  `provideNaifDatagridDefaults`.

- **`disabledReason`** on the cascade select, colour picker, datepicker,
  datetime picker and tree select: the trigger stays focusable and
  `aria-disabled`, says why in Naif's tooltip and does not open, as the
  combobox does (K-13). Plain `disabled` keeps the native attribute.
- **`NaifTransferItem.disabledReason`** and
  **`NaifMenubarEntry.disabledReason`**: an item that cannot move or run
  says why; a reason alone makes it unavailable. The menubar's `hint`
  stays, UIStruct's tooltip, and the reason when none is given.
- **Words:** `provideNaifText` takes `NaifTextOverrides`, down to one word
  of a group (`{ matrix: { states: { warning: 'uyarı' } } }`); the words
  left out stay English, siblings included.
- **Menu:** `selected` takes the bare attribute.

### Changed

- **Shell (K-66):** the drawer of a narrow shell leans on the bars, the
  rail and the window's edge; its mat is only on the side that faces the
  content.
- **Dropdown:** an item belongs to the menu it is drawn in. An inline
  menu follows the pointer with the focus only once the reader is in it,
  so the pointer passing over does not take the focus from a field.
- **Markdown:** `NAIF_MD_LIMITS` holds numbers, not its values as literal
  types, so a limit can be retuned without a type change.

### Fixed

- **Package:** the primary entry re-exports `@akcelik/naif/core` by star
  again. A list of its values there kept the bundler from shaking the
  barrel, so an app that imported one name from `@akcelik/naif` loaded the
  whole library on its first page (the showcase's grew from 533 kB to
  1.7 MB). `npm run check:package` now refuses anything but star and
  type-only re-exports in the primary entry.
- **Diff:** `title` no longer leaves a native tooltip over the whole box
  (K-13).
- **Datagrid, table:** a value reads in its own direction in a right-to-left
  page, as the tree's names do: "web-01 (old)" keeps its brackets where
  they are. A datagrid value is `dir="auto"` (a number with its unit stays
  `dir="ltr"`), its sub-line and a table cell's text are in `<bdi>`. The
  cell keeps its alignment. Decision K-58.

## 0.10.0 — 2026-12-05

The rest of UIStruct. Pickers and the rest of the form (a date, a time
range, a tree select, chips, a searchbox, inline edit and a check's
state), the content parts (avatar, kbd, markdown, QR code, log viewer,
steps and more), the table's neighbours (a simple table, pagination, a
filter bar, transfer, reorder, heatmap, diff), the app's furniture
(toolbar, menubar, splitter, window, chat, notification center), the
remaining controls and charts (knob, rating, colour picker, sparkline,
donut, gauge, flow, wiring), and the general chart's columns, stacks,
log axis and zoom inside the time series. Every UIStruct component now
has its place in Naif. Nothing is removed or renamed: everything 0.9
exports is still there.

### Added

- **Pickers and the rest of the form** from UIStruct, each a field control
  where it holds a value (decision K-51):
  - **Datepicker** (`@akcelik/naif/datepicker`): `naif-datepicker` — an ISO
    date (`yyyy-mm-dd`) on a read-only input, written in the app's
    language; the calendar is a layer under the plate, a non-modal dialog
    named by its month holding an ARIA grid (arrows, Home and End, Page Up
    and Down, Shift for a year). Month and day names from `Intl`, the
    week's first day from the locale or `weekStart`.
    `naif-datetime-picker` adds an hour and a minute select
    (`yyyy-mm-ddTHH:mm`, the user's clock, `minuteStep`).
  - **Time range** (`@akcelik/naif/time-range`): `naif-time-range`
    (`NaifTimeRangePicker`) — the window a chart hangs from: a button that
    says it, with its UTC in the tooltip, and a dialog of quick ranges and
    an absolute from and to. `NaifTimeRange`, `NaifTimeRangePreset`,
    `NAIF_TIME_RANGE_PRESETS`, `refresh()`.
  - **Tree select** (`@akcelik/naif/tree-select`): `naif-tree-select` — a
    combobox whose popup is Naif's tree; the value is a node's id, the
    trigger shows its path. `clearable`.
  - **Cascade select** (`@akcelik/naif/cascade-select`):
    `naif-cascade-select` — a leaf from nested groups, each group opening a
    menu beside it. `NaifCascadeOption`, `compareWith`.
  - **Chips** (`@akcelik/naif/chips`): `naif-chips` — words typed into
    tags on a field's plate; Enter or a comma adds one, Backspace takes
    the last one back. The value is `string[]`.
  - **Searchbox** (`@akcelik/naif/searchbox`): `naif-searchbox` — the
    field's search with an × that clears, a key hint, `(searched)` on Enter
    (UIStruct's `(search)`), and a button form that only opens something
    else (`trigger`, `(activated)`).
  - **Inline edit** (`@akcelik/naif/inline-edit`): `naif-inline-edit` —
    words edited where they stand: Enter or leaving saves, Esc puts back,
    the saved value is announced.
  - **Validation** (`@akcelik/naif/validation`): `NaifValidationState`
    (`idle`, `checking`, `ok`, `warning`, `error`, `accent`, `info` and a
    message) and `naif-cell-status`, a check's state in a cell: the
    loading line while it runs, a status mark and the reason after.
- **Field:** `required` puts a quiet `*` after the label and
  `aria-required` on the control (the combobox, password, number, input
  mask and one-time code say it too; ARIA has no such word for a range or
  a file); `validationState` draws a check's state
  where the hint is — the loading line along the plate's foot while it
  runs, then the verdict's mark and words; `error` makes the control
  invalid. Controls set `aria-invalid` for either error.
- **Words:** `NaifText` has `selectDate`, `openCalendar`, `previousMonth`,
  `nextMonth`, `hour`, `minute`, `timeRange`, `selectTimeRange`,
  `quickRanges`, `absoluteRange`, `from`, `to`, `apply`, `rangeOrder`,
  `noItems`, `clearSelection`, `search`, `clearSearch`, `empty`,
  `changedTo` and `valueCleared`.
- **Content** from UIStruct, each its own entry point (decision K-54):
  - **Avatar** (`@akcelik/naif/avatar`): `naif-avatar` — a picture, an
    icon or a name's initials in a square closed by the frame; the whole
    name in a Naif tooltip; `status` a 6 px presence dot in the corner;
    `tone` for an avatar that stands for a state.
  - **Kbd** (`@akcelik/naif/kbd`): `naif-kbd` — a key in running text, a
    framed cap in mono.
  - **Divider** (`@akcelik/naif/divider`): `naif-divider` — a line between
    two runs of content, `vertical` between inline things; a projected word
    ("or") stands in its middle. The line comes from where it stands.
  - **Section header** (`@akcelik/naif/section-header`):
    `naif-section-header` — the heading of a part of a page, on the ground
    with no frame: `heading`, `description`, `headingLevel` (UIStruct's
    `level`), `appearance` title or overline, `divider`, meta and actions.
  - **Markdown** (`@akcelik/naif/markdown`): `naif-markdown` — Markdown as a
    tree of elements, never HTML: every word a text node, raw HTML shown as
    written, no image loaded, a link followed only when it is plainly
    http(s) (a new tab) or an in-app path (`navigate`). Fences are
    `naif-code`; `streaming` keeps an unclosed fence code and stands a
    still caret at the end; `tokens` and `naifMarkdownToken` draw claimed
    runs. `naifParseMarkdown`, `naifClassifyHref`, `NAIF_MD_LIMITS`.
  - **QR code** (`@akcelik/naif/qr`): `naif-qr` — a QR code drawn by the
    library's own encoder (byte mode, versions 1–10, L · M · Q · H), dark on
    a light quiet zone in either theme. `naifQrMatrix`.
  - **Media frame** (`@akcelik/naif/media-frame`): `naif-media-frame` — a
    live picture in a frame of fixed ratio, and in its place why there is
    none: loading (the 2 px loading line), empty, off (dark in either
    theme), error; `interactive` makes the frame one button.
  - **Live indicator** (`@akcelik/naif/live-indicator`):
    `naif-live-indicator` — what a live view is doing: live, connecting,
    reconnecting, paused, stale, as a status mark and words; stale is the
    unknown's dashed ring with the time it was read. It does not pulse.
  - **Hero** (`@akcelik/naif/hero`): `naif-hero` — a page's verdict on a
    framed sheet: an icon in its tile in the state's colour, a heading,
    a sentence, meta and actions; critical on the danger's quiet plate.
  - **Watermark** (`@akcelik/naif/watermark`): `naif-watermark` — a word
    repeated across what it covers, on a slant, as an inline SVG pattern in
    the page's ink; the pointer passes through.
  - **State ribbon** (`@akcelik/naif/state-ribbon`): `naif-state-ribbon` —
    a condition the whole frame is in, one strip under the bar: a status
    mark and its word, the detail, actions; `pulse` runs the loading line
    along its foot; a change is said once, politely.
  - **Steps** (`@akcelik/naif/steps`): `naif-steps` — a process the user
    watches: pills, dots, cards or a rail, each state said by a shape and a
    word (done, failed, blocked, skipped, active, pending, planned); the
    vertical list and the cards wear the wizard's step face.
  - **Log viewer** (`@akcelik/naif/log-viewer`): `naif-log-viewer` — a log's
    tail: windowed lines, two-way `follow` and `wrapMode`, ANSI colours
    read into spans, a line's level from its own word; `role="log"`.
- **Button:** `block` takes the holder's whole width.
- **Shell:** a `naif-state-ribbon` in `naif-shell` is the row under the bar,
  across every column, its words on the content's column.
- **Wizard:** its step face is shared with `naif-steps`; the wizard's API
  and look are unchanged.
- **Words:** `NaifText` has `presence`, `presenceState`, `stepState`,
  `live`, `systemState`, `qrCode`, `newTab` and `log`.
- **Data** from UIStruct, the table's neighbours (decision K-53):
  - **Table** (`@akcelik/naif/table`): `naif-table` — a simple table: a few
    columns, the rows as they come, no sorting, selection or paging. It
    reads as the datagrid does (the same cells, head and row lines, which
    follow the density); numbers through `Intl`, a column of numbers to the
    end, the first cell the row's header, an empty value a quiet dash.
    `[naifTableCell]` draws a column's own cell. `loading` and no rows say
    so with `naif-state`; `striped` is kept and draws nothing.
  - **Pagination** (`@akcelik/naif/pagination`): `naif-pagination` — pages
    as 28 px ghost buttons, the current one on the accent's plate
    (`aria-current="page"`), far pages behind an ellipsis; previous and next
    stay at the ends, unavailable, saying why. `page` is two-way.
  - **Filter bar** (`@akcelik/naif/filter-bar`): `naif-filter-bar` — a
    search field, the filters in force as removable tags, "Clear filters",
    the page's own controls and a polite count. A removed tag hands the
    focus to the next one, else to the search.
  - **Transfer** (`@akcelik/naif/transfer`): `naif-transfer` — two lists on
    sheets, each with a search, and the moves between them; `assigned` is
    two-way. A move without a pick stays, unavailable, saying why. Stacks
    in a narrow container.
  - **Reorder** (`@akcelik/naif/reorder`): `[naifReorder]`,
    `[naifReorderItem]`, `[naifReorderHandle]` and `[naifReorderGroup]` —
    the hand or Alt and the arrows move an item; the consumer owns the
    array (`reordered`: `{ from, to }`; a group's `moved` between lists).
    The item in the hand takes the selection's tone, where it lands a 2 px
    accent mark; a finished move is said politely.
  - **Status matrix** (`@akcelik/naif/status-matrix`):
    `naif-status-matrix` — checks against subjects, each cell a judgement
    with its own shape and its status colour; not judged on a plate, off
    the subject an empty dashed box. Roll-ups, a legend, a caption, a
    sentence per cell (shown when the columns no longer fit), and with
    `navigable` a grid with one tab stop and a two-way `selected`.
  - **Heatmap** (`@akcelik/naif/heatmap`): `naif-heatmap` — values by row
    and column on four steps of a neutral, a state's colour only past a
    threshold, a dashed box for no data; a Naif tooltip on each cell, a
    summary as its name, the arrows walk it and say each cell.
  - **Change** (`@akcelik/naif/change`): `naif-change` — "v10.27 → v10.28",
    heard as "from v10.27 to v10.28"; "set to" and "removed" for one side.
    Each value takes its own direction, so "16 GB" reads left to right in a
    right-to-left page too.
  - **Diff** (`@akcelik/naif/diff`): `naif-diff` — two texts line against
    line, unified or `split`, in the code box: added lines on the accent's
    faint plate, removed ones on the danger's faint tone, signs and numbers
    drawn, unchanged runs folded. `naifComputeDiff` gives the rows.
  - **Timeline** (`@akcelik/naif/timeline`): `ol[naif-timeline]` with
    `li[naif-timeline-item]` — a few steps of one thing on a rail, each
    `title` and `state`; the current one is `aria-current="step"`.
  - **Format** (`@akcelik/naif/format`): `naifRate` (bits per second),
    `naifSi` (k, M, G…) and `naifSaid` (parts as words); the pipes
    `naifCapacity`, `naifRate`, `naifDuration` and `naifSi` write words for
    a tooltip or a sentence.
- **Tag:** `removeLabel` names the remove button whole ("Remove filter
  state: running").
- **Words:** `NaifText` has the batch's words: `table`, `pagination`,
  `previousPage`, `nextPage`, `page`, `firstPage`, `lastPage`, `search`,
  `results`, `clearFilters`, `removeFilter`, `available`, `assigned`,
  `assignSelected`, `unassignSelected`, `selectFirst`, `noItems`,
  `reorderHint`, `moved`, `movedTo`, `change`, `changeSet`,
  `changeRemoved`, `diff`, `before`, `after`, `unchanged`, `copyAfter`,
  `lineAdded`, `lineRemoved`, `timeline`, `matrix`, `heatmap`, `noData`,
  `heatmapSummary` and `atOrAbove`.
- **Layout and app furniture, from UIStruct** (decision K-55):
  - **Toolbar** (`@akcelik/naif/toolbar`): `naif-toolbar` — a row of the
    page's actions, one tab stop with roving arrows; a field keeps its
    arrows, a control that opened something keeps them too. A selection
    count with its × (`selectionCount`, `cleared`), `naif-toolbar-spacer`,
    `[naifToolbarCaption]`, `divided`, `orientation`.
  - **Menubar** (`@akcelik/naif/menubar`): `naif-menubar` — File · View ·
    Help over Naif's own menus, built from `NaifMenubarItem` data; ← → along
    the bar and between open menus, ↓ ↑ open on the first or last entry.
    `picked` says which entry ran.
  - **Splitter** (`@akcelik/naif/splitter`): `naif-splitter` — two panes and
    a window splitter between them; `split` in percent or px, bounds,
    `collapsible`, `vertical`. `[naifResizeHandle]` and
    `NAIF_RESIZE_HANDLE_STYLES` give the same handle to a layout the
    splitter does not own.
  - **Stack** (`@akcelik/naif/stack`): `naif-stack` with
    `div[naif-stack-item]` — a short, framed description list.
  - **Section menu** (`@akcelik/naif/section-menu`): `naif-section-menu` —
    categories and their lines, folding or standing as labels; a line is a
    router link, a link or a button, with a value, a count, a dot or a
    quiet icon at its end, and a reason when it cannot be opened.
    `itemSelect` (UIStruct's `select`).
  - **Product switcher** (`@akcelik/naif/product-switcher`):
    `naif-product-switcher` — a chip saying where you are, opening the
    products with a line of health each; one product is a plain chip.
    `opened`, `itemSelect`.
  - **Notification center** (`@akcelik/naif/notification-center`):
    `naif-notification-center` — the bell and a panel of the ended tasks
    of `NaifTasks`, unread until seen; mark all read, clear all,
    `activated`. Alarms are not notifications. `inline` draws the panel
    open in the page, for documentation.
  - **Speed dial** (`@akcelik/naif/speed-dial`): `naif-speed-dial` — a
    primary icon button opening a few actions in a layer on its
    `direction` side; `inline` draws them open in the page.
  - **Window** (`@akcelik/naif/window`): `naif-window` — a non-modal window
    beside the page that moves, resizes, minimizes and maximizes;
    `naif-window-dock` holds the minimized ones; `NaifWindows` knows their
    order.
  - **Chat** (`@akcelik/naif/chat`): `naif-chat-thread`, `naif-chat-message`
    and `naif-chat-composer` — a polite log of messages, the assistant's
    composing told with the loading line, and a box that grows, sends on
    Enter and turns to Stop while a reply streams.
- **Menu:** `a[naif-menu-item]` — an item that goes somewhere is a link;
  `selected` makes an item one of a set (`menuitemradio`, a check on the
  chosen one); `[naifMenuItemDescription]` puts a second line under its
  words.
- **Tasks:** `NaifTasks.unread`, `markRead`, `markAllRead` and `isRead` keep
  which ended tasks were seen.
- **Words:** `NaifText` has the toolbar's, menubar's, splitter's, product
  switcher's, notification center's, speed dial's, window's and chat's
  words (`toolbarLabel` … `chatStop`).
- **The rest of the controls and charts** from UIStruct (decision K-56):
  - **Knob** (`@akcelik/naif/knob`): `naif-knob` — a number on a 270°
    dial, drawn over a native range input that the field's label names;
    drag, the wheel, the arrows, Page Up and Down, Home and End. `min`,
    `max`, `step`, `size`, `label`.
  - **Rating** (`@akcelik/naif/rating`): `naif-rating` — a score out of a
    few stars, a radio group with one tab stop; the chosen star again
    clears it. `max`, `size`, `readonly`, `ariaLabel`, `starAriaLabel`.
  - **Color picker** (`@akcelik/naif/color-picker`): `naif-color-picker`
    — a colour the user gives a thing: swatches in a layer and a hex
    field; the value is `#rrggbb`. `swatches` (`NAIF_COLOR_SWATCHES`),
    `placeholder`, `inline`.
  - **Sparkline** (`@akcelik/naif/chart`): `naif-sparkline` — a 240 × 40
    trend line in ink, coloured only by `status`; a threshold, events,
    gaps at `null`, stale data grey and dashed; read as the latest, the
    lowest and the highest value in the unit's words.
  - **Donut** (`@akcelik/naif/chart`): `naif-donut` — weighted slices in a
    state's colour or one of four inks (`NaifChartInk`), square ends, a
    key with each share, and the slice under the pointer read in the
    centre.
  - **Legend** (`@akcelik/naif/chart`): `naif-legend` — the key of a
    drawing that cannot name its parts on itself; `interactive` rows are
    toggle buttons, `appearance="picker"` checks the picked ones, a row
    that cannot be switched says why in a tooltip.
  - **Gauge** (`@akcelik/naif/meter`): `naif-gauge` — the meter on a 270°
    arc: a notch at each threshold, amber past `watch`, red past
    `critical`, grey when stale, "—" when never read.
  - **Flow** (`@akcelik/naif/flow`): `naif-flow` — a chain of ends with a
    connector that `live` runs the loading line's stroke along, or a
    fan-out (`layout="fan-out" | "tree"`) of boxes in columns with square
    edges measured from the boxes, words on the edges, `navigable` with
    one tab stop, and `selected` isolating a node's paths.
    `ng-template[naifFlowNode]` draws a box's own content.
  - **Wiring** (`@akcelik/naif/wiring`): `naif-wiring` — port-level
    cabling between devices in columns, each cable a curve between two
    ports in its state's colour with its word on it; picking one lifts it
    and its two ports; a port's or a device's `detail` opens a card in a
    layer on hover and focus.
- **Words:** `NaifText` has `rating`, `ratingStar`, `pickColor`, `colors`,
  `hexColor`, `gauge`, `noConnection`, `flow`, `flowAlone`, `noWiring`,
  `notWired`, `wiring` and `linkState`; `NaifChartText` has `sparkline`,
  `donut`, `share` and `slice`.
- **The general chart** from UIStruct, inside the time series (decision
  K-57): `naif-time-series` takes `type` (`line` or `bar`: a column for
  each bucket, the part past the guardrail cut off in the status colour),
  `stacked` (running totals of the means over quiet bands, the total
  judged against the guardrail, the tooltip reading each layer and the
  total), `scale="log"` (counts, durations and rates on decades, a unit
  on every line; percent and bytes stay linear from 0), and `brush`,
  `zoom`, `[(zoomed)]` and `(brushChange)` — a drag or Shift + ← → selects
  a stretch of time, Enter or the release zooms in, sampled finer; Esc, a
  double click or Reset zoom zooms out. `NaifChartEvent` has a `level`:
  `critical` (as before), `watch`, or `note` for what is no state (a patch
  window), dashed and grey. UIStruct's `activeIndex` and `hoverIndex` are
  `[(scrub)]`. New: `NaifChartType`; `NaifChartText` has `total`,
  `meanOf`, `step`, `between`, `stackedNote`, `logNote`, `brushKeys`,
  `selected`, `zoomedTo`, `zoomedOut` and `resetZoom`.

### Changed

- **Datagrid:** its table's cell rules are written once, in `core`
  (`ɵNAIF_TABLE_STYLES`), and shared with `naif-table`; nothing changes on
  screen.
- **Shell:** the navigator's edge is the splitter's resize handle
  (`NaifResizeHandle`): it looks and works as before, and Shift with an
  arrow now moves it four steps. Decision K-55.

### Fixed

- **Meter:** a value never read is a picture named with it ("CPU, Not
  read"), not a meter without a value, which ARIA does not allow; read
  again, it is a meter. The gauge does the same.
- **Field:** the development warning for a control outside a field waits
  for its inputs, and a control that names itself (a knob's `label`, a
  rating's `ariaLabel`) stands alone without it.

## 0.9.0 — 2026-12-04

The layers UIStruct has and Naif lacked: a drawer at an edge of the
window, a popover and a signpost a button opens, a command palette on
Ctrl K, a tour that walks through a page, and the application's keyboard
shortcuts with their help. Each is a sheet with its mat, and none of them
slides or fades. Right to left is fixed in eleven places where a band, a
toast or a dialog's head kept its wider side on the left. Nothing is
removed or renamed: everything 0.8 exports is still there.

### Added

- **Layers from UIStruct** (decision K-52), each its own entry point, each a
  sheet with its mat (no slide, no fade):
  - **Drawer** (`@akcelik/naif/drawer`): `naif-drawer` — a modal sheet at
    an edge of the window (`side` start · end · top · bottom, `size` sm ·
    md · lg: 280 · 440 · 640 px) with a title, its × and a footer band
    (`[naifDrawerFooter]`); `dismissable` false keeps it until the page
    closes it.
  - **Popover** (`@akcelik/naif/popover`): `naif-popover` and
    `[naifPopoverTrigger]` — a small non-modal sheet a button opens: six
    placements, `maxWidth`, `trap` for one that holds a form; Esc, a press
    outside or the trigger close it.
  - **Signpost** (`@akcelik/naif/signpost`): `naif-signpost` and
    `[naifSignpostTrigger]` — a title and a paragraph of help behind a
    button, a popover the tooltip's width.
  - **Command palette** (`@akcelik/naif/command-palette`):
    `naif-command-palette` — Ctrl K / ⌘K, a combobox over ranked commands
    in named sections, with icons, second lines, keys and a status or tag;
    `filter` false and `loading` for a palette the server answers;
    `naifCommandMatch` is its ranking.
  - **Tour** (`@akcelik/naif/tour`): `naif-tour` — cards next to the
    things they speak of, each lifted out of the dimmed page in its mat;
    the arrows, Home and End step, Esc and Skip end it (`dismissed`), the
    last Done finishes it (`finished`).
  - **Hotkeys** (`@akcelik/naif/hotkeys`): `NaifHotkeys` registers the
    application's keys (`mod` is Ctrl or ⌘; a plain key waits while typing);
    `naif-hotkeys-help` lists them by group in a small dialog, on `?`.
- **Words:** `NaifText` has `panel`, `details`, `commandSearch`,
  `noMatchesFor`, `searching`, `skip`, `done`, `keyboardShortcuts`,
  `noShortcuts`, `showShortcuts` and `generalShortcuts`.

### Fixed

- **Right to left:** the dialog's head, the select, the toast and the band
  heads and footers of the sheet, the datagrid, the tree panel, the
  navigator, the taskbar and the chart kept their wider side on the left;
  it is now at the start, as the × or the tools are at the end. The style
  gate catches a four-value `margin`, `padding` or `inset` whose sides
  differ.

## 0.8.0 — 2026-12-04

The first of the parts UIStruct has and Naif lacked: a code block, a context
menu, the accordion and the sign-in page, and six form fields — password,
number, input mask, one-time code, file and range — each sitting in
`naif-field` as an input does. UIStruct's icon names now draw Naif's icons.
Nothing is removed or renamed: everything 0.7 exports is still there.

### Added

- **Code** (`@akcelik/naif/code`): `naif-code` — text to be read as it is
  written: a configuration, a command, a key, a request's body, a log. Mono
  on the ground's tone, closed by the frame; a name (`label`) or a
  `language` puts a band head over it. A copy button copies the text as
  given. `wrap` breaks long lines anywhere; `lineNumbers` draws numbers
  that are not selected, copied or read out; `maxLines` scrolls past that
  many lines. The code reads left to right in every language. No colours
  of a language: colour is state. Decision K-45.
- **Words:** `NaifText` has `code` and `copyCode`, for the code block.
- **Context menu** (`@akcelik/naif/menu`): `[naifContextMenu]` opens a
  `naif-menu` from the right button, where the pointer pressed, and from
  Shift+F10 or the Menu key, beside the focused element. It is a shortcut
  to a menu that a visible trigger opens too. The browser keeps its own
  menu on selected text, in a field and with Shift held. Decision K-46.
- **Menu:** `NaifMenu.openAt(opener, point)` opens a menu at a point; an
  open menu keeps the right button inside it from opening anything over
  it. `NaifLayerOptions.at` places a layer at a point, turning on each axis
  at the edge of the screen.
- **Datagrid:** the right button on a row opens the row's ⋯ menu at the
  pointer; Shift+F10 or the Menu key on a row that takes the focus opens it
  beside the ⋯.
- **Accordion** (`@akcelik/naif/accordion`): `naif-accordion-panel` — a
  heading that folds its content away; `naif-accordion` stacks panels, one
  row each, the line coming from where the stack stands (as for the list).
  A heading (`headingLevel`, 3 by default) holds the button; `expanded` is
  two-way; `[naifAccordionMeta]` puts a status or a button beside the
  heading, outside the button, describing it. Closed content stays in the
  page (`hidden="until-found"`): find in page opens it. The arrow is the
  tree's twist. Panels open on their own; there is no "one at a time".
  Decision K-47.
- **Sign in** (`@akcelik/naif/sign-in`): `naif-sign-in` — the sign-in
  page. The product's side on the ground (the brand, a picture, a sentence
  or two about the product) and the form on a column of sheet at the end,
  as wide as a small dialog. An environment band (`[naifSignInBand]`) runs
  across the top, named for a screen reader; `tone="critical"` lays it on
  the danger plate. Under 720 px it is one column and the picture goes.
  Decision K-48.
- **Words:** `NaifText` has `environment`, the sign-in band's name.
- **Form fields** from UIStruct, each sitting in `naif-field` as an input
  does and taking its label, hint, error and size from it (decision K-50):
  - **Password** (`@akcelik/naif/password`): `naif-password` — an eye that
    shows what was typed while pressed (`aria-pressed`, one name), a Caps
    Lock note read from a key, and with `meter` a new password's strength:
    a word and a 2 px line along the plate's foot. `naifPasswordScore`.
  - **Number** (`@akcelik/naif/number`): `naif-number` — a spinbutton with
    `min`, `max` and `step`; arrows, Page Up and Down, Home and End; − and +
    after the unit, out of the tab order. Typing is free; leaving the field
    holds the value to its bounds.
  - **Input mask** (`@akcelik/naif/input-mask`): `naif-input-mask` — a value
    that keeps a shape (`9` digit, `A` letter, `H` hex, `*` either), left to
    right in every language. `naifMask`, `NAIF_MASKS` (phone, national ID,
    card, MAC, WWPN).
  - **One-time code** (`@akcelik/naif/input-otp`): `naif-input-otp` — one
    cell a character, a group named by the field; a pasted or filled-in
    code spreads over the cells; `groupSize`, `masked`, `autofocus`.
  - **File** (`@akcelik/naif/file`): `naif-file` — files dragged onto a
    plate or chosen through the native picker, listed with their size and
    a button that takes each away; dropped files are held to `accept`.
    `naifFileAccepted`.
  - **Range** (`@akcelik/naif/range`): `naif-range` — a slider on the native
    range input: a 2 px track, the accent up to the value, a square knob;
    `valueFormat` writes the value shown and read.
- **Field:** a control can draw its own plates (`NaifFieldControl.ownsPlate`,
  internal); the field then draws none. While its control is off, the
  plate says `aria-disabled="true"`, so its unit is read as an inactive
  control's text (the combobox and the new fields tell it).
- **Icons:** `droplet` and `hexagon`; `NAIF_ICON_ALIASES` maps UIStruct's
  icon names to Naif's, and `naif-icon` draws either.
- **Words:** `NaifText` has `showPassword`, `capsLock`, `strength`,
  `increment`, `decrement`, `character`, `dropFiles` and `browse`.

### Changed

- **Tree:** the right button opens a row's menu where the pointer pressed,
  not at the row's start.

## 0.7.0 — 2026-12-04

Three things a console needs, ahead of 1.0: a task done in steps (the
wizard), a short list of things, and work under way (the progress bar).
Nothing is removed or renamed: everything 0.6 exports is still there.

This is the first version published by the repository's release workflow,
as npm's trusted publisher: it carries its provenance.

### Added

- **Wizard** (`@akcelik/naif/wizard`): `naif-wizard`, `naif-wizard-step`
  and `[naifWizardSummary]` — a task done in steps, most often as the body
  of a wide dialog (`size="l"`). The steps are listed at the start, the
  open one marked and the passed ones checked; a step already reached opens
  again with a press. Next is unavailable, with its reason, until a step
  can go on; on the last step it is the action, named by `finishLabel`.
  `submitting` holds Back and the list while the page sends. Every step's
  content is made once and kept, so going back finds what was typed. Focus
  goes to the new step's heading on each move. Decision K-38.
- **Words:** `NaifText` has `steps`, `stepOf`, `stepDone`, `incomplete`,
  `back`, `next` and `submitting`, for the wizard.
- **List** (`@akcelik/naif/list`): `ul[naif-list]` / `ol[naif-list]` and
  `li[naif-list-item]`, with `[naifListLead]`, `[naifListDetail]`,
  `[naifListMeta]`, `[naifListAction]` and `a|button[naifListLink]` — a short
  list of things with a state: alarms, findings, the members of a group, the
  objects an action will touch. The rows share one grid, so every title
  starts on one line whatever the row holds. The list takes its lines from
  where it stands: edge to edge on `line-row` straight in a sheet,
  `line-divider` in a card, `line-row` in a dialog, `line-rule` on the page.
  Straight in a sheet, a row whose title is a `naifListLink` is a target as
  a tree's row is; `current` marks the one shown. A row is the datagrid's
  height in either density; under 400 px its meta and action go under the
  title. Decision K-42.
- **Progress** (`naif-progress`, in `@akcelik/naif/meter`): work under way —
  an upload, a copy, a restore — and how much of it is done. The meter's
  2px line in the accent, the name above it, the share (and `valueText`,
  "1.2 GB of 4.0 GB") on the right, a quiet `note` under it. A share not
  known drifts as the loading line does. `inline` is a 56px line and the
  share after it, for a row; the lines of a column stand in one place. It
  is a `progressbar`, and says nothing as it moves. When the work ends, it
  goes and a word says how it ended. Decision K-43.
- **Checked on every push** (in the repository, not the package): every
  showcase page in Chrome and Firefox, with axe and for hydration; and every
  figure, in light, dark and compact, compared pixel for pixel with the
  commit before. A visual difference passes only when a commit says it is
  meant. Decision K-39.
- **Documentation:** the package README says which browsers Naif draws for
  (Chrome and Edge 120, Firefox 121, Safari 16.4), how to give it your own
  accent, what a strict Content Security Policy needs (checked in Chrome and
  Firefox, drawn in the browser and on the server), and how numbers and
  times follow `LOCALE_ID` and the user's time zone. Decision K-40.

### Changed

- **Dialog footer:** carries its own styles, so it is the same band outside
  a dialog. Narrower than 400 px its note takes a line of its own, and
  buttons that do not fit go to the next line, still at the end. An empty
  note is no longer drawn.

## 0.6.0 — 2026-12-03

The public API is written down, ahead of 1.0: what is public, and which
change needs which version, is in the README ("Versioning"). Helpers the
documentation never named are no longer exported, so 1.0 does not freeze
them.

The versions before this one are withdrawn from npm; 0.6.0 carries
everything they had. Their entries below stay, to say what changed when.

### Breaking changes

- **`aria-label` on breadcrumb, tabs and stat strip:** the accessible name
  is bound as `aria-label="…"` / `[aria-label]="…"`, as on every other
  element; `ariaLabel="…"` no longer binds. The breadcrumb and the tabs no
  longer leave the attribute on their host: the `nav` and the `tablist`
  carry the name.
- **No longer exported** — the charts', the grid's and the tree's own
  steps, never documented:
  - chart: `naifChartTime`, `naifChartSamples`, `naifChartInterval`,
    `naifChartDrawn`, `naifChartJoin`, `naifChartRuns`, `naifChartSplit`,
    `naifChartPieces`, `NaifChartPiece`, `naifChartLinear`,
    `naifChartCapacity` (use `naifChartAxis(max, 'bytes')`),
    `naifChartTimeTicks`, `naifChartPath`, `naifChartLength`,
    `naifChartLabelLayout`, `naifChartNearest`;
  - datagrid: `naifDatagridValueOf`, `naifDatagridIsEmpty`,
    `naifDatagridCompare`, `naifDatagridKeepOrder`, `naifDatagridSegments`,
    `NaifDatagridSegment`, `naifDatagridStateText`;
  - tree: `naifTreeSeverity` (the `NaifTreeSeverity` type stays),
    `naifTreeQuery`, `naifTreeStateText`, `NAIF_TREE_WAITING` (a waiting
    row is `kind: 'loading'`), `NAIF_TREE_ROW_MENU`;
  - ledger: `naifLedgerText`, `naifLedgerDate`, `naifLedgerDayKey`;
  - overlay: `naifPosition` (use `NaifLayer`, or `naifPlace` to compute);
  - shell: `naifShellTier` (the `NaifShellTier` type and the shell's `tier`
    stay);
  - page header: `naifBreakable`.
- **`@internal` members:** members public only so that one component can
  reach another — the shell's region registry, the toast stack's outlet,
  the menu's `hovered()`, the tabs' panel registry, a field control's
  `kind` and `element`, a slot directive's `template` … — say `@internal`
  in their documentation and may change in any version.

### Added

- **Server rendering, checked:** every component renders on the server and
  hydrates with nothing skipped. The showcase is now prerendered and
  hydrated, and every chapter is checked in both themes for a mismatch.
- **Icons:** `NaifIconKey`, the type of every input that takes an icon:
  the built-in names autocomplete, and any registered name is accepted.
  An input that took a `string` takes the same strings.
- **Checked in Firefox too:** every showcase page, in both themes, right to
  left and at 320 px, with axe and for hydration, in Chrome and Firefox.
- **The API record** (in the repository, not the package):
  `api/naif.api.md`, written from the published declarations;
  `npm run check:package` fails while the package differs from it and says
  whether the difference is only an addition or a removal.

### Fixed

- **Stat strip:** in Firefox an "as of" time no longer runs past a narrow
  window; it goes to its own line, as it did in Chrome.

## 0.5.0 — 2026-12-03

Round glyph choices, and two icons for density.

### Added

- **Segmented:** `round`, with `iconOnly`: each glyph a 30 px circle,
  4 px apart, the shape of the radio it is. At rest only the glyph shows;
  the plate fades in under the pointer and out as it leaves, like a ghost
  button's; the chosen circle keeps the accent's tint.
- **Icons:** `density-comfortable` and `density-compact`, a frame of two
  tall rows and of four short ones, for a density choice.

## 0.4.0 — 2026-12-03

Glyphs for the segmented control, and a quieter hover on the buttons.

### Added

- **Segmented:** an option may carry an `icon`, drawn at 14 px before its
  word in the word's ink. `iconOnly` shows the glyphs alone for a narrow
  place: each plate squares to 30 × 30, the word stays the radio's name
  and the Naif tooltip says it to the eye. A segment without an icon keeps
  its word.

### Changed

- **Buttons:** the hover tone fades in over the whole plate and fades out
  as the pointer leaves, in the same `--nf-motion-hover` time, where it
  used to spread across the plate from its start. Pressing is still at
  once; under reduced motion the tone comes and goes at once.
- **README:** opens with Naif's mark, the letter elif as the naskh pen
  writes it.

## 0.3.0 — 2026-12-03

The package is split along its families, so an app loads what a route
draws: a datagrid or a chart used only on a lazy route comes with that
route. In a fresh app with the shell, the navigator's tree and the
taskbar at its root, and a datagrid, a chart, a form and a dialog on its
first lazy route, the first load went from 663 kB to 454 kB (156 kB to
114 kB compressed), under Angular's default 500 kB budget.

### Added

- **Entry points:** `@akcelik/naif/<family>` for every family —
  `advisory`, `breadcrumb`, `button`, `card`, `chart`, `checkbox`,
  `combobox`, `core`, `datagrid`, `dialog`, `field`, `glyph`, `icon`,
  `ledger`, `loading`, `menu`, `meter`, `overlay`, `page-header`,
  `property-sheet`, `radio`, `segmented`, `sheet`, `shell`, `stat-strip`,
  `state`, `state-compare`, `status`, `switch`, `tabs`, `tag`, `text`,
  `theme`, `toast`, `tooltip`, `tree`. `@akcelik/naif` still exports
  every name it exported, so no import has to change.
- **Ledger:** `words`, words for one ledger over the provided ones.

### Changed

- **Taskbar:** the task panel's ledger is drawn when the panel first opens,
  and fetched while the browser is idle before that. An app whose shell has
  a taskbar no longer loads a datagrid and `@angular/forms` up front. The
  first time the panel opens on a request for focus ("+N more"), the
  focus goes to the list's region if the ledger has not arrived yet.
- **Internal:** the development warnings, the link helper and the shell's
  region token are shared from `@akcelik/naif/core` under `ɵ` names. They
  are not part of the API.

## 0.2.0 — 2026-12-03

A review of the library against the bugs another component library's users
reported. Natural markup that looked right and did nothing now works or says
why; data that failed, came late or is old says so; every word can be in the
app's language; and the whole library reads right to left.

### Breaking changes

- **Peer dependencies:** `rxjs` (`^7.4.0`, as Angular's own) is now declared;
  `@angular/platform-browser` is no longer a peer — nothing imports it.
- **Datagrid `auto` mode** hands sorting, filtering and paging to the server
  past 500 rows only when the page listens to `(query)`; with no listener the
  client keeps them and a development warning says so. `query` is now an
  `OutputRef` (no `.emit()`); `(query)="…"` in a template is unchanged.
- **Field controls:** a control's `id` is a signal, `id()`. A bound
  `[attr.aria-describedby]` is no longer kept on a control — bind
  `[aria-describedby]` (or write the attribute) instead.
- **Radio group and segmented keep the type of their values:** `[value]="2"`
  gives a form `2`, not `"2"`; values match with `===`. A form holding `2`
  beside radios written `value="2"` no longer matches them (a development
  warning names the fix). `NaifRadioGroup<T>`, `NaifRadio<T>`,
  `NaifSegmented<T>` and `NaifSegmentedOption<T>` take the value's type.
- **A combobox option given only `disabledReason`** is unavailable, as one
  given `disabled` is.
- **Label inputs default to `''`** and fall back to the words providers:
  `label` / `copiedLabel` (copy, read-only), `editLabel` / `saveLabel` /
  `cancelLabel` / `editingNote` (property sheet), `ariaLabel` (stat strip,
  tabs, breadcrumb), `foldLabel`, `placeholder` / `filterLabel` /
  `noMatchText` (combobox), `label` (loading line, rail, navigator, taskbar),
  `closeLabel` (toast, dialog), `searchLabel` / `filterLabel` /
  `actionsLabel` (datagrid), `skipLabel` (shell), `menuLabel` (shell bar),
  `filterLabel` / `filterPlaceholder` (navigator). What is drawn is the same
  English; code that read these inputs now reads `''`.
- **`NaifChartUnit`** gains `rate`, `count` and `duration`: a `switch` over it
  in your code may need the new cases.
- **Icons:** `registerNaifIcon()` over a built-in name is ignored (with a
  development warning); a registered drawing keeps only shape elements and
  their geometry.
- **Behaviour you may notice:** `naif-dialog`'s `closed` is emitted at once
  by `close()`; charts call data stale by themselves past three collection
  intervals with no reading (give `staleFrom` to decide it yourself); "as of"
  times carry their day when not today; a column the rows are ordered by says
  `aria-sort` even when the user cannot sort it.

### Added

- **A read that failed:** `NaifProblem` (`kind: 'error' | 'partial'`, with
  `sentence`, `source`, `errorKind`, `requestId`, `since`, `asOf`) and
  `(retry)` on the datagrid, the tree, the time series, small multiples and
  the bar ranking. With nothing on screen the error stands in place; a failed
  refresh keeps the data, drawn stale under "as of" and Retry now; a partial
  answer warns above the live data.
- **Staleness that spreads:** `NAIF_STALE` — a stale card's context and a
  datagrid whose refresh failed make their meters and statuses stale; provide
  it (a `Signal<boolean>`) on a container of your own to do the same.
- **Small multiples:** a per-series `staleFrom`; one host can go grey alone.
- **Chart units:** `rate` (bytes a second, 1024-based: network, throughput),
  `count` (IOPS) and `duration` (ms, s from a thousand: latency);
  `naifChartAxis`, `naifChartUnitText`, `naifChartStaleFrom`,
  `naifChartNewest`.
- **Dialog:** `<ng-template naifDialogBody>`, a body built only while open
  and afresh each time; a `naif-dialog-footer` written inside the body (in a
  form, so its submit button submits) holds the body's foot.
- **Tree:** `NaifTreeNode.lazy` with `(loadChildren)` and a quiet
  "Loading…" in place; an objects' menu (`naifTreeRowAction` with a
  `naif-menu[naifTreeRowMenu]`) opened by Shift+F10, the Menu key, the right
  button or a quiet ⋯; type-ahead and PageUp / PageDown; a closed node's own
  state keeps its dot and the worse state below stands beside it.
- **Words:** `provideNaifText()` / `NAIF_TEXT` for the small components (tag,
  copy, meter, status, stat, property sheet, combobox, loading line, toast,
  dialog, confirmation, breadcrumb, tabs, advisory, kinds); new words in the
  datagrid, shell, tree and chart providers.
- **Time:** `naifMoment()` — HH:mm in the user's zone, with the day when not
  today and the year when not this year.
- **Links:** tabs and breadcrumb take a URL with its query and fragment, a
  `UrlTree`, `queryParams` and `fragment` (`NaifRouterLink`).
- **Controls:** `description` on checkbox, switch and radio, and the page's
  own `aria-describedby` reaches the native input; `disabledReason` on the
  combobox and on segmented (whole, and per option); `size="s | m | l"` on
  `naif-field`, the buttons' three heights.
- **Before the first paint:** `NAIF_BOOT_SCRIPT` with `NAIF_THEME_KEY` and
  `NAIF_DENSITY_KEY` — the stored theme and density applied before Angular
  runs (the README gives the script and its CSP hash).
- **Right to left:** `dir="rtl"` mirrors every component; a number with its
  unit and a time axis read left to right in every language.
- **Development diagnostics** for combinations a component cannot honour,
  once each, under the component's name (`[naif-datagrid] …`); none of it
  ships in a production build.

### Fixed

- **Datagrid:** rows with no id or a repeated one never merge; a server page
  past the end becomes the last one; a new rows array is a new reading; an
  invalid date is an empty value; the focused row deleted hands the focus to
  the row in its place; the new order, the match and the page are said once
  settled; a wrapping column wraps inside its sheet; a filter that hides every
  row says so during a refresh; a nameless row is named by its place; a
  `maxHeight` holds the header however few the rows.
- **Charts:** a stale last value is never live nor a breach; series join at
  their own pace; repeated names stay reachable; values that are not numbers
  go last; byte axes never count fractions of a byte and go up a unit past
  1024; count axes are whole; the newest samples stay when the browser's
  clock is behind.
- **Tree:** unknown rolls up (a dashed ring, "unknown inside"); a deleted
  active row hands over to its ancestor; clearing the filter keeps the found
  node in view; dom ids of nodes that are gone are forgotten.
- **Meter, status, stat, card:** a value never read is "—" and "Not read",
  not 0; stale without a time still says so; NaN and null never write
  "NaN%" or an orphan unit; a percentage has one place at most.
- **Keyboard and assistive technology:** a menu item written `disabled` stays
  reachable; under a modal dialog the tooltip can be hovered, a toast press is
  no scrim press, and a layer written outside warns; Esc is left to a search
  and an IME; the dialog opens on its first drawn field; an icon-only button
  keeps its words as its name; a field keeps a bound id and says its error as
  it appears; a tab gives its mark back when the router refuses; F6 works from
  `<body>`; the dialog gives the focus back to the control that opened a
  closed menu; the combobox focuses without scrolling the page.
- **Shell:** a `storageKey` that changes is read before it is written; the
  navigator filters, reveals and closes the drawer for its tree; no skip link
  to `#` without `naifShellMain`.
- **Layers and toasts:** a layer that fits on neither side is cut to its room
  and scrolls; a held toast pushed behind "+N more" lets go of its time.
- **Styles:** more contrast works in browsers without `light-dark()`; the
  theme's comment names the right package path.
- **Buttons:** a link that cannot act does not open in a new tab on a middle
  click.
- **Types:** the declarations compile for an app with `strict` and
  `skipLibCheck: false` (a field control's `kind` was emitted as `string`).

### Security

- Icons are built element by element, with no `innerHTML` and no
  `bypassSecurityTrustHtml`: Trusted Types can be enforced. See `SECURITY.md`
  in the repository for reporting a vulnerability.

## 0.1.0 — 2026-12-02

The first build ready to publish: tokens and themes, buttons and controls,
layers, the shell, cards and sheets, the datagrid, state comparison and the
ledger, the tree, the state component, and the charts (time series, small
multiples, bar ranking) — standalone, signals, OnPush, with Inter and IBM
Plex Mono embedded.
