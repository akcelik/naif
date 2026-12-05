import { type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import { NaifKind } from '@akcelik/naif/glyph';

/** A node's identity: unique within one tree, the same for one object in every view (§18). */
export type NaifTreeId = string;

/**
 * One node of the inventory tree (spec §14).
 *
 * - `kind` is a Naif kind (`host`, `vm`, `cluster` … — the card's glyph,
 *   `NAIF_KINDS`), `'group'` — a label node such as Nodes, Storage or
 *   Networks: no glyph, the name as a LABEL, never selected — or any other
 *   icon name (`tag`, `folder`, `vhdx`, `ckpt`, `nic` …), drawn as its glyph.
 * - `status` is the node's own state: warning and critical are a filled dot,
 *   unknown (stale) a dashed ring; the others draw nothing —
 *   the normal state is neutral. `statusText` is what a screen reader hears
 *   after the name (", Degraded"); without it the state's own word.
 * - `count` shows on the right while the branch is closed ("39").
 * - `meta` is a short word on the right, always shown: "VLAN 210", "template".
 * - `off` steps the name back to `text-tertiary` (a VM that is not running).
 */
export interface NaifTreeNode {
  readonly id: NaifTreeId;
  readonly kind: NaifKind | 'group' | (string & {});
  readonly name: string;
  readonly status?: NaifStatus | NaifStatusExtra;
  readonly statusText?: string;
  readonly count?: number;
  readonly meta?: string;
  readonly off?: boolean;
  readonly children?: readonly NaifTreeNode[];
  /**
   * Its children are not loaded yet (D-5): it is a branch all the same, and
   * opening it asks for them with the tree's `(loadChildren)`; "Loading…" stands in
   * their place until `children` arrives.
   */
  readonly lazy?: boolean;
}

/**
 * How bad a state is, for the rollup: critical > warning > unknown > the rest
 * (spec §14; K-23 — a branch whose objects are not known is never healthy).
 */
export type NaifTreeSeverity = 0 | 1 | 2 | 3;

export function naifTreeSeverity(
  status: NaifStatus | NaifStatusExtra | undefined,
): NaifTreeSeverity {
  return status === 'critical' ? 3 : status === 'warning' ? 2 : status === 'unknown' ? 1 : 0;
}

/** What the tree knows of a node once the data has arrived. */
export interface NaifTreeEntry {
  readonly node: NaifTreeNode;
  /** The node above it; `null` for a root. */
  readonly parent: NaifTreeId | null;
  /** 0 for a root. */
  readonly depth: number;
  /** The name lower-cased once, when the data arrived — the filter reads this (spec §14, mandatory). */
  readonly lower: string;
  /** The worst state anywhere below the node: the ring a closed branch shows (spec §14, mandatory). */
  readonly worst: NaifTreeSeverity;
}

/** The tree's data, read once per change of `nodes` — never per render. */
export interface NaifTreeIndex {
  readonly roots: readonly NaifTreeNode[];
  readonly entries: ReadonlyMap<NaifTreeId, NaifTreeEntry>;
  /** Ids met more than once. Only the first is drawn; ids must be unique within a tree. */
  readonly duplicates: readonly NaifTreeId[];
}

/**
 * Index the nodes: parents, depths, the lower-cased names and the rollup —
 * the worst state in each subtree. Runs when the data changes.
 */
export function naifTreeIndex(nodes: readonly NaifTreeNode[]): NaifTreeIndex {
  const entries = new Map<NaifTreeId, NaifTreeEntry>();
  const duplicates: NaifTreeId[] = [];
  const visit = (node: NaifTreeNode, parent: NaifTreeId | null, depth: number): number => {
    if (entries.has(node.id)) {
      duplicates.push(node.id);
      return 0;
    }
    // Held in place first, so a child that repeats an ancestor's id is caught.
    const entry = {
      node,
      parent,
      depth,
      lower: node.name.toLowerCase(),
      worst: 0 as NaifTreeSeverity,
    };
    entries.set(node.id, entry);
    let worst = 0;
    for (const child of node.children ?? []) {
      const below = visit(child, node.id, depth + 1);
      worst = Math.max(worst, naifTreeSeverity(child.status), below);
    }
    entry.worst = worst as NaifTreeSeverity;
    return worst;
  };
  for (const root of nodes) visit(root, null, 0);
  return { roots: nodes, entries, duplicates };
}

/** One column of a row's joining lines (spec §14): │, nothing, ├, └. */
export type NaifTreeGuide = 'vertical' | 'empty' | 'tee' | 'elbow';

/**
 * The joining lines of a row at depth `d`, column by column — spec §14's
 * algorithm, as written there (mandatory):
 *
 *   for (let k = 0; k < d - 1; k++) col(k, guides[k + 1] ? 'vertical' : 'empty');
 *   if (d > 0) col(d - 1, isLast ? 'elbow' : 'tee', { leaf: !hasChildren });
 *
 * `guides[k]` is true when the ancestor at depth `k` on the row's path has a
 * sibling after it, so its line runs on past this row. A root row (d = 0)
 * has no columns. Whether the last column is a leaf's (its line runs 24 px,
 * past the empty arrow area) is the row's `branch`.
 */
export function naifTreeGuides(
  depth: number,
  guides: readonly boolean[],
  isLast: boolean,
): NaifTreeGuide[] {
  const cols: NaifTreeGuide[] = [];
  for (let k = 0; k < depth - 1; k++) cols.push(guides[k + 1] ? 'vertical' : 'empty');
  if (depth > 0) cols.push(isLast ? 'elbow' : 'tee');
  return cols;
}

/** One visible row of the tree. */
export interface NaifTreeRow {
  readonly node: NaifTreeNode;
  readonly id: NaifTreeId;
  /** Its place among the visible rows. */
  readonly index: number;
  /** 0 for a root; `aria-level` is depth + 1. */
  readonly depth: number;
  /** For each ancestor depth: does that ancestor have a sibling after it? */
  readonly guides: readonly boolean[];
  /** The last of its visible siblings. */
  readonly last: boolean;
  /** The joining lines, column by column (`naifTreeGuides`). */
  readonly cols: readonly NaifTreeGuide[];
  /** It has children (an arrow; `aria-expanded`). */
  readonly branch: boolean;
  readonly open: boolean;
  /** Held open by the filter: an ancestor of a match, which cannot be closed. */
  readonly forced: boolean;
  /** Among its visible siblings: `aria-setsize`, `aria-posinset`. */
  readonly setSize: number;
  readonly posInSet: number;
  /** The worst state below: the ring, while the branch is closed. */
  readonly worst: NaifTreeSeverity;
  /** Where the filter matched the name, `[start, end)`: the part set in `<mark>`. */
  readonly match: readonly [number, number] | null;
  /** The "Loading…" line under an open lazy branch whose children have not come. */
  readonly waiting?: boolean;
}

/** The id of a lazy branch's waiting line: its branch's id and this. */
export const NAIF_TREE_WAITING = '\u0000loading';

/** The filter's form of a query: trimmed and lower-cased. */
export function naifTreeQuery(filter: string | null | undefined): string {
  return (filter ?? '').trim().toLowerCase();
}

/**
 * The visible rows, in order: the roots, and below every open node its
 * children. With a query (case-insensitive substring, spec §14) only the
 * matches and their ancestors are shown, the ancestors held open whatever
 * `expanded` says; a match whose children do not match stays closed.
 */
export function naifTreeRows(
  index: NaifTreeIndex,
  expanded: ReadonlySet<NaifTreeId>,
  filter = '',
): NaifTreeRow[] {
  const q = naifTreeQuery(filter);
  const { entries } = index;
  const own = (n: NaifTreeNode) => entries.get(n.id)?.node === n;
  // With a query: which nodes stay, found once, bottom up.
  const keep = new Set<NaifTreeId>();
  if (q) {
    const visit = (n: NaifTreeNode): boolean => {
      if (!own(n)) return false;
      let below = false;
      for (const child of n.children ?? []) if (visit(child)) below = true;
      const entry = entries.get(n.id);
      const hit = !!entry && entry.lower.includes(q);
      if (hit || below) keep.add(n.id);
      return hit || below;
    };
    for (const root of index.roots) visit(root);
  }
  const rows: NaifTreeRow[] = [];
  const walk = (list: readonly NaifTreeNode[], depth: number, guides: readonly boolean[]) => {
    const shown = list.filter((n) => own(n) && (!q || keep.has(n.id)));
    shown.forEach((node, i) => {
      const entry = entries.get(node.id)!;
      const last = i === shown.length - 1;
      const pending = !!node.lazy && !node.children?.length;
      const branch = !!node.children?.length || pending;
      const forced = !!q && !pending && branch && node.children!.some((c) => keep.has(c.id));
      const open = q ? forced : branch && expanded.has(node.id);
      let match: [number, number] | null = null;
      if (q) {
        const at = entry.lower.indexOf(q);
        // Lower-casing can change a name's length (rare letters); then the
        // places would not line up, and the row goes without its mark.
        if (at >= 0 && entry.lower.length === node.name.length) match = [at, at + q.length];
      }
      rows.push({
        node,
        id: node.id,
        index: rows.length,
        depth,
        guides,
        last,
        cols: naifTreeGuides(depth, guides, last),
        branch,
        open,
        forced,
        setSize: shown.length,
        posInSet: i + 1,
        worst: entry.worst,
        match,
      });
      if (open && pending) {
        // Its children are asked for: one quiet line in their place.
        const at = depth + 1;
        const under = [...guides, !last];
        rows.push({
          node: { id: node.id + NAIF_TREE_WAITING, kind: 'loading', name: '' },
          id: node.id + NAIF_TREE_WAITING,
          index: rows.length,
          depth: at,
          guides: under,
          last: true,
          cols: naifTreeGuides(at, under, true),
          branch: false,
          open: false,
          forced: false,
          setSize: 1,
          posInSet: 1,
          worst: 0,
          match: null,
          waiting: true,
        });
      } else if (open) walk(node.children!, depth + 1, [...guides, !last]);
    });
  };
  walk(index.roots, 0, []);
  return rows;
}

/**
 * The rows to draw for a view `height` px tall, `top` px down the rows:
 * those in view and `overscan` more on each side, as `[start, end)`.
 */
export function naifTreeWindow(
  top: number,
  height: number,
  count: number,
  rowHeight: number,
  overscan = 8,
): { start: number; end: number } {
  if (count <= 0 || rowHeight <= 0) return { start: 0, end: 0 };
  const clamp = (n: number) => Math.min(count, Math.max(0, n));
  const first = Math.floor(top / rowHeight);
  const last = Math.ceil((top + Math.max(0, height)) / rowHeight);
  return { start: clamp(first - overscan), end: clamp(last + overscan) };
}

/**
 * The node with this id and every node above it, root first; `null` when
 * the tree does not hold it. For a breadcrumb, or to learn whether a view's
 * tree has the selected object (§18).
 */
export function naifTreePath(
  nodes: readonly NaifTreeNode[],
  id: NaifTreeId,
): NaifTreeNode[] | null {
  const trail: NaifTreeNode[] = [];
  const find = (list: readonly NaifTreeNode[]): boolean => {
    for (const node of list) {
      trail.push(node);
      if (node.id === id || find(node.children ?? [])) return true;
      trail.pop();
    }
    return false;
  };
  return find(nodes) ? trail : null;
}
