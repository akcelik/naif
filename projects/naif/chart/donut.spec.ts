import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDonut, NaifDonutSegment } from './donut';

@Component({
  imports: [NaifDonut],
  template: `<naif-donut
    [segments]="segments()"
    centerValue="44"
    centerLabel="VMs"
    [keepEmpty]="keepEmpty()"
    legend
  />`,
})
class Host {
  segments = signal<NaifDonutSegment[]>([
    { value: 33, label: 'Running', status: 'success' },
    { value: 8, label: 'Stopped' },
    { value: 3, label: 'Saved' },
    { value: 0, label: 'Failed', status: 'critical' },
  ]);
  keepEmpty = signal(true);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = (fixture.nativeElement as HTMLElement).querySelector('naif-donut') as HTMLElement;
  const set = (fn: (h: Host) => void) => {
    fn(fixture.componentInstance);
    fixture.detectChanges();
  };
  const arcs = () => [...el.querySelectorAll<SVGCircleElement>('.naif-donut__arc')];
  const rows = () => [...el.querySelectorAll<HTMLElement>('.naif-donut__row')];
  const detect = () => fixture.detectChanges();
  return { el, set, arcs, rows, detect };
}

describe('NaifDonut', () => {
  it('is an image named by every slice, its value and its share', () => {
    const { el } = setup();
    expect(el.querySelector('svg')?.getAttribute('role')).toBe('img');
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Donut chart: Running 33 (75%), Stopped 8 (18%), Saved 3 (7%), Failed 0 (0%).',
    );
    expect(el.querySelector('.naif-donut__value')?.textContent).toBe('44');
    expect(el.querySelector('.naif-donut__label')?.textContent).toBe('VMs');
  });

  it('draws a slice for each part with something in it, a state’s colour or the next ink', () => {
    const { arcs } = setup();
    expect(arcs().length).toBe(3);
    expect(arcs()[0].classList).toContain('naif-donut__arc--success');
    expect(arcs()[1].classList).toContain('naif-donut__arc--ink-1');
    expect(arcs()[2].classList).toContain('naif-donut__arc--ink-2');
  });

  it('lays the slices end to end round the ring, a gap between them', () => {
    const { el, arcs } = setup();
    const r = Number(el.querySelector('.naif-donut__track')!.getAttribute('r'));
    const c = 2 * Math.PI * r;
    const gap = 3 / 360;
    const [first] = arcs()[0].getAttribute('stroke-dasharray')!.split(' ').map(Number);
    expect(first).toBeCloseTo((0.75 - gap) * c, 1);
    expect(Number(arcs()[1].getAttribute('stroke-dashoffset'))).toBeCloseTo(
      -(0.75 + gap / 2) * c,
      1,
    );
  });

  it('keeps an empty category in the key, quietly; or drops it when told', () => {
    const { rows, set } = setup();
    expect(rows().length).toBe(4);
    expect(rows()[3].classList).toContain('naif-donut__row--empty');
    expect(rows()[3].querySelector('.naif-donut__share')?.textContent).toBe('0%');
    set((h) => h.keepEmpty.set(false));
    expect(rows().length).toBe(3);
  });

  it('reads the slice under the pointer in the centre and marks it outside the ring', () => {
    const { el, arcs, rows, detect } = setup();
    expect(el.querySelector('.naif-donut__mark')).toBeNull();
    arcs()[1].dispatchEvent(new Event('pointerenter'));
    detect();
    expect(el.querySelector('.naif-donut__value')?.textContent).toBe('8');
    expect(el.querySelector('.naif-donut__label')?.textContent).toBe('Stopped · 18%');
    expect(el.querySelector('.naif-donut__mark')).not.toBeNull();
    expect(rows()[1].classList).toContain('naif-donut__row--on');
    arcs()[1].dispatchEvent(new Event('pointerleave'));
    detect();
    expect(el.querySelector('.naif-donut__value')?.textContent).toBe('44');
    rows()[0].dispatchEvent(new Event('pointerenter'));
    detect();
    expect(el.querySelector('.naif-donut__label')?.textContent).toBe('Running · 75%');
  });

  it('names a slice with no label by its place', () => {
    const { el, set } = setup();
    set((h) => h.segments.set([{ value: 1 }, { value: 1 }]));
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Donut chart: Slice 1 1 (50%), Slice 2 1 (50%).',
    );
  });

  it("takes UIStruct's free colour and draws the state or the ink instead", () => {
    const { set, arcs } = setup();
    set((h) =>
      h.segments.set([
        { value: 1, label: 'Read', color: 'var(--c1)' },
        { value: 1, label: 'Write', color: '#ff0000', status: 'warning' },
      ]),
    );
    const [read, write] = arcs();
    expect(read.getAttribute('style') ?? '').not.toContain('--c1');
    expect(write.getAttribute('class')).toContain('warning');
    expect(write.getAttribute('style') ?? '').not.toContain('#ff0000');
  });

  it('reads a UIStruct chart slot as its ink, and says once a ring when more than four slices share the inks (K-73)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const { set, arcs } = setup();
      expect(warn, 'one state and three inks').not.toHaveBeenCalled();
      set((h) =>
        h.segments.set([
          { value: 1, label: 'A', color: 'var(--chart-3)' },
          { value: 1, label: 'B', color: 'chart-6' },
        ]),
      );
      expect(arcs()[0].getAttribute('class')).toContain('naif-donut__arc--ink-3');
      expect(arcs()[1].getAttribute('class')).toContain('naif-donut__arc--ink-2');

      const five = Array.from({ length: 5 }, (_, i) => ({ value: 1, label: `S${i + 1}` }));
      set((h) => h.segments.set(five));
      expect(arcs()[4].getAttribute('class'), 'the fifth in the first’s ink').toContain(
        'naif-donut__arc--ink-1',
      );
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toMatch(/^\[naif-donut\] .*5 given/);
      set((h) => h.segments.set([...five, { value: 1, label: 'S6' }]));
      expect(warn, 'once a ring').toHaveBeenCalledTimes(1);

      set((h) =>
        h.segments.set(five.map((s, i) => (i < 2 ? { ...s, status: 'success' as const } : s))),
      );
      setup().set((h) => h.segments.set(five));
      expect(warn, 'another ring says it too').toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });
});
