/**
 * The table every list of data sits in (spec §12), shared by the datagrid
 * and the simple table (K-53): cells on `--nf-grid-cell-y` and
 * `--nf-type-cell`, 16 px from the frame and 14 between; the head on the
 * band, its words a LABEL, the frame's tone under it; the rows on `line-row`,
 * none under the last; the hover tone; mono for names of machines, the unit
 * and the empty dash quieter, a second line under the value.
 *
 * Written once, in the datagrid's classes (`naif-datagrid__table`,
 * `__head`, `__row`, `__end`, `__mono`, `__unit`, `__empty`, `__sub`,
 * `__sr`): the simple table draws its cells with the same classes, so the
 * two read the same and neither keeps a copy. A literal, so a component's
 * `styles` can hold it across entry points.
 */
export const NAIF_TABLE_STYLES = `
    .naif-datagrid__sr {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      border: 0;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .naif-datagrid__table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
    }
    .naif-datagrid__table :is(th, td) {
      padding: var(--nf-grid-cell-y) 14px;
      text-align: start;
      white-space: nowrap;
    }
    .naif-datagrid__table :is(th, td):first-child {
      padding-inline-start: 16px;
    }
    .naif-datagrid__table :is(th, td):last-child {
      padding-inline-end: 16px;
    }
    /* The header, on the band; its lower edge is the frame's tone. */
    .naif-datagrid__table thead :is(th, td) {
      padding-block: 9px;
      background: var(--nf-surface-band);
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      vertical-align: bottom;
      color: var(--nf-text-secondary);
    }
    .naif-datagrid__head > * {
      border-bottom: 1px solid var(--nf-line-frame);
    }
    .naif-datagrid__table .naif-datagrid__end {
      text-align: end;
    }
    /* The body: line-row under each row, none under the last — the frame
       or the footer closes it. */
    .naif-datagrid__table tbody :is(th, td) {
      border-bottom: 1px solid var(--nf-line-row);
      font: var(--nf-type-cell);
      vertical-align: middle;
    }
    .naif-datagrid__table tbody:last-of-type > tr:last-child > * {
      border-bottom: 0;
    }
    .naif-datagrid__row:is(:hover, [data-naif-state~='hover']) > * {
      background: var(--nf-surface-hover);
    }
    /* Cells: mono for names of machines, the unit quieter, the sub-line
       under the name, a quiet dash for nothing. */
    .naif-datagrid__table .naif-datagrid__mono {
      font: var(--nf-type-mono);
    }
    .naif-datagrid__unit,
    .naif-datagrid__empty {
      color: var(--nf-text-tertiary);
      font-weight: 400;
    }
    .naif-datagrid__empty {
      font-family: var(--nf-font-sans);
    }
    .naif-datagrid__sub {
      display: block;
      font: var(--nf-type-small);
      color: var(--nf-text-tertiary);
    }
`;
