/*
 * Public API of @akcelik/naif/datagrid. The steps the grid runs on the
 * client (read a value, compare, keep the order, cut into pages and groups)
 * are its own; `naifDatagridSort` and `naifCapacity` are for a page that
 * sorts or writes a size the way the grid does (K-35).
 */
export {
  type NaifDatagridId,
  type NaifDatagridTone,
  type NaifDatagridSortDir,
  type NaifDatagridSort,
  type NaifDatagridValue,
  type NaifDatagridColumn,
  type NaifDatagridFilter,
  type NaifDatagridBulkAction,
  type NaifDatagridBulkEvent,
  type NaifDatagridQuery,
  type NaifDatagridGroup,
  type NaifDatagridMode,
  NAIF_DATAGRID_CLIENT_LIMIT,
  naifDatagridSort,
  naifCapacity,
} from './datagrid-model';
export {
  type NaifDatagridText,
  NAIF_DATAGRID_TEXT_EN,
  NAIF_DATAGRID_TEXT,
  provideNaifDatagridText,
  naifDatagridStateText as ɵnaifDatagridStateText,
} from './datagrid-text';
export * from './datagrid-slots';
export * from './datagrid';
