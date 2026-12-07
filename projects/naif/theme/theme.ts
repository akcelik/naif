import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import {
  ɵNAIF_UISTRUCT_WRITE_BACK as NAIF_UISTRUCT_WRITE_BACK,
  ɵnaifLocalStorage as naifLocalStorage,
  ɵnaifStored as naifStored,
  ɵnaifWriteUiStruct as naifWriteUiStruct,
} from '@akcelik/naif/core';

/** Light or dark (UIStruct's `StrctMode`): the theme in effect. */
export type NaifMode = 'dark' | 'light';

/**
 * The choice as made: light, dark, or `system`, which follows the operating
 * system (spec §3: no attribute = OS preference). `system` is Naif's.
 */
export type NaifThemeMode = NaifMode | 'system';

/**
 * UIStruct's palettes (`StrctPalette`). Naif has one look — the line
 * language of its tokens — and draws it whichever is chosen; the choice is
 * kept for an app that shows or stores it.
 */
export type NaifPalette = 'arctic' | 'ember' | 'sage' | 'naif';

/** A palette's name and swatch, for a switcher (UIStruct's `StrctPaletteInfo`). */
export interface NaifPaletteInfo {
  id: NaifPalette;
  /** Its name, shown in switchers. */
  label: string;
  /** The dot a switcher draws for it: Naif's one look, so the same quiet ink. */
  swatch: string;
}

/** UIStruct's palettes, in its order (`STRCT_PALETTES`). */
export const NAIF_PALETTES: readonly NaifPaletteInfo[] = [
  { id: 'arctic', label: 'Arctic Steel', swatch: 'var(--nf-text-tertiary)' },
  { id: 'ember', label: 'Warm Ember', swatch: 'var(--nf-text-tertiary)' },
  { id: 'sage', label: 'Forest Sage', swatch: 'var(--nf-text-tertiary)' },
  { id: 'naif', label: 'Naif', swatch: 'var(--nf-text-tertiary)' },
];

/** Where `NaifThemeService` keeps the choice in `localStorage`. */
export const NAIF_THEME_KEY = 'naif-theme';
/** Where `NaifThemeService` keeps the palette in `localStorage`. */
export const NAIF_PALETTE_KEY = 'naif-palette';
/** Where `NaifDensity` keeps the choice in `localStorage`. */
export const NAIF_DENSITY_KEY = 'naif-density';

/**
 * The stored theme and density, applied before the first paint (review
 * R-46). `NaifThemeService` and `NaifDensity` act once Angular runs; until then a
 * dark choice on a light system would paint light first, and a compact page
 * would jump. Put this, as it is, in an inline `<script>` in `<head>`:
 *
 *   <script>try{var s=localStorage,…}catch(e){}</script>
 *
 * Under a strict CSP allow it by its hash (the README gives it), or load
 * the same script from the package's `boot/naif-boot.js` where the policy
 * allows no inline script (K-72). It sets only what differs from the
 * defaults — `system`, `comfortable` — and does nothing where storage is
 * unavailable.
 */
export const NAIF_BOOT_SCRIPT =
  "try{var s=localStorage,r=document.documentElement,t=s.getItem('naif-theme'),d=s.getItem('naif-density');" +
  "if(t==='light'||t==='dark')r.setAttribute('data-theme',t);" +
  "if(d==='compact')r.setAttribute('data-naif-density',d)}catch(e){}";

const KEY = NAIF_THEME_KEY;

/**
 * The light / dark choice (UIStruct's `StrctThemeService`), written as
 * `data-theme` on `<html>` — the only thing the tokens key off. `system`
 * removes the attribute, and the tokens' `light-dark()` follow the OS, live;
 * a stored choice always wins.
 *
 *   readonly theme = inject(NaifThemeService);
 *   theme.isDark();             // the theme in effect
 *   theme.setMode('dark');      // or 'light', or Naif's 'system'
 *   theme.toggleMode();
 *
 * `mode` is the theme in effect, `choice` the choice as made. Palettes are
 * UIStruct's: `setPalette` keeps the choice and draws Naif's one look.
 *
 * With no choice stored it follows the system, as UIStruct's does: the
 * `data-theme` a page is written with (`<html data-theme="dark">`, against a
 * flash before the app starts) decides only where there is no system to ask,
 * on the server (K-70). It does nothing until it is injected, so an app that
 * sets `data-theme` itself keeps full control.
 */
@Injectable({ providedIn: 'root' })
export class NaifThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly writeBack = inject(NAIF_UISTRUCT_WRITE_BACK);
  private readonly _choice = signal<NaifThemeMode>(this.read());
  private readonly _systemDark = signal(this.queryDark());
  private readonly _palette = signal<NaifPalette>(this.readPalette());

  /** The choice as made: `light`, `dark` or `system`. */
  readonly choice = this._choice.asReadonly();
  /** The theme in effect, with `system` resolved. */
  readonly mode = computed<NaifMode>(() => {
    const choice = this._choice();
    if (choice !== 'system') return choice;
    return this._systemDark() ? 'dark' : 'light';
  });
  /** The theme in effect is dark. */
  readonly isDark = computed(() => this.mode() === 'dark');
  /** The palette chosen; Naif draws its one look whatever it is. */
  readonly palette = this._palette.asReadonly();
  /** UIStruct's palettes, for a switcher. */
  readonly palettes = NAIF_PALETTES;

  constructor() {
    this.apply(this._choice());
    try {
      this.doc.defaultView
        ?.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', (e) => this._systemDark.set(e.matches));
    } catch {
      // No matchMedia (server rendering): the attribute decides.
    }
  }

  /** Light, dark, or the system's; stored. */
  setMode(mode: NaifThemeMode): void {
    this._choice.set(mode);
    this.apply(mode);
    this.write(KEY, mode);
    // UIStruct reads light and dark; with no choice stored it follows the
    // system, so `system` is the key removed (K-75).
    this.writeUiStruct('strct-theme', mode === 'system' ? null : mode);
  }

  /** Light → dark → light, from whatever is in effect. */
  toggleMode(): void {
    this.setMode(this.mode() === 'dark' ? 'light' : 'dark');
  }

  /** Keeps the palette chosen, stored; nothing on screen changes. */
  setPalette(palette: NaifPalette): void {
    this._palette.set(palette);
    this.write(NAIF_PALETTE_KEY, palette);
    // Naif's own palette is none of UIStruct's: what UIStruct had stays (K-75).
    if (palette !== 'naif') this.writeUiStruct('strct-palette', palette);
  }

  private apply(mode: NaifThemeMode): void {
    const root = this.doc.documentElement;
    if (mode === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
  }

  private write(key: string, value: string): void {
    try {
      this.doc.defaultView?.localStorage.setItem(key, value);
    } catch {
      // Storage unavailable: the choice lasts for the page.
    }
  }

  /** UIStruct's key too, while the application can go back to it (K-75). */
  private writeUiStruct(key: string, value: string | null): void {
    if (this.writeBack()) naifWriteUiStruct(naifLocalStorage(this.doc.defaultView), key, value);
  }

  private read(): NaifThemeMode {
    // UIStruct's choice (`strct-theme`) is copied here the first time (K-72, K-75).
    const stored = naifStored(
      naifLocalStorage(this.doc.defaultView),
      KEY,
      'strct-theme',
      (old) => old === 'light' || old === 'dark',
    );
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    // No choice made: the system's (K-70). The page's attribute only where
    // nothing can be asked.
    if (typeof this.doc.defaultView?.matchMedia === 'function') return 'system';
    const attr = this.doc.documentElement.getAttribute('data-theme');
    return attr === 'light' || attr === 'dark' ? attr : 'system';
  }

  private readPalette(): NaifPalette {
    const known = (id: string | null) => NAIF_PALETTES.some((p) => p.id === id);
    // UIStruct's (`strct-palette`) is copied here the first time (K-72, K-75).
    const stored = naifStored(
      naifLocalStorage(this.doc.defaultView),
      NAIF_PALETTE_KEY,
      'strct-palette',
      known,
    );
    return known(stored) ? (stored as NaifPalette) : 'naif';
  }

  private queryDark(): boolean {
    try {
      return !!this.doc.defaultView?.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  }
}

/** Row heights and cell padding: comfortable (default) or compact. */
export type NaifDensityMode = 'comfortable' | 'compact';

const DENSITY_KEY = NAIF_DENSITY_KEY;

/**
 * The density choice for the whole page, written as `data-naif-density` on
 * `<html>`. The tokens that change with density (`--nf-menu-item-h`, …) follow
 * the nearest `data-naif-density`, so a region can set its own on any
 * element: `<section data-naif-density="compact">`. Like `NaifThemeService`, it does
 * nothing until it is injected.
 */
@Injectable({ providedIn: 'root' })
export class NaifDensity {
  private readonly doc = inject(DOCUMENT);
  private readonly _mode = signal<NaifDensityMode>(this.read());

  /** The page's density. */
  readonly mode = this._mode.asReadonly();

  constructor() {
    this.apply(this._mode());
  }

  set(mode: NaifDensityMode): void {
    this._mode.set(mode);
    this.apply(mode);
    try {
      this.doc.defaultView?.localStorage.setItem(DENSITY_KEY, mode);
    } catch {
      // Storage unavailable: the choice lasts for the page.
    }
  }

  private apply(mode: NaifDensityMode): void {
    const root = this.doc.documentElement;
    if (mode === 'comfortable') root.removeAttribute('data-naif-density');
    else root.setAttribute('data-naif-density', mode);
  }

  private read(): NaifDensityMode {
    try {
      const stored = this.doc.defaultView?.localStorage.getItem(DENSITY_KEY);
      if (stored === 'comfortable' || stored === 'compact') return stored;
    } catch {
      // fall through
    }
    return this.doc.documentElement.getAttribute('data-naif-density') === 'compact'
      ? 'compact'
      : 'comfortable';
  }
}
