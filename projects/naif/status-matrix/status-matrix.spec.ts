import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifStatusMatrix,
  type NaifMatrixAxis,
  type NaifMatrixCell,
  type NaifMatrixCellEvent,
  type NaifMatrixCellRef,
  type NaifMatrixRollup,
} from './status-matrix';

const ROWS: NaifMatrixAxis[] = [
  { id: 'H4', label: 'Jumbo frames', hint: 'MTU 9014' },
  { id: 'H9', label: 'Priority flow control' },
  { id: 'x', code: '', label: 'No code' },
];
const COLS: NaifMatrixAxis[] = [
  { id: 'n1', label: 'N01' },
  { id: 'n2', label: 'N02' },
  { id: 'cl', label: 'Cluster', kind: 'summary' },
];
const CELLS: NaifMatrixCell[] = [
  { row: 'H4', col: 'n1', state: 'ok' },
  { row: 'H4', col: 'n2', state: 'unjudged' },
  { row: 'H9', col: 'n1', state: 'ok' },
  { row: 'H9', col: 'n2', state: 'critical', detail: 'PFC 3 ≠ 4' },
  { row: 'x', col: 'n1', state: 'info' },
];

@Component({
  imports: [NaifStatusMatrix],
  template: `
    <naif-status-matrix
      class="grid"
      label="Checks"
      rowHeading="Check"
      [rows]="rows()"
      [cols]="cols"
      [cells]="cells"
      [rollup]="rollup()"
      [navigable]="navigable()"
      [legend]="true"
      [(selected)]="selected"
      (cellActivate)="events.push($event)"
    />
    <naif-status-matrix class="empty" [rows]="[]" [cols]="cols" />
  `,
})
class Host {
  rows = signal(ROWS);
  cols = COLS;
  cells = CELLS;
  rollup = signal<NaifMatrixRollup>('none');
  navigable = signal(true);
  selected = signal<NaifMatrixCellRef | null>(null);
  events: NaifMatrixCellEvent[] = [];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const m = el.querySelector('naif-status-matrix.grid') as HTMLElement;
  const cell = (row: string, col: string) =>
    m.querySelector(`[data-matrix-cell="${row}/${col}"]`) as HTMLElement;
  const said = (row: string, col: string) =>
    cell(row, col).querySelector('.naif-status-matrix__said')?.textContent?.trim();
  const key = (target: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));
    fixture.detectChanges();
  };
  return { fixture, el, m, cell, said, key, host: fixture.componentInstance };
}

describe('NaifStatusMatrix', () => {
  it('draws a mark per cell, shaped by its state, and the default for a missing pair', () => {
    const { cell } = setup();
    const mark = (r: string, c: string) =>
      cell(r, c).querySelector('.naif-status-matrix__mark') as HTMLElement;
    expect(mark('H4', 'n1').classList).toContain('naif-status-matrix__mark--ok');
    expect(mark('x', 'n1').classList).toContain('naif-status-matrix__mark--info');
    expect(mark('H4', 'n1').querySelector('naif-icon')).not.toBeNull();
    expect(mark('H4', 'n2').classList).toContain('naif-status-matrix__mark--unjudged');
    // No cell declared: off-subject, an empty box with no glyph.
    expect(mark('x', 'n2').classList).toContain('naif-status-matrix__mark--off-subject');
    expect(mark('x', 'n2').querySelector('naif-icon')).toBeNull();
    expect(mark('H4', 'n1').getAttribute('aria-hidden')).toBe('true');
  });

  it('says each cell’s sentence: row, column, state and the reading', () => {
    const { said } = setup();
    expect(said('H9', 'n2')).toBe('H9 Priority flow control, N02: critical — PFC 3 ≠ 4');
    expect(said('H4', 'n1')).toBe('H4 Jumbo frames, N01: passed');
    // An empty code prints nothing, and says nothing.
    expect(said('x', 'n1')).toBe('No code, N01: note');
    expect(said('H4', 'cl')).toBe('H4 Jumbo frames, Cluster (summary): not on this subject');
  });

  it('names the grid with its counts and what needs a look', () => {
    const { m } = setup();
    expect(m.querySelector('table')?.getAttribute('aria-label')).toBe(
      'Checks. 3 checks across 3 subjects: 1 critical, 1 not judged',
    );
  });

  it('counts a watch among what needs a look, in the English word', () => {
    const f = TestBed.createComponent(NaifStatusMatrix);
    f.componentRef.setInput('rows', ROWS.slice(0, 1));
    f.componentRef.setInput('cols', COLS.slice(0, 1));
    f.componentRef.setInput('cells', [{ row: 'H4', col: 'n1', state: 'watch' }]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('table')?.getAttribute('aria-label')).toBe(
      '1 checks across 1 subjects: 1 warning',
    );
    expect(el.querySelector('.naif-status-matrix__mark--watch')).not.toBeNull();
  });

  it('rolls up the worst of each line, unjudged above a pass', () => {
    const { fixture, host, cell, said } = setup();
    host.rollup.set('both');
    fixture.detectChanges();
    const worst = (r: string, c: string) =>
      cell(r, c).querySelector('.naif-status-matrix__mark')?.className ?? '';
    expect(worst('__naif_rollup__', 'n2')).toContain('--critical');
    expect(worst('__naif_rollup__', 'n1')).toContain('--info');
    expect(worst('H4', '__naif_rollup__')).toContain('--unjudged');
    expect(worst('__naif_rollup__', '__naif_rollup__')).toContain('--critical');
    expect(said('H4', '__naif_rollup__')).toBe('H4 Jumbo frames, Worst of the row: not judged');
  });

  it('keeps one tab stop and walks the cells with the keys', () => {
    const { m, cell, key } = setup();
    expect(m.querySelector('table')?.getAttribute('role')).toBe('grid');
    expect(m.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(cell('H4', 'n1').getAttribute('tabindex')).toBe('0');
    key(cell('H4', 'n1'), 'ArrowRight');
    expect(document.activeElement).toBe(cell('H4', 'n2'));
    key(cell('H4', 'n2'), 'ArrowDown');
    expect(document.activeElement).toBe(cell('H9', 'n2'));
    key(cell('H9', 'n2'), 'End');
    expect(document.activeElement).toBe(cell('H9', 'cl'));
    key(cell('H9', 'cl'), 'Home', { ctrlKey: true });
    expect(document.activeElement).toBe(cell('H4', 'n1'));
    key(cell('H4', 'n1'), 'End', { ctrlKey: true });
    expect(document.activeElement).toBe(cell('x', 'cl'));
    expect(cell('x', 'cl').getAttribute('tabindex')).toBe('0');
  });

  it('picks a cell with Enter or a click, lets it go again, and says which', () => {
    const { fixture, host, cell, key } = setup();
    key(cell('H9', 'n2'), 'Enter');
    expect(host.selected()).toEqual({ row: 'H9', col: 'n2' });
    expect(cell('H9', 'n2').getAttribute('aria-selected')).toBe('true');
    expect(cell('H9', 'n2').classList).toContain('naif-status-matrix__cell--picked');
    expect(host.events[0].state).toBe('critical');
    expect(host.events[0].cell?.detail).toBe('PFC 3 ≠ 4');
    cell('H9', 'n2').click();
    fixture.detectChanges();
    expect(host.selected()).toBeNull();
  });

  it('is a plain table, with no tab stops, when it is only read', () => {
    const { fixture, host, m, cell } = setup();
    host.navigable.set(false);
    fixture.detectChanges();
    expect(m.querySelector('table')?.hasAttribute('role')).toBe(false);
    expect(m.querySelector('[tabindex]')).toBeNull();
    cell('H4', 'n1').click();
    expect(host.events).toEqual([]);
  });

  it('names every state the data uses, worst first, in the legend', () => {
    const { m } = setup();
    const keys = [...m.querySelectorAll('.naif-status-matrix__key')].map((k) =>
      k.textContent?.trim(),
    );
    expect(keys).toEqual(['critical', 'not judged', 'note', 'passed', 'not on this subject']);
  });

  it('says there is nothing to show in the grid’s place', () => {
    const { el } = setup();
    const empty = el.querySelector('naif-status-matrix.empty') as HTMLElement;
    expect(empty.querySelector('table')).toBeNull();
    expect(empty.querySelector('naif-state')?.textContent).toContain('No checks to show.');
  });
});
