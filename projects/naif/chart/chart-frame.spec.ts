import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifBarRanking } from './bar-ranking';
import { NaifChartFrame } from './chart-frame';

@Component({
  imports: [NaifChartFrame],
  template: `<naif-chart-frame
    title="Requests"
    [level]="level()"
    [flush]="flush()"
    [(table)]="table"
    [columns]="columns"
    [rows]="rows"
    [rowId]="rowId"
  />`,
})
class Host {
  level = signal<NaifHeadingLevel>(3);
  flush = signal(false);
  table = signal(false);
  columns = [{ key: 'name', label: 'Name' }];
  rows = [
    { key: 'a', name: 'HV-DC2-N01' },
    { key: 'b', name: 'HV-DC2-N02' },
  ];
  ids: string[] = [];
  rowId = (row: { key: string }) => {
    this.ids.push(row.key);
    return row.key;
  };
}

@Component({
  imports: [NaifBarRanking],
  template: `<naif-bar-ranking
    title="CSV utilization"
    [level]="2"
    flush
    [items]="[{ name: 'DC2.CSV.Prd.T01.L001', value: 83 }]"
  />`,
})
class Ranking {}

describe('NaifChartFrame', () => {
  it('names the band with title at its level, never as a native tooltip', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('naif-chart-frame') as HTMLElement;
    expect(el.classList).toContain('naif-chart-frame');
    expect(el.getAttribute('title')).toBeNull();
    expect(el.querySelector('h3.naif-chart__heading')!.textContent).toBe('Requests');
    fixture.componentInstance.level.set(5);
    fixture.detectChanges();
    expect(el.querySelector('h5.naif-chart__heading')).not.toBeNull();
  });

  it('draws its frame unless flush', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('naif-chart-frame') as HTMLElement;
    expect(el.classList).not.toContain('naif-chart-frame--flush');
    fixture.componentInstance.flush.set(true);
    fixture.detectChanges();
    expect(el.classList).toContain('naif-chart-frame--flush');
  });

  it("gives the table's rows their identity with rowId", () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    fixture.componentInstance.table.set(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.ids).toContain('a');
    expect(fixture.componentInstance.ids).toContain('b');
  });

  it('carries the title, level and flush of the chart that stands in it', () => {
    const fixture = TestBed.createComponent(Ranking);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-bar-ranking')!.getAttribute('title')).toBeNull();
    expect(el.querySelector('h2.naif-chart__heading')!.textContent).toBe('CSV utilization');
    expect(el.querySelector('naif-chart-frame')!.classList).toContain('naif-chart-frame--flush');
  });
});
