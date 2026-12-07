import { InjectionToken, type Provider } from '@angular/core';

/**
 * What is kept under Naif's key in `storage` — or, the first time, what
 * UIStruct kept under its own (K-72). An application that moved to Naif by
 * the prefix rename finds its users' choices where they left them: the old
 * value is copied under Naif's key, once, and from then on Naif reads and
 * writes only its own. UIStruct's key stays as it was when it was copied
 * (K-75), so an application that goes back to UIStruct finds every user's
 * choices from before the move. An old value Naif cannot read (`valid`
 * says no) is left alone and nothing is restored, so a layout never breaks
 * on it. Storage that is missing or refuses gives `null`.
 */
export function naifStored(
  storage: Storage | null | undefined,
  key: string,
  uiStructKey: string,
  valid: (value: string) => boolean,
): string | null {
  if (!storage) return null;
  try {
    const own = storage.getItem(key);
    if (own !== null) return own;
    const old = storage.getItem(uiStructKey);
    if (old === null || !valid(old)) return null;
    try {
      storage.setItem(key, old);
    } catch {
      // Storage full: read the old key again next time.
    }
    return old;
  } catch {
    return null;
  }
}

/** `localStorage`, or `null` where there is none or it is refused (server, privacy settings). */
export function naifLocalStorage(view: Window | null | undefined): Storage | null {
  try {
    return view?.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Whether what Naif stores goes under UIStruct's key too, asked at each write (K-75). */
export const NAIF_UISTRUCT_WRITE_BACK = new InjectionToken<() => boolean>(
  'NAIF_UISTRUCT_WRITE_BACK',
  { providedIn: 'root', factory: () => () => false },
);

/**
 * While an application can still go back to UIStruct, what Naif stores is
 * written under UIStruct's key too, in the form UIStruct reads (K-75): a
 * grid's columns (`strct-dg:<key>`), the theme (`strct-theme`) and the
 * palette (`strct-palette`). A user who goes back finds the layout last
 * made in Naif, not the one from before the move.
 *
 *   providers: [provideNaifUiStructWriteBack()]
 *   // only while the way back is open:
 *   providers: [provideNaifUiStructWriteBack(() => Date.now() < rollbackUntil)]
 *
 * Asked at every write, so a function (or a signal) closes it when the way
 * back closes. What UIStruct cannot read is not written: the `system`
 * theme removes `strct-theme`, which is how UIStruct follows the system;
 * Naif's own palette leaves `strct-palette` as it was. Without it, UIStruct's
 * keys stay as they were when Naif first copied them.
 */
export function provideNaifUiStructWriteBack(on: boolean | (() => boolean) = true): Provider {
  return {
    provide: NAIF_UISTRUCT_WRITE_BACK,
    useValue: typeof on === 'function' ? on : () => on,
  };
}

/**
 * Writes `value` under UIStruct's `key`, or removes the key for `null`;
 * storage that is missing, full or refuses is left as it is.
 */
export function naifWriteUiStruct(
  storage: Storage | null | undefined,
  key: string,
  value: string | null,
): void {
  if (!storage) return;
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    // Best effort, as Naif's own write is.
  }
}
