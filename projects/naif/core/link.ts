import { Params, UrlTree } from '@angular/router';

/**
 * Where a tab or a crumb goes through the router: commands, a URL — which
 * may carry its query and fragment, `/objects/host-3?tab=configure#disks` —
 * or a `UrlTree`.
 */
export type NaifRouterLink = string | readonly unknown[] | UrlTree;

/** A link as `routerLink` takes it: commands apart from their query and fragment. */
export interface NaifLinkParts {
  commands: string | readonly unknown[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
}

/**
 * Split a written link for `routerLink`. A string is commands to the router,
 * which would write its `?` and `#` into the path as `%3F` and `%23`, so the
 * query and the fragment are taken off it here (review R-34). Given
 * `queryParams` and `fragment` win over the ones in the string. A `UrlTree`
 * is complete as it is.
 */
export function naifLinkParts(
  link: NaifRouterLink,
  queryParams?: Params | null,
  fragment?: string | null,
): NaifLinkParts {
  if (link instanceof UrlTree) return { commands: link };
  let commands: string | readonly unknown[] = link;
  let query: Params | undefined;
  let hash: string | undefined;
  if (typeof link === 'string') {
    const cut = link.search(/[?#]/);
    if (cut >= 0) {
      commands = link.slice(0, cut);
      const rest = link.slice(cut);
      const at = rest.indexOf('#');
      const search = at >= 0 ? rest.slice(0, at) : rest;
      if (at >= 0) hash = decodeURIComponent(rest.slice(at + 1));
      if (search.startsWith('?')) query = paramsOf(search.slice(1));
    }
  }
  const params = query || queryParams ? { ...query, ...queryParams } : undefined;
  return { commands, queryParams: params, fragment: fragment ?? hash };
}

/** `a=1&b=2&b=3` → `{ a: '1', b: ['2', '3'] }`, as the router's own parser gives them. */
function paramsOf(search: string): Params {
  const out: Params = {};
  for (const [key, value] of new URLSearchParams(search)) {
    const had = out[key];
    out[key] = had === undefined ? value : Array.isArray(had) ? [...had, value] : [had, value];
  }
  return out;
}
