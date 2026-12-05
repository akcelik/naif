/*
 * Public API of @akcelik/naif/tree. The pure steps of K-19 — index, rows,
 * guides, window, path — are a page's to call; the rest is the tree's own
 * (K-35).
 */
export {
  type NaifTreeId,
  type NaifTreeNodeData,
  type NaifTreeReach,
  type NaifTreePower,
  type NaifTreeHealth,
  type NaifTreeRollup,
  type NaifIconBadge,
  type NaifIconMode,
  type NaifTreeNodeMenuFn,
  type NaifTreeDropEvent,
  type NaifTreeDropRefusal,
  type NaifTreeMenuEvent,
  type NaifTreeStateWords,
  defaultStateWords,
  naifTreeKey,
  type NaifTreeSeverity,
  type NaifTreeEntry,
  type NaifTreeIndex,
  naifTreeIndex,
  type NaifTreeGuide,
  naifTreeGuides,
  type NaifTreeRow,
  naifTreeRows,
  naifTreeWindow,
  naifTreePath,
} from './tree-model';
export {
  type NaifTreeText,
  NAIF_TREE_TEXT_EN,
  NAIF_TREE_TEXT,
  provideNaifTreeText,
} from './tree-text';
export * from './tree';
export { type NaifTreeRowActionContext, NaifTreeRowAction, NaifTreeRowMenu } from './tree-slots';
export * from './tree-panel';
