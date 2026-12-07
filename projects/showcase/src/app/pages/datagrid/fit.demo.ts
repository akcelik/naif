import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  NaifDatagrid,
  NaifDatagridColumn,
  NaifDatagridDefaults,
  provideNaifDatagridDefaults,
} from '@akcelik/naif';

interface Cluster {
  id: string;
  name: string;
  hosts: number;
  vms: number;
  cpu: number;
  memory: number;
  event: string;
}

/** Five columns that ask for 730 px between them, and a sixth that asks for none. */
const COLUMNS: NaifDatagridColumn<Cluster>[] = [
  { key: 'name', label: 'Cluster', width: '200px', mono: true },
  { key: 'hosts', label: 'Hosts', width: '120px', numeric: true },
  { key: 'vms', label: 'Running VMs', width: '140px', numeric: true },
  { key: 'cpu', label: 'CPU used', width: '130px', numeric: true, unit: '%' },
  { key: 'memory', label: 'Memory used', width: '140px', numeric: true, unit: '%' },
  { key: 'event', label: 'Last event' },
];

const CLUSTERS: Cluster[] = [
  {
    id: 'cl1',
    name: 'DC2.TnD.CL.01',
    hosts: 4,
    vms: 118,
    cpu: 61,
    memory: 74,
    event: 'Live migration of SQL-PRD-02 to HV-DC2-N03 finished.',
  },
  {
    id: 'cl2',
    name: 'DC2.Prd.CL.02',
    hosts: 3,
    vms: 96,
    cpu: 72,
    memory: 88,
    event: 'Patching paused: HV-DC2-N07 did not leave maintenance.',
  },
  {
    id: 'cl3',
    name: 'DC1.Dev.CL.01',
    hosts: 2,
    vms: 24,
    cpu: 18,
    memory: 39,
    event: 'Checkpoint of BUILD-11 created.',
  },
];

/**
 * One clusters table under an app's datagrid defaults (K-78): the provider
 * is the page's, so the figure sets it on a host of its own.
 */
@Component({
  selector: 'app-fit-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NaifDatagrid],
  template: `<naif-datagrid
    [ariaLabel]="label()"
    noun="clusters"
    dense
    [columns]="columns"
    [rows]="rows"
    rowId="id"
  />`,
})
export class FitGrid {
  readonly label = input.required<string>();
  protected readonly columns = COLUMNS;
  protected readonly rows = CLUSTERS;
}

const FITTED: NaifDatagridDefaults = { fit: 'sheet', wrap: 'unless-single-line' };

/** The same table, the app fitting its tables to their sheet and wrapping their values. */
@Component({
  selector: 'app-fit-grid-fitted',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FitGrid],
  providers: [provideNaifDatagridDefaults(FITTED)],
  template: `<app-fit-grid [label]="label()" />`,
})
export class FitGridFitted {
  readonly label = input.required<string>();
}
