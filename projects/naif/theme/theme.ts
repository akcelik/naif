import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** `system` follows the operating system (spec §3: no attribute = OS preference). */
export type NaifThemeMode = 'light' | 'dark' | 'system';

/** Where `NaifTheme` keeps the choice in `localStorage`. */
export const NAIF_THEME_KEY = 'naif-theme';
/** Where `NaifDensity` keeps the choice in `localStorage`. */
export const NAIF_DENSITY_KEY = 'naif-density';

/**
 * The stored theme and density, applied before the first paint (review
 * R-46). `NaifTheme` and `NaifDensity` act once Angular runs; until then a
 * dark choice on a light system would paint light first, and a compact page
 * would jump. Put this, as it is, in an inline `<script>` in `<head>`:
 *
 *   <script>try{var s=localStorage,…}catch(e){}</script>
 *
 * Under a strict CSP allow it by its hash (the README gives it). It sets
 * only what differs from the defaults — `system`, `comfortable` — and does
 * nothing where storage is unavailable.
 */
export const NAIF_BOOT_SCRIPT =
  "try{var s=localStorage,r=document.documentElement,t=s.getItem('naif-theme'),d=s.getItem('naif-density');" +
  "if(t==='light'||t==='dark')r.setAttribute('data-theme',t);" +
  "if(d==='compact')r.setAttribute('data-naif-density',d)}catch(e){}";

const KEY = NAIF_THEME_KEY;

/**
 * The light / dark choice, written as `data-theme` on `<html>` — the only
 * thing the tokens key off. `system` removes the attribute, and the tokens'
 * `light-dark()` follow the OS, live.
 *
 * It does nothing until it is injected, so an app that sets `data-theme`
 * itself keeps full control.
 */
@Injectable({ providedIn: 'root' })
export class NaifTheme {
  private readonly doc = inject(DOCUMENT);
  private readonly _mode = signal<NaifThemeMode>(this.read());
  private readonly _systemDark = signal(this.queryDark());

  /** The choice as made. */
  readonly mode = this._mode.asReadonly();
  /** The theme in effect, with `system` resolved. */
  readonly resolved = computed<'light' | 'dark'>(() => {
    const mode = this._mode();
    if (mode !== 'system') return mode;
    return this._systemDark() ? 'dark' : 'light';
  });

  constructor() {
    this.apply(this._mode());
    try {
      this.doc.defaultView
        ?.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', (e) => this._systemDark.set(e.matches));
    } catch {
      // No matchMedia (server rendering): the attribute decides.
    }
  }

  set(mode: NaifThemeMode): void {
    this._mode.set(mode);
    this.apply(mode);
    try {
      this.doc.defaultView?.localStorage.setItem(KEY, mode);
    } catch {
      // Storage unavailable: the choice lasts for the page.
    }
  }

  /** Light → dark → light, from whatever is in effect. */
  toggle(): void {
    this.set(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  private apply(mode: NaifThemeMode): void {
    const root = this.doc.documentElement;
    if (mode === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
  }

  private read(): NaifThemeMode {
    try {
      const stored = this.doc.defaultView?.localStorage.getItem(KEY);
      if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    } catch {
      // fall through
    }
    const attr = this.doc.documentElement.getAttribute('data-theme');
    return attr === 'light' || attr === 'dark' ? attr : 'system';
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
 * element: `<section data-naif-density="compact">`. Like `NaifTheme`, it does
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
