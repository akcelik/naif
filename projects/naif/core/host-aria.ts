/**
 * An ARIA attribute a component writes on its own element — `aria-label`,
 * `aria-labelledby`, `aria-describedby` on a group — without taking away the
 * one the page wrote there. A page names a group as UIStruct's applications
 * do, by `aria-labelledby="…"` or `[attr.aria-labelledby]` on the element;
 * a host binding alone writes over either, and its first `null` removes it.
 *
 * The returned function is the host binding's value: the page's own while
 * there is one, else the component's (`mine`); with `join`, both, the
 * page's first. `given` is a value of the page's the component already
 * reads as an input (`aria-label`'s alias), which `mine` stands in for.
 *
 * It reads the element as it is and writes what it returns at once, so a
 * second call in the same pass — another binding asking whether the group
 * has a name — reads the same. It runs in the host binding, on the server
 * too; what the server wrote as the component's stays the component's.
 */
export function naifHostAria(
  host: HTMLElement,
  name: string,
  join = false,
): (mine: string | null, given?: string | null) => string | null {
  let wrote: string | null = null;
  let page: string | null = null;
  return (mine, given = null) => {
    const now = host.getAttribute(name);
    // Gone: the page took its own away, or never had one.
    if (now === null) page = null;
    // Neither written here nor meant here: the page's.
    else if (now !== wrote && now !== mine && now !== given) page = now;
    const shown = join ? unique(page, mine) : (page ?? mine);
    if (shown === null) host.removeAttribute(name);
    else if (now !== shown) host.setAttribute(name, shown);
    wrote = shown;
    return shown;
  };
}

/** Two lists of ids as one, each id once, the first list's first. */
function unique(first: string | null, second: string | null): string | null {
  const ids = [...new Set(`${first ?? ''} ${second ?? ''}`.split(/\s+/).filter(Boolean))];
  return ids.length ? ids.join(' ') : null;
}
