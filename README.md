<p><img src="projects/showcase/public/naif-logo.svg" alt="" height="72"></p>

# Naif

A line-language Angular component library for infrastructure consoles.

Structure is drawn with a single 1px line, and a line means what its tone and
place say, not its weight. Controls are felt, not drawn: buttons, fields and
choices are borderless plates whose tone deepens under the hand, layers stand
on a mat, and focus is a soft halo. Colour appears only when there is a state
to tell; everything else is still. The language reads its
principles through the Turkish and Islamic arts of the line and the book:
elif, nokta, cetvel, girih.

- **Zero runtime dependencies** beyond Angular itself. Overlay, tree and
  charts are built in, the way kündekâri joins wood without nails or glue.
- **One source of values:** `docs/naif/naif-tokens.json`. The library's CSS
  is generated from it, and a gate checks the two agree byte for byte.
- **Fonts embedded:** Inter and IBM Plex Mono as woff2, under the OFL. No CDN.

## Use

```sh
npm install @akcelik/naif
```

```jsonc
// angular.json → styles
"styles": ["node_modules/@akcelik/naif/styles/naif.css"]
```

From Sass, `@use '@akcelik/naif/styles/theme';` brings the same theme.

```ts
import { NaifButton, NaifIcon } from '@akcelik/naif';
```

```html
<button naif-button variant="primary" icon="plus">Add CSV</button> <naif-icon name="host" />
```

The theme follows `<html data-theme="light|dark">`. Without the attribute it
follows the operating system. `NaifThemeService` writes the attribute for you.

The package README ([projects/naif/README.md](projects/naif/README.md))
has the rest: the boot script, right to left, density, words in another
language, server rendering, the browsers Naif draws for, your own accent,
a strict Content Security Policy, and what each version may change.

## Work on it

```bash
npm install
npm start          # the showcase, drawn on the server, http://localhost:4200
npm test
npm run lint
npm run gates      # tokens, style, contrast, icons
npm run check:package   # the package as published, and its public API
```

The public API is written down in `api/naif.api.md`, from the published
declarations. `npm run check:package` fails while the package and the record
differ, and says whether the difference is only an addition (a minor version)
or a removal or change (a major one). When the change is meant,
`npm run api:update` writes the record anew; commit it with the change and
say it in the CHANGELOG. What counts as public is in the package README
("Versioning") and decision K-35.

With the showcase running (`npm start`), `npm run verify` checks every page,
in Chrome and in Firefox, in both themes with axe-core (WCAG 2.0/2.1 A and AA, and 2.2's target size), at
320 px for reflow, and hydrated from the server's drawing with no component
skipped. It is not a gate: it drives a local Chrome over its DevTools
protocol and a local Firefox over WebDriver BiDi, with no dependency
(`BROWSERS=chrome` for one), and needs an axe-core Naif does not depend on,
given by path:

```sh
AXE_CORE=/path/to/axe.min.js npm run verify
```

`npm run visual` compares the showcase as it is with the showcase of another
commit (`--base main~3`; HEAD when none is given), pixel for pixel, figure by
figure: every page in light, dark and light compact, in Chrome
(`BROWSERS=chrome,firefox` for both). No picture is kept in the repository;
the base is built again, in a worktree of its own, on the same machine. Each
difference is shown in `visual-artifacts/index.html` as base, head and the
difference. A difference that is meant is said in the commit that makes it,
with a line of its message (at the start of a line, in any paragraph):

```text
Visual-change: the wizard is in the index of Katmanlar
```

CI (`.github/workflows/ci.yml`) runs the gates, lint, tests and package on
every push and pull request; `verify` in Chrome and Firefox, with a pinned
axe-core; and `visual` against the commit before the push (or the pull
request's base). Decision K-39 says how a page is kept still enough to be
compared.

The design is specified in `docs/naif/`:

- `naif-spec.md`: the specification.
- `naif-kararlar.md`: decisions that revise it.
- `naif-reference.html`: the visual reference.

## The showcase on GitHub Pages

`npm run build:pages` builds the showcase for a project site under `/naif/`
(`BASE_HREF=/other/` for another path) into `dist/showcase/browser`: every
chapter prerendered into a page of its own, and the app's empty shell as
`404.html` for any other address. The workflow
`.github/workflows/pages.yml` runs the gates, lint and tests on every push to
`main`, then publishes that folder. Once, in the repository: Settings → Pages →
Source: "GitHub Actions".

## Releasing

A version tag publishes it. Bump `projects/naif/package.json`, turn the
CHANGELOG's "Unreleased" into the version and its date, commit, push `main`,
then push the tag (`git push origin refs/tags/v0.7.0`).
`.github/workflows/release.yml` checks that the tag is the package's version
and that the CHANGELOG says what it changed, runs the gates, lint, tests and
the package check again, publishes `dist/naif` to npm, and makes the GitHub
release from the CHANGELOG's entry. A pre-release (`1.0.0-rc.0`) goes on
npm's `next` tag.

npm takes the package from that workflow as a trusted publisher, through
OpenID Connect: no token is kept in the repository, on a machine or in
GitHub, and every version carries its provenance. Once, by the package's
owner:

```sh
npm trust github @akcelik/naif --file release.yml --repo akcelik/naif --allow-publish
```

## License

MIT. The embedded fonts are under the SIL Open Font License; see
`projects/naif/src/styles/fonts/`.
