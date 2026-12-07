import { type NaifBadgeStatus } from '@akcelik/naif/badge';
import { type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import { type NaifMenuItem } from '@akcelik/naif/dropdown';
import { NaifKind } from '@akcelik/naif/glyph';
import { type NaifIconBadge, type NaifIconMode } from '@akcelik/naif/icon';

/** A node's identity: unique within one tree, the same for one object in every view (§18). */
export type NaifTreeId = string;

/**
 * Whether the object can be reached (UIStruct `StrctTreeReach`). Each step
 * draws apart from the others and from power: `unreachable` steps the row
 * back and cuts its glyph with a line, `orphaned` (its parent no longer
 * knows it) with a dashed one; `stale` (it answered, but the reading is
 * old) only steps the row back. What was last known stays: watch and
 * critical keep their marks, and a healthy state — which none of them can
 * vouch for now — is the unknown's dashed ring. `ok` draws nothing.
 */
export type NaifTreeReach = 'ok' | 'stale' | 'unreachable' | 'orphaned';

/**
 * The object's own power (UIStruct `StrctTreePower`): `off` and `suspended`
 * step the row back and put the off ring in the glyph's bottom corner.
 */
export type NaifTreePower = 'on' | 'off' | 'suspended';

/**
 * What the alarms say (UIStruct `StrctTreeHealth`): the node's state in
 * UIStruct's four words. `unknown` is never `ok`: the dashed ring.
 */
export type NaifTreeHealth = 'ok' | 'unknown' | 'warning' | 'critical';

/**
 * What the alarms under a node say, for a branch whose children are not
 * read or not shown (UIStruct `StrctTreeRollup`): it joins the worst state
 * below — the ring a closed branch shows. `unknown` is the dashed ring,
 * never a warning.
 */
export interface NaifTreeRollup {
  warning?: number;
  critical?: number;
  unknown?: number;
}

/**
 * One node of the inventory tree (spec §14; UIStruct `StrctTreeNodeData`).
 *
 * - `id` is the node's key — unique within one tree, the same for one
 *   object in every view (§18). Without one, its `label` is its key, as in
 *   UIStruct, while no other node of the tree goes by that word; a label
 *   that is repeated — two "Templates" folders under two hosts — keys
 *   each of its nodes by its path instead (`naifTreeIndex`, `keys`).
 * - `kind` is a Naif kind (`host`, `vm`, `cluster` … — the card's glyph,
 *   `NAIF_KINDS`), `'group'` — a label node such as Nodes, Storage or
 *   Networks: no glyph, the name as a LABEL, never selected — or any other
 *   icon name (`tag`, `folder`, `vhdx`, `ckpt`, `nic` …), drawn as its
 *   glyph. `icon` names the glyph outright.
 * - The node's own state is `status` (Naif's words) or `health`
 *   (UIStruct's), else the icon state `badge`: warning and critical are a
 *   filled dot, unknown (stale) a dashed ring; the others draw nothing —
 *   the normal state is neutral. `statusText` is the word a screen reader
 *   hears for it (", Degraded"); `stateLabel`, when given, is all it hears
 *   of the node's own states (`''` says nothing).
 * - `power` off or suspended, `reach` other than ok, `badge` off or paused
 *   step the name back to `text-tertiary`, and each is told apart on the
 *   glyph: off and suspended (and the badge's off and paused) put the off
 *   ring in its bottom corner, unreachable cuts it with a line, orphaned
 *   with a dashed line, stale leaves it as it is. `mode` draws the
 *   maintenance glyph. Each is said after the name, in UIStruct's order:
 *   reach, mode, power, the icon's badge, then the node's own state.
 * - A node whose reading is not current — its `reach` other than ok, or
 *   the whole tree `stale` — keeps its last known watch and critical; a
 *   healthy state (`success`, health `ok`) is the unknown's dashed ring,
 *   never healthy.
 * - `count` shows on the right while the branch is closed ("39"); `meta` is
 *   a short word on the right, always shown ("VLAN 210"); `tag` a badge.
 *   They are said after the states, in the order they are drawn — meta,
 *   tag, count — and a word the states said already is not said again.
 * - `hasChildren` with no `children` yet: a branch whose children are not
 *   read (D-5). Opening it asks for them with the tree's `(loadChildren)`,
 *   and "Loading…" stands in their place; `children: []` without
 *   `hasChildren` makes it a leaf. `loading` says they are being read.
 *   While `hasChildren` stays true the node is a branch even with
 *   `children: []`, as in UIStruct (K-69): it opens, empty, and
 *   "Loading…" stands under it only while `loading`.
 * - `active` makes the node the selected one; `expanded` opens it when the
 *   tree first meets it; `data` is the app's, handed back with the node.
 */
export interface NaifTreeNodeData {
  id?: NaifTreeId;
  label: string;
  kind?: NaifKind | 'group' | (string & {});
  icon?: string;
  status?: NaifStatus | NaifStatusExtra;
  /** UIStruct's name for {@link status}, in its own four words. */
  health?: NaifTreeHealth;
  statusText?: string;
  stateLabel?: string;
  badge?: NaifIconBadge;
  mode?: NaifIconMode;
  reach?: NaifTreeReach;
  power?: NaifTreePower;
  rollup?: NaifTreeRollup;
  active?: boolean;
  expanded?: boolean;
  children?: NaifTreeNodeData[];
  count?: number;
  meta?: string;
  tag?: { label: string; status?: NaifBadgeStatus };
  hasChildren?: boolean;
  loading?: boolean;
  data?: unknown;
}

/**
 * A node's own key: its `id`, else its `label` (UIStruct). The tree keys a
 * node so unless it has no `id` and its label is repeated in the tree;
 * then by its path (`naifTreeIndex`). `NaifTreeIndex.keys` has every
 * node's key as the tree gives it.
 */
export function naifTreeKey(node: NaifTreeNodeData): NaifTreeId {
  return node.id ?? node.label;
}

/** Between the parts of a path key: the parent's key, then the label (U+001F). */
const PATH = '\u001f';
/** Before the place of a label repeated among one parent's children (U+001E). */
const NTH = '\u001e';

/** Per index: the labels that cannot key an id-less node alone. */
const TAKEN = new WeakMap<NaifTreeIndex, ReadonlySet<string>>();
const NONE_TAKEN: ReadonlySet<string> = new Set();

/**
 * The keys of one list of siblings under `parent` (`null` for the roots).
 * A node with an `id` is its `id`; one without is its label, unless the
 * label is `taken` — repeated among the tree's id-less nodes, or some
 * node's id — and then its path: the parent's key (nothing for a root),
 * U+001F, the label, and for the second and later of that label among
 * these siblings U+001E and its place ("2", "3" …). A path does not change
 * while the labels above it stay, so a live update keeps what was open,
 * selected and active.
 */
function siblingKeys(
  list: readonly NaifTreeNodeData[],
  parent: NaifTreeId | null,
  taken: ReadonlySet<string>,
): NaifTreeId[] {
  let seen: Map<string, number> | null = null;
  return list.map((node) => {
    if (node.id != null) return node.id;
    const label = node.label;
    if (!taken.has(label)) return label;
    seen ??= new Map();
    const place = (seen.get(label) ?? 0) + 1;
    seen.set(label, place);
    return (parent ?? '') + PATH + label + (place > 1 ? NTH + place : '');
  });
}

/** The labels of id-less nodes that are repeated in the tree, or that are some node's id. */
function takenLabels(nodes: readonly NaifTreeNodeData[]): ReadonlySet<string> {
  const ids = new Set<string>();
  const labels = new Set<string>();
  const taken = new Set<string>();
  const scan = (list: readonly NaifTreeNodeData[]) => {
    for (const node of list) {
      if (node.id != null) ids.add(node.id);
      else if (labels.has(node.label)) taken.add(node.label);
      else labels.add(node.label);
      if (node.children) scan(node.children);
    }
  };
  scan(nodes);
  for (const label of labels) if (ids.has(label)) taken.add(label);
  return taken.size ? taken : NONE_TAKEN;
}

/** A node's own state: `status`, else `health`, else its icon's `badge`. */
export function naifTreeOwnState(node: NaifTreeNodeData): NaifStatus | NaifStatusExtra | undefined {
  if (node.status) return node.status;
  if (node.health && node.health !== 'ok') return node.health;
  const b = node.badge;
  return b === 'warning' || b === 'critical' || b === 'unknown' ? b : undefined;
}

/** The node steps back: off, suspended, paused, or not reached as it should be. */
export function naifTreeReceded(node: NaifTreeNodeData): boolean {
  return (
    node.power === 'off' ||
    node.power === 'suspended' ||
    (!!node.reach && node.reach !== 'ok') ||
    node.badge === 'off' ||
    node.badge === 'paused'
  );
}

/**
 * The object is not running: off or suspended, or the icon's badge says
 * off or paused (UIStruct's single slot). The glyph's bottom corner takes
 * the off ring.
 */
export function naifTreeStopped(node: NaifTreeNodeData): boolean {
  return (
    node.power === 'off' ||
    node.power === 'suspended' ||
    node.badge === 'off' ||
    node.badge === 'paused'
  );
}

/**
 * The node's own state says it is healthy: `success`, health `ok`, or the
 * icon's `success` badge. Normal draws nothing; read from an old reading,
 * it is the unknown's ring — stale data never looks healthy (§9).
 */
export function naifTreeHealthy(node: NaifTreeNodeData): boolean {
  if (node.status) return node.status === 'success';
  if (node.health) return node.health === 'ok';
  return node.badge === 'success';
}

/** A branch whose children are not read yet (D-5). */
export function naifTreePending(node: NaifTreeNodeData): boolean {
  return !!node.hasChildren && !node.children;
}

/** The function that gives a node's menu entries (UIStruct `StrctTreeNodeMenuFn`). */
export type NaifTreeNodeMenuFn = (node: NaifTreeNodeData) => NaifMenuItem[];

/** `(nodeDrop)`: the node dragged and the node it was dropped on (UIStruct `StrctTreeDropEvent`). */
export interface NaifTreeDropEvent {
  source: NaifTreeNodeData;
  target: NaifTreeNodeData;
  /** Only `'into'`: the field leaves room for before and after. */
  position: 'into';
}

/** `(dropRefused)`: a drop `canDrop` refused with a sentence (UIStruct `StrctTreeDropRefusal`). */
export interface NaifTreeDropRefusal {
  source: NaifTreeNodeData;
  target: NaifTreeNodeData;
  reason: string;
}

/** `(nodeMenuSelect)`: the node and the entry chosen in its menu (UIStruct `StrctTreeMenuEvent`). */
export interface NaifTreeMenuEvent {
  node: NaifTreeNodeData;
  item: NaifMenuItem;
}

/**
 * What a node's states are called after its name (UIStruct
 * `StrctTreeStateWords`): one object, so a tree is translated in one place.
 */
export type NaifTreeStateWords = Partial<
  Record<NaifIconBadge | NaifIconMode | NaifTreeReach | NaifTreePower | NaifTreeHealth, string>
>;

/** The library's English words for the states (UIStruct's; a warning is Watch, §9). */
export const defaultStateWords: NaifTreeStateWords = {
  maintenance: 'In maintenance',
  maintenanceEntering: 'Entering maintenance',
  critical: 'Critical',
  warning: 'Watch',
  success: 'Healthy',
  info: 'Information',
  running: 'Running',
  paused: 'Paused',
  off: 'Off',
  unreachable: 'Not reachable',
  orphaned: 'Orphaned',
  stale: 'Not current',
  unknown: 'Unknown',
  suspended: 'Suspended',
};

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

/** What a node's `rollup` says, as a severity. */
function rollupSeverity(rollup: NaifTreeRollup | undefined): NaifTreeSeverity {
  if (!rollup) return 0;
  return rollup.critical ? 3 : rollup.warning ? 2 : rollup.unknown ? 1 : 0;
}

/** What the tree knows of a node once the data has arrived. */
export interface NaifTreeEntry {
  readonly node: NaifTreeNodeData;
  /** The node above it; `null` for a root. */
  readonly parent: NaifTreeId | null;
  /** 0 for a root. */
  readonly depth: number;
  /** The name lower-cased once, when the data arrived — the filter reads this (spec §14, mandatory). */
  readonly lower: string;
  /**
   * The worst state anywhere below the node — its children's and its
   * `rollup`'s: the ring a closed branch shows (spec §14, mandatory).
   */
  readonly worst: NaifTreeSeverity;
  /**
   * How many below are in trouble — watch or critical — and how many are not
   * known: the numbers a closed branch says of what it hides ("3 issues
   * inside"). A node's `rollup` and its children tell of the same objects,
   * so each number is the larger of the two, never their sum.
   */
  readonly issues: number;
  readonly unknowns: number;
}

/** The tree's data, read once per change of `nodes` — never per render. */
export interface NaifTreeIndex {
  readonly roots: readonly NaifTreeNodeData[];
  readonly entries: ReadonlyMap<NaifTreeId, NaifTreeEntry>;
  /**
   * Each node's key as the tree gives it: its `id`; else its label while
   * no other node goes by it; else its path — the parent's key, U+001F,
   * the label, and after the second and later of a label repeated among
   * one parent's children U+001E and its place.
   */
  readonly keys: ReadonlyMap<NaifTreeNodeData, NaifTreeId>;
  /**
   * Keys met more than once — an `id` given twice. Only the first is drawn;
   * ids must be unique within a tree. (A node without one never repeats:
   * a repeated label keys it by its path.)
   */
  readonly duplicates: readonly NaifTreeId[];
  /** The nodes that say `expanded`: open until the user closes them. */
  readonly expanded: ReadonlySet<NaifTreeId>;
  /** The first node that says `active`, or `null`. */
  readonly active: NaifTreeId | null;
}

/**
 * Index the nodes: parents, depths, the lower-cased names and the rollup —
 * the worst state in each subtree and how many are in trouble or not known
 * there. Runs when the data changes.
 */
export function naifTreeIndex(nodes: readonly NaifTreeNodeData[]): NaifTreeIndex {
  const entries = new Map<NaifTreeId, NaifTreeEntry>();
  const keys = new Map<NaifTreeNodeData, NaifTreeId>();
  const duplicates: NaifTreeId[] = [];
  const expanded = new Set<NaifTreeId>();
  const taken = takenLabels(nodes);
  let active: NaifTreeId | null = null;
  const visit = (
    node: NaifTreeNodeData,
    key: NaifTreeId,
    parent: NaifTreeId | null,
    depth: number,
  ): NaifTreeEntry | null => {
    if (entries.has(key)) {
      duplicates.push(key);
      return null;
    }
    if (!keys.has(node)) keys.set(node, key);
    // Held in place first, so a child that repeats an ancestor's key is caught.
    const entry = {
      node,
      parent,
      depth,
      lower: node.label.toLowerCase(),
      worst: 0 as NaifTreeSeverity,
      issues: 0,
      unknowns: 0,
    };
    entries.set(key, entry);
    if (node.expanded) expanded.add(key);
    if (node.active && active === null) active = key;
    let worst: number = rollupSeverity(node.rollup);
    let issues = 0;
    let unknowns = 0;
    const children = node.children ?? [];
    const under = siblingKeys(children, key, taken);
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const below = visit(child, under[i], key, depth + 1);
      const own = naifTreeSeverity(naifTreeOwnState(child));
      worst = Math.max(worst, own, below?.worst ?? 0);
      issues += (own >= 2 ? 1 : 0) + (below?.issues ?? 0);
      unknowns += (own === 1 ? 1 : 0) + (below?.unknowns ?? 0);
    }
    const rollup = node.rollup;
    entry.worst = worst as NaifTreeSeverity;
    entry.issues = Math.max(issues, (rollup?.warning ?? 0) + (rollup?.critical ?? 0));
    entry.unknowns = Math.max(unknowns, rollup?.unknown ?? 0);
    return entry;
  };
  const rootKeys = siblingKeys(nodes, null, taken);
  for (let i = 0; i < nodes.length; i++) visit(nodes[i], rootKeys[i], null, 0);
  const index: NaifTreeIndex = { roots: nodes, entries, keys, duplicates, expanded, active };
  TAKEN.set(index, taken);
  return index;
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
  readonly node: NaifTreeNodeData;
  /** The node's key, as the index gives it (`NaifTreeIndex.keys`). */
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
  /** The "Loading…" line under an open branch whose children are being read. */
  readonly waiting?: boolean;
}

/** The key of a waiting line: its branch's key and this. */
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
  const taken = TAKEN.get(index) ?? NONE_TAKEN;
  // A node is drawn where the index met it under its key: a repeated id is drawn once.
  const own = (n: NaifTreeNodeData, key: NaifTreeId) => entries.get(key)?.node === n;
  // With a query: which nodes stay, found once, bottom up.
  const keep = new Set<NaifTreeId>();
  if (q) {
    const visit = (n: NaifTreeNodeData, key: NaifTreeId): boolean => {
      if (!own(n, key)) return false;
      let below = false;
      const children = n.children ?? [];
      const under = siblingKeys(children, key, taken);
      for (let i = 0; i < children.length; i++) if (visit(children[i], under[i])) below = true;
      const entry = entries.get(key);
      const hit = !!entry && entry.lower.includes(q);
      if (hit || below) keep.add(key);
      return hit || below;
    };
    const rootKeys = siblingKeys(index.roots, null, taken);
    index.roots.forEach((root, i) => visit(root, rootKeys[i]));
  }
  const rows: NaifTreeRow[] = [];
  const walk = (
    list: readonly NaifTreeNodeData[],
    depth: number,
    guides: readonly boolean[],
    parent: NaifTreeId | null,
  ) => {
    const keys = siblingKeys(list, parent, taken);
    const shown: { node: NaifTreeNodeData; id: NaifTreeId }[] = [];
    list.forEach((node, i) => {
      const id = keys[i];
      if (own(node, id) && (!q || keep.has(id))) shown.push({ node, id });
    });
    shown.forEach(({ node, id }, i) => {
      const entry = entries.get(id)!;
      const last = i === shown.length - 1;
      const pending = naifTreePending(node);
      const branch = !!node.children?.length || !!node.hasChildren;
      const forced =
        !!q &&
        !pending &&
        branch &&
        siblingKeys(node.children!, id, taken).some((key) => keep.has(key));
      const open = q ? forced : branch && expanded.has(id);
      let match: [number, number] | null = null;
      if (q) {
        const at = entry.lower.indexOf(q);
        // Lower-casing can change a name's length (rare letters); then the
        // places would not line up, and the row goes without its mark.
        if (at >= 0 && entry.lower.length === node.label.length) match = [at, at + q.length];
      }
      rows.push({
        node,
        id,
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
      if (open && (pending || (node.loading && !node.children?.length))) {
        // Its children are asked for: one quiet line in their place.
        const at = depth + 1;
        const under = [...guides, !last];
        rows.push({
          node: { id: id + NAIF_TREE_WAITING, kind: 'loading', label: '' },
          id: id + NAIF_TREE_WAITING,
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
      } else if (open) walk(node.children!, depth + 1, [...guides, !last], id);
    });
  };
  walk(index.roots, 0, [], null);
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
 * The node with this key and every node above it, root first; `null` when
 * the tree does not hold it. For a breadcrumb, or to learn whether a view's
 * tree has the selected object (§18).
 */
export function naifTreePath(
  nodes: readonly NaifTreeNodeData[],
  id: NaifTreeId,
): NaifTreeNodeData[] | null {
  // The keys are the tree's own (`naifTreeIndex`): a path key finds its node.
  const taken = takenLabels(nodes);
  const trail: NaifTreeNodeData[] = [];
  const find = (list: readonly NaifTreeNodeData[], parent: NaifTreeId | null): boolean => {
    const keys = siblingKeys(list, parent, taken);
    for (let i = 0; i < list.length; i++) {
      trail.push(list[i]);
      if (keys[i] === id || find(list[i].children ?? [], keys[i])) return true;
      trail.pop();
    }
    return false;
  };
  return find(nodes, null) ? trail : null;
}
