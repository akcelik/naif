import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** `system` follows the operating system (spec §3: no attribute = OS preference). */
export type NaifThemeMode = 'light' | 'dark' | 'system';

const KEY = 'naif-theme';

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
