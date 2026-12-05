/*
 * Public API of @akcelik/naif/datagrid. The steps the grid runs on the
 * client (read a value, compare, keep the order, cut into pages and groups)
 * are its own; `naifDatagridSort` and `naifCapacity` are for a page that
 * sorts or writes a size the way the grid does (K-35). UIStruct's
 * `strct-datagrid` API under the Naif prefix (K-61).
 */
export {
  type NaifDatagridId,
  type NaifRowId,
  type NaifDatagridStatus,
  type NaifDatagridSortDir,
  type NaifDatagridSort,
  type NaifDatagridValue,
  type NaifDatagridColumn,
  type NaifDatagridFilters,
  type NaifDatagridSelection,
  type NaifDatagridPaging,
  type NaifDatagridPane,
  type NaifDatagridVirtual,
  type NaifDatagridGrouping,
  type NaifDatagridFiltering,
  type NaifDatagridState,
  type NaifDatagridLazyState,
  type NaifDatagridGroup,
  type NaifDatagridColumnState,
  type NaifDatagridCellEdit,
  type NaifDatagridDefaults,
  NAIF_DATAGRID_DEFAULTS,
  provideNaifDatagridDefaults,
  type NaifDatagridScope,
  type NaifDatagridBulkAction,
  type NaifDatagridBulkEvent,
  type NaifDatagridSection,
  NAIF_DATAGRID_CLIENT_LIMIT,
  naifDatagridSort,
  naifCapacity,
} from './datagrid-model';
export {
  type NaifDatagridLabels,
  type NaifDatagridText,
  NAIF_DATAGRID_TEXT_EN,
  NAIF_DATAGRID_TEXT,
  provideNaifDatagridText,
  naifDatagridStateText as ɵnaifDatagridStateText,
} from './datagrid-text';
export * from './datagrid-slots';
export * from './datagrid';
