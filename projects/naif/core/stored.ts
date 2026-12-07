/**
 * What is kept under Naif's key in `storage` — or, the first time, what
 * UIStruct kept under its own (K-72). An application that moved to Naif by
 * the prefix rename finds its users' choices where they left them: the old
 * value is written under Naif's key and its own key is removed, once. An
 * old value Naif cannot read (`valid` says no) is left alone and nothing is
 * restored, so a layout never breaks on it. Storage that is missing or
 * refuses gives `null`.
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
      storage.removeItem(uiStructKey);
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
