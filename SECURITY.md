# Security

## Reporting a vulnerability

Please report it privately, through the repository's **Security** tab →
**Report a vulnerability** (GitHub private vulnerability reporting), not in a
public issue. Say what is affected, how to reproduce it and what it allows.

The report is answered privately. A fix is released as a patch of the
current version, with an advisory once it is out.

## Supported versions

Naif is before 1.0: only the latest published version receives fixes.

## What the library does and does not do

Knowing this helps judge a report:

- **No network calls.** Fonts are embedded woff2 files in the package; no CDN,
  no analytics, no script loaded from elsewhere.
- **No HTML from data.** Text is bound as text. Icons are built element by
  element from shapes; a registered drawing keeps only shape elements and
  their geometry, so no `innerHTML`, no `bypassSecurityTrust…`, and Trusted
  Types can be enforced.
- **No `eval`.** The one inline script it asks for, `NAIF_BOOT_SCRIPT`, is
  allowed under a strict CSP by its published hash (see the package README).
- **Storage:** `localStorage` holds only the theme and the density (once
  `NaifTheme` / `NaifDensity` are used, under `NAIF_THEME_KEY` and
  `NAIF_DENSITY_KEY`) and the shell's navigator width and collapse (under its
  `storageKey`; `''` keeps nothing).
