import { InjectionToken, Provider, inject } from '@angular/core';
import { type NaifTextPart } from '@akcelik/naif/core';
import { NAIF_EMPTY_STATE_TEXT, NaifEmptyStateText } from '@akcelik/naif/empty-state';
import { type NaifTreeStateWords, defaultStateWords } from './tree-model';

/**
 * The tree's own words — the line in place of the rows when the filter finds
 * nothing, the words a screen reader hears after a name, and the tree
 * panel's tools. English by default; an app in another language gives its
 * own with `provideNaifTreeText()`. The names in the tree are the app's data.
 */
export interface NaifTreeText {
  /** The language the words are in, for `lang` (a group's LABEL is uppercase). */
  lang: string;
  /** "No objects match “x”." — the query set apart between head and tail; it is text, never markup. */
  noMatch: (query: string) => { head: string; query: string; tail: string };
  clearFilter: string;
  /**
   * Heard after a node's name for each word the row says of it — a state,
   * then its meta, tag and count: ", Degraded".
   */
  state: (words: string) => string;
  /**
   * The states' words (`defaultStateWords`): a state's word when the node
   * gives none (`statusText`), and what off, not reached or in
   * maintenance is called. The tree's `stateWords` input wins over these.
   */
  stateWords: NaifTreeStateWords;
  /**
   * Heard after a closed branch's name when trouble is inside it, where
   * `issueInsideCount` is not given, or this is given and it is not.
   */
  issueInside: string;
  /**
   * Heard after a closed branch's name when nothing worse is inside but
   * something is not known, where `unknownInsideCount` is not given, or this
   * is given and it is not.
   */
  unknownInside: string;
  /**
   * Heard after a closed branch's name when trouble is inside it, counted,
   * and how bad the worst of it is: ", 3 issues inside, the worst critical"
   * — how many below are in watch or critical. `count` picks the word,
   * `countText` is the number in the page's locale; `worst` is the ring's
   * state and `worstText` the tree's word for it (`stateWords`), so the ear
   * hears what the eye reads from the ring's colour (K-77). Not given,
   * `issueInside` is said; an app that gives its own `issueInside` and not
   * this one hears its own word, as before, and a function that takes only
   * the first two says what it said.
   */
  issueInsideCount?: (
    count: number,
    countText: string,
    worst?: 'critical' | 'warning',
    worstText?: string,
  ) => string;
  /** The same for what is not known below: ", 1 unknown inside" (`unknownInside`). */
  unknownInsideCount?: (count: number, countText: string) => string;
  /** In place of a lazy branch's children while they are asked for. */
  loading: string;
  /** The name a row's menu is opened for: "Actions for HV-DC2-N03". */
  actionsFor: (name: string) => string;
  /** The tree panel's band tools and filter. */
  reveal: string;
  collapseAll: string;
  filter: string;
  filterPlaceholder: string;
}

export const NAIF_TREE_TEXT_EN: NaifTreeText = {
  lang: 'en',
  noMatch: (query) => ({ head: 'No objects match ', query: `“${query}”`, tail: '.' }),
  clearFilter: 'Clear filter',
  state: (words) => `, ${words}`,
  stateWords: defaultStateWords,
  issueInside: ', issue inside',
  unknownInside: ', unknown inside',
  issueInsideCount: (count, n, _worst, worstText) => {
    const said = `, ${n} ${count === 1 ? 'issue' : 'issues'} inside`;
    if (!worstText) return said;
    const worst = worstText.toLowerCase();
    return count === 1 ? `${said}, ${worst}` : `${said}, the worst ${worst}`;
  },
  unknownInsideCount: (_count, n) => `, ${n} unknown inside`,
  loading: 'Loading…',
  actionsFor: (name) => `Actions for ${name}`,
  reveal: 'Reveal selected object',
  collapseAll: 'Collapse all',
  filter: 'Filter inventory',
  filterPlaceholder: 'Filter by name',
};

export const NAIF_TREE_TEXT = new InjectionToken<NaifTreeText>('NAIF_TREE_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_TREE_TEXT_EN,
});

/** The tree's words in the app's language; what is not given stays English. */
export function provideNaifTreeText(text: NaifTextPart<NaifTreeText>): Provider {
  return { provide: NAIF_TREE_TEXT, useValue: { ...NAIF_TREE_TEXT_EN, ...text } };
}

/**
 * The tree's words, handed to the state component that says "nothing
 * matched" in its rows' place (spec §19): an app that gives the tree its
 * words gives them to that line too. The tree's view provider.
 */
export function naifTreeStateText(): NaifEmptyStateText {
  const tree = inject(NAIF_TREE_TEXT);
  const base = inject(NAIF_EMPTY_STATE_TEXT, { skipSelf: true });
  return {
    ...base,
    noMatch: (_noun, query) => tree.noMatch(query),
    clearFilter: tree.clearFilter,
  };
}
