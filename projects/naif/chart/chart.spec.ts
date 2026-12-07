import { TestBed } from '@angular/core/testing';
import { NaifChart, NaifChartSummaryInfo } from './chart';

function make(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(NaifChart);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const set = (k: string, v: unknown) => {
    fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
  };
  const plot = () => el.querySelector<HTMLElement>('.naif-chart__plot')!;
  const key = (k: string) => {
    plot().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    fixture.detectChanges();
  };
  return { fixture, el, set, plot, key, chart: fixture.componentInstance };
}

function build(inputs: Record<string, unknown>): HTMLElement {
  return make(inputs).el;
}

/** The points of a path written by the chart: "M x yL x y…". */
function pointsOf(d: string): { x: number; y: number }[] {
  return [...d.matchAll(/[MLHV]?(-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({
    x: parseFloat(m[1]),
    y: parseFloat(m[2]),
  }));
}

/** The tooltip's lines, one space apart. */
const tip = (el: HTMLElement) => {
  const t = el.querySelector('.naif-chart__tip');
  return t
    ? [...t.children].map((c) => c.textContent!.replace(/\s+/g, ' ').trim()).join(' ')
    : undefined;
};

describe('NaifChart', () => {
  it('is a drawing named by its summary, in the host class', () => {
    const el = build({ data: [3, 9, 5] });
    expect(el.classList).toContain('naif-chart');
    const plot = el.querySelector('.naif-chart__plot')!;
    expect(plot.getAttribute('role')).toBe('img');
    expect(plot.getAttribute('tabindex')).toBe('0');
    expect(plot.getAttribute('aria-label')).toBe('Chart, 3 points. Lowest 3, highest 9, latest 5.');
    // The svg is drawing only.
    expect(el.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('says its ariaLabel before the summary, and summaryFormat writes the summary', () => {
    const named = build({ data: [3, 9, 5], ariaLabel: 'CPU' });
    expect(named.querySelector('.naif-chart__plot')!.getAttribute('aria-label')).toMatch(
      /^CPU\. Chart, 3 points/,
    );
    let got: NaifChartSummaryInfo | null = null;
    const el = build({
      data: [3, 9, 5],
      summaryFormat: (info: NaifChartSummaryInfo) => {
        got = info;
        return `Grafik: ${info.count} nokta, son ${info.latest}`;
      },
    });
    expect(got).toEqual({ count: 3, min: '3', max: '9', latest: '5' });
    expect(el.querySelector('.naif-chart__plot')!.getAttribute('aria-label')).toBe(
      'Grafik: 3 nokta, son 5',
    );
  });

  it("centres a bar chart's labels on the same bands as its bars (a gap keeps its band)", () => {
    const el = build({
      type: 'bar',
      data: [78, 61, 54, null],
      labels: ['one', 'two', 'three', 'four'],
      min: 0,
      max: 100,
    });
    const bars = [...el.querySelectorAll('.naif-chart__bar')].map((b) => {
      const p = pointsOf(b.getAttribute('d')!);
      return (p[0].x + parseFloat(b.getAttribute('d')!.split('H')[1])) / 2;
    });
    const labels = [...el.querySelectorAll('.naif-chart__label')].map((t) =>
      parseFloat(t.getAttribute('x')!),
    );
    expect(bars.length).toBe(3);
    expect(labels.length).toBe(4);
    for (let i = 0; i < bars.length; i++) expect(Math.abs(labels[i] - bars[i])).toBeLessThan(0.2);
    const pitch = (bars[2] - bars[0]) / 2;
    expect(Math.abs(labels[3] - (bars[0] + 3 * pitch))).toBeLessThan(0.2);
  });

  it('keeps a bar label inside its own band', () => {
    const el = build({
      type: 'bar',
      data: Array.from({ length: 30 }, (_, i) => i),
      labels: Array.from({ length: 30 }, (_, i) => `HV-DC2-N${String(i).padStart(2, '0')}`),
    });
    const first = el.querySelector('.naif-chart__label')!.textContent!.trim();
    expect(first.endsWith('…')).toBe(true);
    expect(first.length).toBeLessThan('HV-DC2-N00'.length);
  });

  it("leaves a line chart's labels at their own x, the ends inside the drawing", () => {
    const el = build({ data: [1, 2, 3], labels: ['a', 'b', 'c'] });
    const texts = [...el.querySelectorAll('.naif-chart__label')];
    const line = pointsOf(el.querySelector('.naif-chart__line')!.getAttribute('d')!);
    texts.forEach((t, i) => expect(parseFloat(t.getAttribute('x')!)).toBeCloseTo(line[i].x, 0));
    expect(texts[1].getAttribute('text-anchor')).toBe('middle');
  });

  it('draws smooth straight (spec §20) and step as held steps', () => {
    const smooth = build({ data: [1, 5, 2, 8] });
    const d = smooth.querySelector('.naif-chart__line')!.getAttribute('d')!;
    expect(d).not.toContain('C');
    expect(pointsOf(d).length).toBe(4);
    const step = build({ data: [1, 5, 2], curve: 'step' });
    const p = pointsOf(step.querySelector('.naif-chart__line')!.getAttribute('d')!);
    expect(p.length).toBe(5);
    expect(p[1].y).toBe(p[0].y); // held
    expect(p[2].x).toBe(p[1].x); // then stepped
  });

  it('lays the grid tone under the line only with area or type="area" — flat, no gradient', () => {
    expect(build({ data: [1, 2, 3] }).querySelector('.naif-chart__area')).toBeNull();
    expect(
      build({ data: [1, 2, 3], area: true }).querySelector('.naif-chart__area'),
    ).not.toBeNull();
    const el = build({ data: [1, 2, 3], type: 'area' });
    expect(el.querySelector('.naif-chart__area')).not.toBeNull();
    expect(el.querySelector('linearGradient')).toBeNull();
  });

  it("takes UIStruct's glow, dots and strokeWidth and draws none of them", () => {
    const el = build({ data: [1, 2, 3], glow: true, dots: true, strokeWidth: 4, live: true });
    expect(el.querySelector('circle')).toBeNull();
    expect(el.querySelector('filter')).toBeNull();
    expect(el.className).not.toContain('glow');
    expect(el.querySelector('.naif-chart__line')!.getAttribute('stroke-width')).toBeNull();
  });

  it('draws one series in ink, a status in its colour', () => {
    const ink = build({ data: [1, 2, 3] });
    expect(ink.querySelector('.naif-chart__line')!.classList).toContain('naif-chart__line--ink-1');
    const warn = build({ data: [1, 2, 3], status: 'warning' });
    expect(warn.querySelector('.naif-chart__line')!.classList).toContain(
      'naif-chart__line--warning',
    );
  });

  it('reads a point by keyboard: the line, the value and its change, said and emitted', () => {
    const { el, key, chart } = make({ data: [10, 14, 11], labels: ['10:00', '10:05', '10:10'] });
    const seen: (number | null)[] = [];
    chart.hoverIndex.subscribe((i) => seen.push(i));
    key('ArrowRight');
    expect(el.querySelector('.naif-chart__cross')).not.toBeNull();
    expect(tip(el)).toBe('10:00 10');
    key('ArrowRight');
    expect(tip(el)).toBe('10:05 14 · +4');
    key('End');
    expect(tip(el)).toBe('10:10 11 · −3');
    expect(el.querySelector('.naif-chart__live')!.textContent).toBe('10:10: 11');
    expect(el.querySelector('.naif-chart__label--active')!.textContent!.trim()).toBe('10:10');
    key('Escape');
    expect(el.querySelector('.naif-chart__cross')).toBeNull();
    expect(seen).toEqual([0, 1, 2, null]);
  });

  it('walks the bars by keyboard too', () => {
    const { el, key } = make({ type: 'bar', data: [3, 4], labels: ['a', 'b'] });
    key('ArrowLeft');
    expect(tip(el)).toBe('b 4 · +1');
  });

  it('says the gap words at a gap, its own or "no data"', () => {
    const { el, key, set } = make({ data: [1, null, 3] });
    key('ArrowRight');
    key('ArrowRight');
    expect(tip(el)).toBe('no data');
    expect(el.querySelector('.naif-chart__live')!.textContent).toBe('Point 2: no data');
    set('gapText', 'okunmadı');
    expect(tip(el)).toBe('okunmadı');
  });

  it('an empty gapText, nowLabel or emptyText says nothing, as UIStruct drew (K-73)', () => {
    const { el, key, set } = make({ data: [1, null, 3], gapText: '' });
    key('ArrowRight');
    key('ArrowRight');
    expect(tip(el)).toBe('');
    expect(el.querySelector('.naif-chart__live')!.textContent).toBe('Point 2');
    const live = make({ data: [1, 2, 3], live: true, interval: 5000, nowLabel: '' });
    live.key('End');
    expect(tip(live.el)).not.toContain('now');
    set('data', []);
    expect(el.querySelector('naif-empty-state')!.textContent).toContain('No data');
    set('emptyText', '');
    expect(el.querySelector('naif-empty-state')).toBeNull();
  });

  it('breaks the line at a gap, nothing made up', () => {
    const el = build({ data: [1, 2, null, 4, 5] });
    const lines = el.querySelectorAll('.naif-chart__line');
    expect(lines.length).toBe(2);
    const whole = build({ data: [1, 2, 3] });
    expect(whole.querySelectorAll('.naif-chart__line').length).toBe(1);
  });

  it('draws one line a series, every second dashed, and a key with legend', () => {
    const series = [
      { data: [1, 2, 3], label: 'In' },
      { data: [3, 2, 1], label: 'Out' },
    ];
    const el = build({ series, legend: true });
    const lines = [...el.querySelectorAll('.naif-chart__line')];
    expect(lines.length).toBe(2);
    expect(lines[0].classList).toContain('naif-chart__line--ink-1');
    expect(lines[1].classList).toContain('naif-chart__line--ink-2');
    expect(lines[1].classList).toContain('naif-chart__line--dash');
    const rows = [...el.querySelectorAll('naif-legend li')].map((li) => li.textContent!.trim());
    expect(rows).toEqual(['In', 'Out']);
    expect(el.querySelector('.naif-legend__swatch--dash')).not.toBeNull();
    expect(el.querySelector('.naif-chart__plot')!.getAttribute('aria-label')).toBe(
      'Chart, 2 series: In latest 3; Out latest 1.',
    );
  });

  it('draws no key without legend or without labels', () => {
    expect(
      build({ series: [{ data: [1, 2] }], legend: true }).querySelector('naif-legend'),
    ).toBeNull();
    expect(
      build({ series: [{ data: [1, 2], label: 'In' }] }).querySelector('naif-legend'),
    ).toBeNull();
  });

  it("reads each series at the index, a gap in the gap's words", () => {
    const { el, key } = make({
      series: [
        { data: [1, 2, 3], label: 'In' },
        { data: [3, null, 1], label: 'Out' },
      ],
      labels: ['a', 'b', 'c'],
    });
    key('ArrowRight');
    key('ArrowRight');
    expect(tip(el)).toBe('b In 2 Out no data');
    expect(el.querySelector('.naif-chart__live')!.textContent).toBe('b: In 2, Out no data');
  });

  it("maps UIStruct's slots to inks and keeps a status a status", () => {
    const el = build({
      series: [
        { data: [1, 2], color: 'chart-3' },
        { data: [2, 1], color: 'critical' },
        { data: [2, 2], status: 'success' },
      ],
    });
    const lines = [...el.querySelectorAll('.naif-chart__line')];
    expect(lines[0].classList).toContain('naif-chart__line--ink-3');
    expect(lines[1].classList).toContain('naif-chart__line--critical');
    expect(lines[2].classList).toContain('naif-chart__line--success');
  });

  it('past four series the inks come round again, and it says so once a chart (§20, K-73)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const four = Array.from({ length: 4 }, (_, i) => ({ data: [i, i + 1], label: `S${i + 1}` }));
      build({ series: four });
      expect(warn, 'four share a chart').not.toHaveBeenCalled();

      const six = [...four, { data: [5, 6] }, { data: [6, 7] }];
      const { el, set } = make({ series: six });
      const lines = [...el.querySelectorAll('.naif-chart__line')];
      expect(lines[4].classList, 'the fifth in the first’s ink').toContain(
        'naif-chart__line--ink-1',
      );
      expect(lines[5].classList).toContain('naif-chart__line--ink-2');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toMatch(
        /^\[naif-chart\] .*6 given.*naif-small-multiples/,
      );
      set('series', [...six, { data: [7, 8] }]);
      expect(warn, 'once a chart').toHaveBeenCalledTimes(1);

      build({ series: six });
      expect(warn, 'another chart says it too').toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });

  it('writes the value axis on round lines, as many as yTicks', () => {
    const el = build({ data: [3, 47, 21], yAxis: true, yTicks: 3 });
    const ticks = [...el.querySelectorAll('.naif-chart__ytick')].map((t) => t.textContent!.trim());
    expect(ticks).toEqual(['0', '25', '50']);
    expect(el.querySelectorAll('.naif-chart__gridline').length).toBe(3);
    expect(el.querySelectorAll('.naif-chart__baseline').length).toBe(1);
    const five = build({ data: [3, 47, 21], yTicks: 5 });
    expect(five.querySelectorAll('.naif-chart__gridline').length).toBe(5);
    expect(build({ data: [1, 2], grid: false }).querySelector('.naif-chart__gridline')).toBeNull();
  });

  it('takes max and min as the axis ends, and axisFormat for their words', () => {
    const el = build({
      data: [10, 20],
      yAxis: true,
      min: 5,
      max: 25,
      axisFormat: (v: number) => `${v} ms`,
    });
    const ticks = [...el.querySelectorAll('.naif-chart__ytick')].map((t) => t.textContent!.trim());
    expect(ticks).toEqual(['5 ms', '15 ms', '25 ms']);
  });

  it('draws a threshold dashed in the tertiary ink, and the line past it in its colour', () => {
    const el = build({
      data: [10, 90, 10],
      min: 0,
      max: 100,
      thresholds: [{ value: 50, label: 'Limit', status: 'critical' }],
    });
    const line = el.querySelector('.naif-chart__threshold')!;
    expect(line).not.toBeNull();
    expect(el.querySelector('.naif-chart__threshold-label')!.textContent!.trim()).toBe('Limit');
    const strokes = [...el.querySelectorAll('.naif-chart__line')];
    expect(strokes.length).toBe(3);
    expect(strokes[1].classList).toContain('naif-chart__line--critical');
    expect(strokes[0].classList).toContain('naif-chart__line--ink-1');
    // The crossing is exact: the pieces meet on the threshold.
    const y = parseFloat(line.getAttribute('y1')!);
    const end = pointsOf(strokes[0].getAttribute('d')!).at(-1)!;
    expect(Math.abs(end.y - y)).toBeLessThan(1);
    // A value on the threshold is not past it.
    const on = build({ data: [10, 50, 10], min: 0, max: 100, thresholds: [{ value: 50 }] });
    expect(on.querySelectorAll('.naif-chart__line').length).toBe(1);
  });

  it('cuts a bar at the thresholds it passes', () => {
    const el = build({
      type: 'bar',
      data: [90, 30],
      min: 0,
      max: 100,
      thresholds: [
        { value: 50, status: 'warning' },
        { value: 80, status: 'critical' },
      ],
    });
    expect(el.querySelectorAll('.naif-chart__bar').length).toBe(4);
    expect(el.querySelectorAll('.naif-chart__bar--warning').length).toBe(1);
    expect(el.querySelectorAll('.naif-chart__bar--critical').length).toBe(1);
  });

  it('is the empty state in place with no data, "No data" or its own words', () => {
    const el = build({ data: [], height: 120 });
    expect(el.querySelector('naif-empty-state')!.textContent).toContain('No data');
    expect(el.querySelector<HTMLElement>('.naif-chart__figure')!.style.height).toBe('120px');
    expect(el.querySelector('.naif-chart__plot')).toBeNull();
    const own = build({ data: [], emptyText: 'Veri yok' });
    expect(own.querySelector('naif-empty-state')!.textContent).toContain('Veri yok');
  });

  it('writes about xTicks labels, evenly', () => {
    const el = build({
      data: Array.from({ length: 13 }, (_, i) => i),
      labels: Array.from({ length: 13 }, (_, i) => `t${i}`),
      xTicks: 4,
    });
    const shown = [...el.querySelectorAll('.naif-chart__label')].map((t) => t.textContent!.trim());
    expect(shown).toEqual(['t0', 't4', 't8', 't12']);
  });

  it('never runs two x labels into one another; the last one stays', () => {
    const at = [0, 1, 2, 3, 10, 11, 23].map((h) => h * 3_600_000);
    const el = build({
      data: at.map((_, i) => i),
      times: at,
      labels: at.map((t) => `${String(t / 3_600_000).padStart(2, '0')}:00`),
    });
    const texts = [...el.querySelectorAll('.naif-chart__label')];
    const shown = texts.map((t) => t.textContent!.trim());
    expect(shown[0]).toBe('00:00');
    expect(shown[shown.length - 1]).toBe('23:00');
    expect(shown.length).toBeLessThan(at.length);
    const xs = texts.map((t) => parseFloat(t.getAttribute('x')!));
    for (let k = 1; k < xs.length; k++) expect(xs[k] - xs[k - 1]).toBeGreaterThan(5 * 6.8);
  });

  it('lets a bar label take the bands xTicks leaves without one', () => {
    const el = build({
      type: 'bar',
      data: Array.from({ length: 30 }, (_, i) => i),
      labels: Array.from({ length: 30 }, (_, i) => `HV-DC2-N${String(i).padStart(2, '0')}`),
      xTicks: 6,
    });
    const shown = [...el.querySelectorAll('.naif-chart__label')].map((t) => t.textContent!.trim());
    expect(shown[0]).toBe('HV-DC2-N00');
  });

  it('formats x labels with xFormat, and values with valueFormat', () => {
    const { el, key } = make({
      data: [1.5, 2],
      labels: ['a', 'b'],
      xFormat: (l: string) => l.toUpperCase(),
      valueFormat: (v: number) => `${v} GB`,
    });
    expect(el.querySelector('.naif-chart__label')!.textContent!.trim()).toBe('A');
    key('End');
    expect(tip(el)).toBe('B 2 GB · +0.5 GB');
  });

  it('says how long ago a live point came, the newest "now" or nowLabel', () => {
    const { el, key, set } = make({ data: [1, 2, 3], live: true, interval: 5000 });
    key('ArrowRight');
    expect(tip(el)).toContain('10 s ago');
    key('End');
    expect(tip(el)).toContain('now');
    set('nowLabel', 'şimdi');
    expect(tip(el)).toContain('şimdi');
    set('agoFormat', (s: number) => `${s} sn önce`);
    expect(tip(el)).toContain('0 sn önce');
  });

  it('follows activeIndex from outside; its own reading wins', () => {
    const { el, set, key } = make({ data: [1, 2, 3], labels: ['a', 'b', 'c'] });
    expect(el.querySelector('.naif-chart__cross')).toBeNull();
    set('activeIndex', 1);
    expect(tip(el)).toContain('b');
    key('Home');
    expect(tip(el)).toContain('a');
  });

  it('marks an annotation with a line, its words and its status', () => {
    const { el, key } = make({
      data: [1, 2, 3, 4],
      annotations: [
        { index: 2, label: 'Deploy' },
        { index: 3, label: 'Host lost', status: 'critical', dashed: false },
      ],
    });
    const lines = [...el.querySelectorAll('.naif-chart__annotation')];
    expect(lines.length).toBe(2);
    expect(lines[0].classList, 'ink with no status').toContain('naif-chart__annotation--note');
    expect(lines[1].classList).toContain('naif-chart__annotation--critical');
    expect(lines[1].classList).toContain('naif-chart__annotation--solid');
    expect(el.querySelector('.naif-chart__annotation-label')!.textContent!.trim()).toBe('Deploy');
    key('End');
    key('ArrowLeft');
    expect(tip(el)).toContain('Deploy');
  });

  it('fills the band between lower and upper, and reads it as avg (min–max)', () => {
    const { el, key } = make({
      series: [{ data: [5, 6, 5], lower: [3, 4, 3], upper: [8, 9, 8], label: 'CPU' }],
    });
    const band = el.querySelector('.naif-chart__range');
    expect(band?.getAttribute('d')).toContain('Z');
    key('ArrowRight');
    expect(tip(el)).toBe('CPU 5 (3–8)');
    expect(
      build({ series: [{ data: [5, 6, 5], label: 'CPU' }] }).querySelector('.naif-chart__range'),
    ).toBeNull();
  });

  it('brush emits the stretch; zoom narrows the window, and Reset zooms out', () => {
    const { fixture, el, chart } = make({
      data: [1, 2, 3, 4, 5, 6, 7, 8],
      labels: ['0', '1', '2', '3', '4', '5', '6', '7'],
      zoom: true,
    });
    const emitted: ([number, number] | null)[] = [];
    chart.brushChange.subscribe((r) => emitted.push(r));
    const inner = chart as unknown as {
      brushDrag: { set(v: { a: number; b: number } | null): void };
      onUp(): void;
    };
    inner.brushDrag.set({ a: 2, b: 5 });
    fixture.detectChanges();
    expect(el.querySelector('.naif-chart__brush')).not.toBeNull();
    inner.onUp();
    fixture.detectChanges();
    expect(emitted).toEqual([[2, 5]]);
    const shown = [...el.querySelectorAll('.naif-chart__label')].map((t) => t.textContent!.trim());
    expect(shown).toEqual(['2', '3', '4', '5']);
    const reset = el.querySelector<HTMLButtonElement>('.naif-chart__reset')!;
    expect(reset.textContent!.trim()).toBe('Reset zoom');
    reset.click();
    fixture.detectChanges();
    expect(emitted).toEqual([[2, 5], null]);
    expect(el.querySelectorAll('.naif-chart__label').length).toBe(8);
  });

  it('a click is no selection; Escape zooms out', () => {
    const { fixture, el, chart, key } = make({ data: [1, 2, 3, 4], brush: true });
    const emitted: ([number, number] | null)[] = [];
    chart.brushChange.subscribe((r) => emitted.push(r));
    const inner = chart as unknown as {
      brushDrag: { set(v: { a: number; b: number } | null): void };
      viewRange: { set(v: [number, number] | null): void };
      onUp(): void;
    };
    inner.brushDrag.set({ a: 1, b: 1 });
    inner.onUp();
    expect(emitted).toEqual([]);
    inner.viewRange.set([1, 2]);
    fixture.detectChanges();
    expect(el.querySelector('.naif-chart__reset')).not.toBeNull();
    key('Escape');
    expect(el.querySelector('.naif-chart__reset')).toBeNull();
    expect(emitted).toEqual([null]);
  });

  it('stacks the series: each line on the ones below, every other layer a band, the total read', () => {
    const { el, key } = make({
      series: [
        { data: [10, 10, 10], label: 'A' },
        { data: [5, 5, 5], label: 'B' },
      ],
      stacked: true,
      max: 20,
      height: 120,
    });
    expect(el.querySelectorAll('.naif-chart__range').length).toBe(1);
    const lines = [...el.querySelectorAll('.naif-chart__line')];
    const yA = pointsOf(lines[0].getAttribute('d')!)[0].y;
    const yB = pointsOf(lines[1].getAttribute('d')!)[0].y;
    expect(yB).toBeLessThan(yA);
    key('ArrowRight');
    expect(tip(el)).toBe('A 10 B 5 Total 15');
  });

  it('places points at their moments with times', () => {
    const el = build({ data: [1, 2, 3], times: [0, 1000, 4000] });
    const p = pointsOf(el.querySelector('.naif-chart__line')!.getAttribute('d')!);
    expect((p[2].x - p[1].x) / (p[1].x - p[0].x)).toBeCloseTo(3, 1);
  });

  it('spaces decades equally on a log scale, a line at each', () => {
    const el = build({ data: [1, 10, 100, 1000], scale: 'log', yAxis: true });
    const ticks = [...el.querySelectorAll('.naif-chart__ytick')];
    expect(ticks.map((t) => t.textContent!.trim())).toEqual(['1', '10', '100', '1,000']);
    const ys = ticks.map((t) => parseFloat(t.getAttribute('y')!));
    expect(ys[0] - ys[1]).toBeCloseTo(ys[1] - ys[2], 0);
    const p = pointsOf(el.querySelector('.naif-chart__line')!.getAttribute('d')!);
    expect(p[0].y - p[1].y).toBeCloseTo(p[1].y - p[2].y, 0);
  });

  it('opens the tooltip on the side with room', () => {
    const { el, key } = make({ data: [1, 2, 3, 4, 5] });
    key('Home');
    const first = el.querySelector<HTMLElement>('.naif-chart__tip')!;
    expect(first.style.left).not.toBe('');
    expect(first.style.right).toBe('');
    key('End');
    const last = el.querySelector<HTMLElement>('.naif-chart__tip')!;
    expect(last.style.right).not.toBe('');
    expect(last.style.left).toBe('');
  });

  it('is not focusable and reads nothing when not interactive', () => {
    const { el, key } = make({ data: [1, 2], interactive: false });
    expect(el.querySelector('.naif-chart__plot')!.getAttribute('tabindex')).toBeNull();
    key('ArrowRight');
    expect(el.querySelector('.naif-chart__tip')).toBeNull();
  });

  it('gives the drawing as a standalone SVG string', () => {
    const { chart } = make({ data: [1, 2, 3], labels: ['a', 'b', 'c'] });
    const svg = chart.toSVG();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).not.toContain('class=');
    expect(svg).toMatch(/>\s*a\s*</);
  });
});
