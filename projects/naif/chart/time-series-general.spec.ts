import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifChartEvent,
  NaifChartPoint,
  NaifTimedSeries,
  NaifTimeSeriesType,
  NaifChartUnit,
} from './chart-model';
import { NaifTimeSeries } from './time-series';

/*
 * UIStruct's general chart in the time series (K-57): columns, stacking, the
 * log axis, the events' statuses, the brush and the zoom.
 */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 10, 1);
const NOW = T0 + DAY;

/** Every `step` over the last day, `at(t)` the value. */
function day(step: number, at: (t: number) => number | null): NaifChartPoint[] {
  const out: NaifChartPoint[] = [];
  for (let t = NOW - DAY + step; t <= NOW; t += step) out.push({ t, v: at(t) });
  return out;
}

@Component({
  imports: [NaifTimeSeries],
  template: `<naif-time-series
    title="Requests"
    [series]="series()"
    [unit]="unit()"
    [guardrail]="guardrail()"
    [events]="events()"
    [now]="now"
    [type]="type()"
    [stacked]="stacked()"
    [scale]="scale()"
    [brush]="brush()"
    [zoom]="zoom()"
    [(zoomed)]="zoomed"
    [(scrub)]="scrub"
    (brushChange)="brushed.push($event)"
  />`,
})
class Host {
  now = NOW;
  series = signal<NaifTimedSeries[]>([
    { name: 'Read', points: day(5 * MIN, () => 30) },
    { name: 'Write', points: day(5 * MIN, () => 20) },
  ]);
  unit = signal<NaifChartUnit>('count');
  guardrail = signal<number | null>(null);
  events = signal<NaifChartEvent[]>([]);
  type = signal<NaifTimeSeriesType>('line');
  stacked = signal(false);
  scale = signal<'linear' | 'log'>('linear');
  brush = signal(false);
  zoom = signal(false);
  zoomed = signal<readonly [number, number] | null>(null);
  scrub = signal<number | null>(null);
  brushed: (readonly [number, number] | null)[] = [];
}

function setup(init: (h: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  render();
  const el = fixture.nativeElement as HTMLElement;
  const words = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const plot = () => el.querySelector<HTMLElement>('.naif-time-series__plot')!;
  const key = (k: string, shiftKey = false) => {
    plot().dispatchEvent(
      new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }),
    );
    render();
  };
  /** The plot's left and right ends, from the grid. */
  const ends = () => {
    const grid = el.querySelector('line.naif-chart__grid')!;
    return [Number(grid.getAttribute('x1')), Number(grid.getAttribute('x2'))];
  };
  /** A pointer event at a fraction of the plot's width (jsdom lays nothing out: px = clientX). */
  const pointer = (type: string, f: number) => {
    const [left, right] = ends();
    plot().dispatchEvent(
      new PointerEvent(type, {
        clientX: left + f * (right - left),
        button: 0,
        pointerId: 1,
        bubbles: true,
        cancelable: true,
      }),
    );
    render();
  };
  const drag = (a: number, b: number) => {
    pointer('pointerdown', a);
    pointer('pointermove', b);
    pointer('pointerup', b);
  };
  const num = (e: Element, a: string) => Number(e.getAttribute(a));
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    render,
    words,
    plot,
    key,
    pointer,
    drag,
    num,
  };
}

describe('NaifTimeSeries — the general chart (K-57)', () => {
  it('draws a column for each sample, the part past the guardrail in the status colour', () => {
    const { el, num } = setup((h) => {
      h.type.set('bar');
      h.unit.set('percent');
      h.guardrail.set(70);
      h.series.set([{ name: 'CPU', points: day(HOUR, (t) => (t === NOW - 3 * HOUR ? 90 : 30)) }]);
    });
    expect(el.querySelectorAll('path.naif-time-series__line').length, 'no line').toBe(0);
    const ink = [...el.querySelectorAll('rect.naif-time-series__bar--1')];
    expect(ink.length, 'an hourly series: 24 columns').toBe(24);
    const widths = new Set(ink.slice(0, -1).map((r) => r.getAttribute('width')));
    expect(widths.size, 'each an hour wide, less a hair').toBe(1);
    const over = el.querySelectorAll('rect.naif-time-series__bar--warning');
    expect(over.length).toBe(1);
    const guard = num(el.querySelector('.naif-time-series__guardrail')!, 'y1');
    expect(
      Math.abs(num(over[0], 'y') + num(over[0], 'height') - guard),
      'cut at the guardrail',
    ).toBeLessThanOrEqual(1);
    expect(el.querySelector('.naif-time-series__peak')?.textContent, 'its peak in words').toContain(
      '90',
    );
  });

  it('sets columns side by side, or piles them when stacked', () => {
    const { el, host, render, num } = setup((h) => {
      h.type.set('bar');
      h.series.set([
        { name: 'Read', points: day(HOUR, () => 30) },
        { name: 'Write', points: day(HOUR, () => 20) },
      ]);
    });
    const first = (n: number) => el.querySelector(`rect.naif-time-series__bar--${n}`)!;
    expect(num(first(2), 'x')).toBeGreaterThan(num(first(1), 'x'));
    expect(num(first(2), 'y') + num(first(2), 'height')).toBeCloseTo(
      num(first(1), 'y') + num(first(1), 'height'),
      1,
    );
    host.stacked.set(true);
    render();
    expect(first(2).getAttribute('x')).toBe(first(1).getAttribute('x'));
    expect(
      num(first(2), 'y') + num(first(2), 'height'),
      'on top of the one below, a hair apart',
    ).toBeCloseTo(num(first(1), 'y') - 1, 0);
  });

  it('stacks lines at running totals over every other band; the total meets the guardrail', () => {
    const { el, plot, key, words } = setup((h) => {
      h.stacked.set(true);
      h.guardrail.set(45);
    });
    expect(el.querySelectorAll('path.naif-time-series__band').length, 'one band for two').toBe(1);
    const over = [...el.querySelectorAll('path.naif-time-series__line--warning')];
    expect(over.length, 'the total, 50, is past 45; Read, 30, is not').toBe(1);
    expect(over[0].getAttribute('class')).toContain('naif-time-series__line--2');
    const label = plot().getAttribute('aria-label')!;
    expect(label).toContain('Each line stands on the one below');
    expect(label).toMatch(/Total crosses the 45 guardrail/);
    expect(
      el.querySelectorAll('.naif-time-series__label--warning').length,
      'a series’ own value says nothing of the guardrail',
    ).toBe(0);
    key('End');
    const tip = words(el.querySelector('.naif-time-series__tip'));
    expect(tip).toContain('Read 30');
    expect(tip).toContain('Write 20');
    expect(tip).toContain('Total 50 · above the guardrail');
  });

  it('draws counts that span decades on a log axis, a line at each decade', () => {
    const { el, plot, words, num } = setup((h) => {
      h.scale.set('log');
      h.series.set([{ name: 'IOPS', points: day(HOUR, (t) => (t < NOW - 12 * HOUR ? 3 : 4000)) }]);
    });
    expect([...el.querySelectorAll('.naif-chart__ylabel')].map(words)).toEqual([
      '1',
      '10',
      '100',
      '1,000',
      '10,000',
    ]);
    const ys = [...el.querySelectorAll('line.naif-chart__grid')].map((l) => num(l, 'y1'));
    const gaps = ys.slice(1).map((y, i) => ys[i] - y);
    expect(Math.max(...gaps) - Math.min(...gaps), 'decades evenly apart').toBeLessThanOrEqual(1);
    expect(plot().getAttribute('aria-label')).toContain('logarithmic');
  });

  it('keeps percent linear from 0 when log is asked, and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { el, words } = setup((h) => {
      h.scale.set('log');
      h.unit.set('percent');
    });
    expect([...el.querySelectorAll('.naif-chart__ylabel')].map(words)).toEqual([
      '0',
      '25',
      '50',
      '75',
      '100%',
    ]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('draws a note as a dashed secondary line, a problem in red', () => {
    const { el } = setup((h) =>
      h.events.set([
        { t: NOW - 5 * HOUR, label: 'Patch window', status: 'note' },
        { t: NOW - 2 * HOUR, label: 'Host lost' },
      ]),
    );
    const lines = [...el.querySelectorAll('line.naif-time-series__event')].map((l) =>
      l.getAttribute('class'),
    );
    expect(lines[0]).toContain('naif-time-series__event--note');
    expect(lines[1]).toContain('naif-time-series__event--critical');
  });

  it('a drag selects a stretch of time and gives it out; a click clears it', () => {
    const { el, host, drag, pointer } = setup((h) => h.brush.set(true));
    drag(0.25, 0.5);
    expect(host.brushed.length).toBe(1);
    const [a, b] = host.brushed[0]!;
    expect(Math.abs(a - (NOW - 0.75 * DAY))).toBeLessThanOrEqual(5 * MIN);
    expect(Math.abs(b - (NOW - 0.5 * DAY))).toBeLessThanOrEqual(5 * MIN);
    expect(el.querySelector('rect.naif-time-series__brush'), 'the selection stays').not.toBeNull();
    expect(host.zoomed(), 'a brush alone does not zoom').toBeNull();
    pointer('pointerdown', 0.8);
    pointer('pointerup', 0.8);
    expect(host.brushed.at(-1)).toBeNull();
    expect(el.querySelector('rect.naif-time-series__brush')).toBeNull();
  });

  it('zooms into the selection, sampled finer; Esc, a double click or Reset zoom zooms out', () => {
    const { el, host, drag, key, words, plot, render } = setup((h) => {
      h.zoom.set(true);
      h.series.set([{ name: 'Read', points: day(MIN, (t) => (t / MIN) % 7) }]);
    });
    key('End');
    expect(words(el.querySelector('.naif-time-series__tip')), 'sampled').toContain('max of 5 min');
    drag(0.5, 0.55);
    const [a, b] = host.zoomed()!;
    expect(b - a).toBeGreaterThan(60 * MIN);
    expect(b - a).toBeLessThan(90 * MIN);
    expect(words(el.querySelector('.naif-chart__context')), 'the band names the window').toMatch(
      /\d\d:\d\d–\d\d:\d\d/,
    );
    expect(el.querySelector('.naif-chart__now'), 'its right end is not now').toBeNull();
    expect(
      [...el.querySelectorAll('.naif-chart__xlabel')]
        .map(words)
        .every((t) => /:[0-5][05]$/.test(t)),
      'round minutes',
    ).toBe(true);
    key('End');
    expect(words(el.querySelector('.naif-time-series__tip')), 'one-minute buckets').not.toContain(
      'max of',
    );
    key('Escape');
    expect(host.zoomed(), 'Esc ends the reading first').not.toBeNull();
    key('Escape');
    expect(host.zoomed()).toBeNull();

    drag(0.5, 0.55);
    plot().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    render();
    expect(host.zoomed()).toBeNull();

    drag(0.5, 0.55);
    const reset = [...el.querySelectorAll('button')].find((x) => words(x) === 'Reset zoom')!;
    reset.click();
    render();
    expect(host.zoomed()).toBeNull();
    expect([...el.querySelectorAll('button')].some((x) => words(x) === 'Reset zoom')).toBe(false);
  });

  it('Shift and the arrow keys select from the reading; Enter zooms in', () => {
    const { el, host, key, plot } = setup((h) => h.zoom.set(true));
    expect(plot().getAttribute('aria-label')).toContain('Shift and the arrow keys');
    key('End');
    key('ArrowLeft', true);
    key('ArrowLeft', true);
    key('ArrowLeft', true);
    expect(el.querySelector('rect.naif-time-series__brush')).not.toBeNull();
    expect(el.querySelector('.naif-chart__sr')!.textContent).toMatch(/^Selected /);
    expect(host.brushed.length, 'zooming gives it out on Enter').toBe(0);
    key('Enter');
    expect(host.brushed).toEqual([[NOW - 15 * MIN, NOW]]);
    expect(host.zoomed()).toEqual([NOW - 15 * MIN, NOW + 5 * MIN]);
    expect(el.querySelector('.naif-chart__sr')!.textContent).toMatch(/^Zoomed to /);
  });

  it('a page can zoom it, and a range change zooms out', () => {
    const { el, host, render } = setup();
    host.zoomed.set([NOW - 2 * HOUR, NOW]);
    render();
    expect(
      el.querySelector('.naif-chart__now'),
      'a window up to now still ends at now',
    ).not.toBeNull();
    expect(
      [...el.querySelectorAll('button')].some((x) => x.textContent?.trim() === 'Reset zoom'),
    ).toBe(true);
    const seven = el.querySelectorAll<HTMLInputElement>('naif-segmented input[type=radio]')[1];
    expect(seven.value).toBe('7d');
    seven!.click();
    render();
    expect(host.zoomed()).toBeNull();
  });
});
