import { InjectionToken } from '@angular/core';

/**
 * A region of the shell, in the order F6 walks them. `toasts` is the toast
 * stack placed in the shell, a region only while it holds a toast.
 */
export type NaifShellRegion = 'bar' | 'rail' | 'nav' | 'main' | 'tasks' | 'toasts';

/**
 * @internal What a part placed in a `naif-shell` tells the shell: that it is
 * one of the regions F6 walks, or no longer one. The shell provides it; a
 * part outside the shell's own files (the toast stack) asks for this rather
 * than for the shell, so an app with toasts and no shell does not carry the
 * shell.
 */
export interface NaifShellRegions {
  attachRegion(kind: NaifShellRegion, el: HTMLElement): void;
  detachRegion(kind: NaifShellRegion, el: HTMLElement): void;
}

/** @internal */
export const NAIF_SHELL_REGIONS = new InjectionToken<NaifShellRegions>('NAIF_SHELL_REGIONS');
