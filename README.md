# Naif

A line-language Angular component library for infrastructure consoles.

Every edge is a single 1px line, and a line means what its tone and place say,
not its weight. Colour appears only when there is a state to tell; everything
else is still. Buttons are felt, not outlined. The language reads its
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

```ts
import { NaifButton, NaifIcon } from '@akcelik/naif';
```

```html
<button naif-button variant="primary" icon="plus">Add CSV</button> <naif-icon name="host" />
```

The theme follows `<html data-theme="light|dark">`. Without the attribute it
follows the operating system. `NaifTheme` writes the attribute for you.

## Work on it

```bash
npm install
npm start          # the showcase, http://localhost:4200
npm test
npm run lint
npm run gates      # tokens, style, contrast, icons
```

The design is specified in `docs/naif/`:

- `naif-spec.md`: the specification.
- `naif-kararlar.md`: decisions that revise it.
- `naif-reference.html`: the visual reference.

## The showcase on GitHub Pages

`npm run build:pages` builds the showcase for a project site under `/naif/`
(`BASE_HREF=/other/` for another path) into `dist/showcase/browser`, with a
`404.html` so a link straight to a chapter opens it. The workflow
`.github/workflows/pages.yml` runs the gates, lint and tests on every push to
`main`, then publishes that folder. Once, in the repository: Settings → Pages →
Source: "GitHub Actions".

## License

MIT. The embedded fonts are under the SIL Open Font License; see
`projects/naif/src/styles/fonts/`.
