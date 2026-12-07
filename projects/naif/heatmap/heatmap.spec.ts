import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifHeatmap, type NaifHeatmapCell, type NaifHeatmapStatus } from './heatmap';
import type { NaifThresholds } from '@akcelik/naif/core';

const DATA: NaifHeatmapCell[] = [
  { row: 'n1', col: '00', value: 0 },
  { row: 'n1', col: '01', value: 10 },
  { row: 'n1', col: '02', value: 40 },
  { row: 'n1', col: '03', value: 60 },
  { row: 'n2', col: '00', value: 79 },
  { row: 'n2', col: '01', value: 85 },
  { row: 'n2', col: '02', value: 95 },
  // n2 × 03 has no data.
];

@Component({
  imports: [NaifHeatmap],
  template: `
    <naif-heatmap
      class="map"
      ariaLabel="CPU"
      [data]="data()"
      [max]="100"
      [thresholds]="thresholds()"
      [status]="status()"
      [colLabelEvery]="2"
      [colLabel]="label"
      [valueFormat]="words"
    />
    <naif-heatmap class="empty" [data]="[]" emptyText="Nothing measured." />
  `,
})
class Host {
  data = signal(DATA);
  thresholds = signal<NaifThresholds | null>({ warning: 80, critical: 90 });
  status = signal<NaifHeatmapStatus>('accent');
  label = (col: string) => `${col}:00`;
  words = (v: number, row: string, col: string) => `${row} · ${col}:00 — ${v}%`;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const map = el.querySelector('naif-heatmap.map') as HTMLElement;
  const plot = () => map.querySelector('.naif-heatmap__plot') as HTMLElement;
  const cells = () => [...map.querySelectorAll<HTMLElement>('.naif-heatmap__cell')];
  const tone = (i: number) =>
    [...cells()[i].classList].find((c) => /naif-heatmap__cell--(?!active)/.test(c))!;
  const key = (k: string, init: KeyboardEventInit = {}) => {
    plot().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));
    fixture.detectChanges();
  };
  const said = () => map.querySelector('.naif-heatmap__said')?.textContent?.trim();
  return { fixture, el, map, plot, cells, tone, key, said, host: fixture.componentInstance };
}

describe('NaifHeatmap', () => {
  it('lays a cell for every row and column, missing ones included, left to right', () => {
    const { cells, plot, map } = setup();
    expect(cells().length).toBe(8);
    expect(plot().getAttribute('dir')).toBe('ltr');
    const rows = [...map.querySelectorAll('.naif-heatmap__label--row')].map((l) => l.textContent);
    expect(rows).toEqual(['n1', 'n2']);
    const cols = [...map.querySelectorAll('.naif-heatmap__label--col')].map((l) => l.textContent);
    expect(cols).toEqual(['00:00', '02:00']);
  });

  it('shows a value by a neutral step, and a state’s colour only past a threshold', () => {
    const { tone } = setup();
    expect(tone(0)).toBe('naif-heatmap__cell--zero');
    // Under the warning threshold (80): steps of the neutral.
    expect(tone(1)).toBe('naif-heatmap__cell--l1');
    expect(tone(2)).toBe('naif-heatmap__cell--l2');
    expect(tone(3)).toBe('naif-heatmap__cell--l3');
    expect(tone(4)).toBe('naif-heatmap__cell--l4');
    expect(tone(5)).toBe('naif-heatmap__cell--warning');
    expect(tone(6)).toBe('naif-heatmap__cell--critical');
    // No data: an empty box, never a quiet value.
    expect(tone(7)).toBe('naif-heatmap__cell--none');
  });

  it('gives the top step the status’s colour without thresholds, never the accent’s', () => {
    const { fixture, host, tone, map } = setup();
    host.thresholds.set(null);
    fixture.detectChanges();
    expect(tone(6)).toBe('naif-heatmap__cell--l4');
    host.status.set('warning');
    fixture.detectChanges();
    expect(tone(6)).toBe('naif-heatmap__cell--warning');
    host.status.set('critical');
    fixture.detectChanges();
    expect(map.classList).toContain('naif-heatmap--critical');
    expect(tone(6)).toBe('naif-heatmap__cell--l4');
  });

  it('takes a value equal to a threshold as not past it (K-20)', () => {
    const { fixture, host, tone } = setup();
    host.data.set([
      { row: 'n1', col: '00', value: 80 },
      { row: 'n1', col: '01', value: 90 },
    ]);
    fixture.detectChanges();
    expect(tone(0)).not.toBe('naif-heatmap__cell--warning');
    expect(tone(1)).toBe('naif-heatmap__cell--warning');
  });

  it('is an image named by its summary, with the counts past each threshold', () => {
    const { plot } = setup();
    expect(plot().getAttribute('role')).toBe('img');
    expect(plot().getAttribute('aria-label')).toBe(
      'CPU, 2 rows by 4 columns. Min 0, max 100. 1 above 90. 2 above 80',
    );
  });

  it('walks the cells with the keys and says each politely', () => {
    const { plot, key, said, cells } = setup();
    expect(plot().getAttribute('tabindex')).toBe('0');
    key('ArrowRight');
    expect(said()).toBe('n1 · 00:00 — 0%');
    key('ArrowRight');
    expect(said()).toBe('n1 · 01:00 — 10%');
    expect(cells()[1].classList).toContain('naif-heatmap__cell--active');
    key('ArrowDown');
    expect(said()).toBe('n2 · 01:00 — 85%');
    key('End');
    expect(said()).toBe('n2 × 03: No data');
    key('Home', { ctrlKey: true });
    expect(said()).toBe('n1 · 00:00 — 0%');
    key('Escape');
    expect(said()).toBe('');
    expect(cells().some((c) => c.classList.contains('naif-heatmap__cell--active'))).toBe(false);
  });

  it('says there is no data in the map’s place', () => {
    const { el } = setup();
    const empty = el.querySelector('naif-heatmap.empty') as HTMLElement;
    expect(empty.querySelector('.naif-heatmap__plot')).toBeNull();
    expect(empty.querySelector('naif-empty-state')?.textContent).toContain('Nothing measured.');
  });

  it('an empty emptyText says nothing, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifHeatmap);
    fixture.componentRef.setInput('data', []);
    fixture.componentRef.setInput('emptyText', '');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-empty-state')).toBeNull();
    expect(el.querySelector('.naif-heatmap__plot')).toBeNull();
  });
});
