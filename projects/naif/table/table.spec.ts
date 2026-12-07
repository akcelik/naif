import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTable, NaifCellDef, type NaifColumn, type NaifRow } from './table';

const COLUMNS: NaifColumn[] = [
  { key: 'name', label: 'Host' },
  { key: 'vms', label: 'VMs' },
  { key: 'state', label: 'State', align: 'center' },
  { key: 'note', label: 'Note', width: '30%' },
];

const ROWS: NaifRow[] = [
  { name: 'HV-DC2-N01', vms: 1824, state: 'Up', note: null },
  { name: 'HV-DC2-N02', vms: 22, state: 'Paused', note: 'draining' },
];

@Component({
  imports: [NaifTable, NaifCellDef],
  template: `
    <naif-table
      class="hosts"
      label="Hosts"
      [columns]="columns"
      [rows]="rows()"
      [hover]="hover()"
      [loading]="loading()"
      [rowState]="rowState"
    >
      <ng-template naifCell="state" let-row let-value="value">
        <b class="custom">{{ value }} · {{ row['name'] }}</b>
      </ng-template>
    </naif-table>
    <naif-table class="empty" [columns]="columns" [rows]="[]" emptyText="No hosts here." />
    <naif-table class="loading" [columns]="columns" [rows]="[]" loading />
  `,
})
class Host {
  columns = COLUMNS;
  rows = signal(ROWS);
  hover = signal(false);
  loading = signal(false);
  rowState = (_r: NaifRow, i: number) => (i === 1 ? 'hover' : null);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const table = (name: string) => el.querySelector(`naif-table.${name}`) as HTMLElement;
  return { fixture, el, table, host: fixture.componentInstance };
}

describe('NaifTable', () => {
  it('draws the head and the rows, the first cell the row’s header', () => {
    const { table } = setup();
    const t = table('hosts');
    const heads = [...t.querySelectorAll('thead th')].map((th) => th.textContent?.trim());
    expect(heads).toEqual(['Host', 'VMs', 'State', 'Note']);
    expect(t.querySelectorAll('thead th[scope="col"]').length).toBe(4);
    const first = t.querySelector('tbody tr th[scope="row"]');
    expect(first?.textContent?.trim()).toBe('HV-DC2-N01');
    expect(first?.querySelector('bdi')?.textContent, 'data, in its own direction (K-58)').toBe(
      'HV-DC2-N01',
    );
    expect(t.querySelector('table')?.getAttribute('aria-label')).toBe('Hosts');
  });

  it('writes numbers through Intl and aligns a column of numbers to the end', () => {
    const { table } = setup();
    const cells = table('hosts').querySelectorAll('tbody tr:first-child > *');
    expect(cells[1].textContent?.trim()).toBe(new Intl.NumberFormat('en-US').format(1824));
    expect(cells[1].classList).toContain('naif-datagrid__end');
    expect(cells[0].classList).not.toContain('naif-datagrid__end');
    expect(cells[2].classList).toContain('naif-table__center');
  });

  it('says an empty value as a quiet dash and keeps the column’s width', () => {
    const { table } = setup();
    const note = table('hosts').querySelector('tbody tr:first-child > :nth-child(4)');
    expect(note?.querySelector('.naif-datagrid__empty')?.textContent).toBe('—');
    const cols = table('hosts').querySelectorAll('col');
    expect((cols[3] as HTMLElement).style.width).toBe('30%');
  });

  it('draws a column’s own cell with the row and the value', () => {
    const { table } = setup();
    expect(table('hosts').querySelector('.custom')?.textContent).toBe('Up · HV-DC2-N01');
  });

  it('gives the hover tone only when asked, and holds a row’s state for the docs', () => {
    const { fixture, table, host } = setup();
    expect(table('hosts').querySelector('tbody tr.naif-datagrid__row')).toBeNull();
    host.hover.set(true);
    fixture.detectChanges();
    expect(table('hosts').querySelectorAll('tbody tr.naif-datagrid__row').length).toBe(2);
    const rows = table('hosts').querySelectorAll('tbody tr');
    expect(rows[1].getAttribute('data-naif-state')).toBe('hover');
    expect(rows[0].hasAttribute('data-naif-state')).toBe(false);
  });

  it('says it is empty, or loading, in the rows’ place', () => {
    const { table } = setup();
    expect(table('empty').querySelector('naif-empty-state')?.textContent).toContain(
      'No hosts here.',
    );
    expect(table('empty').querySelector('tbody')).toBeNull();
    expect(table('loading').querySelector('naif-empty-state')).not.toBeNull();
    expect(table('loading').querySelector('table')?.getAttribute('aria-busy')).toBe('true');
  });

  it('an empty emptyText says nothing, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifTable);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('rows', []);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-empty-state')?.textContent, 'unset: the words').toContain(
      'No data',
    );
    fixture.componentRef.setInput('emptyText', '');
    fixture.detectChanges();
    expect(el.querySelector('naif-empty-state')).toBeNull();
  });

  it('keeps the rows while it reloads', () => {
    const { fixture, table, host } = setup();
    host.loading.set(true);
    fixture.detectChanges();
    expect(table('hosts').querySelectorAll('tbody tr').length).toBe(2);
    expect(table('hosts').querySelector('naif-empty-state')).toBeNull();
  });

  it('is named "Table" when it has no label of its own', () => {
    const { table } = setup();
    expect(table('empty').querySelector('table')?.getAttribute('aria-label')).toBe('Table');
  });
});
