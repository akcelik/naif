import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifChartStatus } from './chart-model';
import { NaifSparkline } from './sparkline';

@Component({
  imports: [NaifSparkline],
  template: `<naif-sparkline
    ariaLabel="CPU"
    unit="percent"
    [data]="data()"
    [min]="0"
    [max]="100"
    [threshold]="threshold()"
    [events]="events()"
    [status]="status()"
    [stale]="stale()"
    [area]="area()"
  />`,
})
class Host {
  data = signal<(number | null)[]>([31, 44, 74, 58, 62]);
  threshold = signal<number | null>(null);
  events = signal<number[]>([]);
  status = signal<NaifChartStatus | null>(null);
  stale = signal(false);
  area = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = (fixture.nativeElement as HTMLElement).querySelector('naif-sparkline') as HTMLElement;
  const svg = () => el.querySelector('svg') as SVGSVGElement;
  const line = () => el.querySelector('.naif-sparkline__line')!.getAttribute('d')!;
  const set = (fn: (h: Host) => void) => {
    fn(fixture.componentInstance);
    fixture.detectChanges();
  };
  return { el, svg, line, set };
}

describe('NaifSparkline', () => {
  it('is an image named by what it is and the latest, lowest and highest value', () => {
    const { svg } = setup();
    expect(svg().getAttribute('role')).toBe('img');
    expect(svg().getAttribute('aria-label')).toBe('CPU. Latest 62%, lowest 31%, highest 74%.');
    expect(svg().getAttribute('viewBox')).toBe('0 0 240 40');
    expect(svg().style.width).toBe('240px');
  });

  it('draws one stroke across, on the scale given', () => {
    const { line } = setup();
    const d = line();
    expect(d.match(/M/g)?.length).toBe(1);
    expect(d.startsWith('M0,')).toBe(true);
    expect(d).toContain('L240,');
  });

  it('breaks the line at a gap, makes nothing up', () => {
    const { line, set } = setup();
    set((h) => h.data.set([31, 44, null, 58, 62]));
    expect(line().match(/M/g)?.length).toBe(2);
    set((h) => h.data.set([31, null, 58]));
    expect(line().match(/M/g)?.length).toBe(2);
  });

  it('draws the threshold as a dashed line across, and the events as marks', () => {
    const { el, set } = setup();
    expect(el.querySelector('.naif-sparkline__threshold')).toBeNull();
    set((h) => {
      h.threshold.set(50);
      h.events.set([2, 9]);
    });
    const t = el.querySelector('.naif-sparkline__threshold')!;
    expect(Number(t.getAttribute('y1'))).toBeCloseTo(20, 0);
    const events = el.querySelectorAll('.naif-sparkline__event');
    expect(events.length, 'an index outside the data is not drawn').toBe(1);
    expect(events[0].getAttribute('x1')).toBe('120');
  });

  it('takes its colour from the status; stale is grey and says so', () => {
    const { el, svg, set } = setup();
    set((h) => h.status.set('critical'));
    expect(el.classList.contains('naif-sparkline--critical')).toBe(true);
    set((h) => h.stale.set(true));
    expect(el.classList.contains('naif-sparkline--critical')).toBe(false);
    expect(el.classList.contains('naif-sparkline--stale')).toBe(true);
    expect(svg().getAttribute('aria-label')).toContain('Data is stale.');
  });

  it('lays the area under the line; with no data it says so', () => {
    const { el, svg, set } = setup();
    set((h) => h.area.set(true));
    const area = el.querySelector('.naif-sparkline__area')!.getAttribute('d')!;
    expect(area.endsWith('Z')).toBe(true);
    set((h) => h.data.set([]));
    expect(svg().getAttribute('aria-label')).toBe('CPU. No data in this range.');
  });
});
