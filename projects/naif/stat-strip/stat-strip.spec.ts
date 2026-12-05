import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { NaifMetricStatus } from '@akcelik/naif/metric-tile';
import { NaifStat, NaifStatStrip } from './stat-strip';

@Component({
  imports: [NaifStatStrip, NaifStat],
  template: `
    <naif-stat-strip>
      <div
        naif-stat
        label="Volumes"
        value="4 of 4 ready"
        status="success"
        description="all online"
      ></div>
      <div naif-stat label="Used" [value]="1.1" unit="%" description="276 GB of 24.0 TB"></div>
      <div
        naif-stat
        label="Free"
        [value]="23.7"
        unit="TB"
        description="18.9 TB until the 80% limit"
      ></div>
      <div
        naif-stat
        label="Fullest"
        [value]="2.4"
        unit="%"
        description="DC2.CSV.Prd.Int.T01.L001"
        descriptionMono
      ></div>
      @if (six()) {
        <div naif-stat label="Spread" [value]="2" unit="pts" [format]="oneDecimal"></div>
      }
      <div
        naif-stat
        label="IOPS"
        [value]="18400"
        [status]="tone()"
        [stale]="stale()"
        [asOf]="asOf"
        statusLabel="Watch"
      ></div>
    </naif-stat-strip>
    <naif-stat-strip id="units" aria-label="Capacity">
      <div
        naif-stat
        label="Free"
        [value]="5.86"
        [format]="{ style: 'unit', unit: 'terabyte', maximumFractionDigits: 2 }"
      ></div>
      <div naif-stat label="Nodes"><b>3</b> of 4 up</div>
    </naif-stat-strip>
  `,
})
class Host {
  six = signal(true);
  tone = signal<NaifMetricStatus>('warning');
  stale = signal(false);
  asOf: Date | null = new Date(Date.UTC(2026, 11, 2, 8, 46, 0));
  oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const strip = root.querySelector('naif-stat-strip') as HTMLElement;
  const stats = () => Array.from(strip.querySelectorAll('.naif-stat')) as HTMLElement[];
  return { fixture, host: fixture.componentInstance, root, strip, stats };
}

describe('NaifStatStrip', () => {
  it('a named group round a description list of label and value', () => {
    const { strip, stats } = setup();
    expect(strip.getAttribute('role')).toBe('group');
    expect(strip.getAttribute('aria-label')).toBe('Summary');
    const dl = strip.querySelector('dl')!;
    expect(stats().length).toBe(6);
    for (const stat of stats()) {
      expect(stat.parentElement, 'each cell is a div in the dl').toBe(dl);
      expect(stat.tagName).toBe('DIV');
      expect(stat.firstElementChild!.tagName, 'the LABEL is the term').toBe('DT');
      expect(stat.querySelector('dd.naif-stat__value'), 'the value is its definition').toBeTruthy();
    }
  });

  it('a short state as words, a number through Intl.NumberFormat', () => {
    const { stats } = setup();
    const value = (i: number) => stats()[i].querySelector('.naif-stat__value')!.textContent!.trim();
    expect(value(0)).toBe('4 of 4 ready');
    expect(value(5), 'grouped in the locale').toContain('18,400');
    expect(value(4), 'the format’s options').toBe('2.0 pts');
  });

  it('value and unit are separate spans; a bare % takes no space', () => {
    const { stats } = setup();
    const used = stats()[1].querySelector('.naif-stat__value')!;
    expect(used.querySelector('.naif-stat__unit')!.textContent).toBe('%');
    expect(used.textContent!.trim()).toBe('1.1%');
    const free = stats()[2].querySelector('.naif-stat__value')!;
    expect(free.querySelector('.naif-stat__unit')!.textContent).toBe('TB');
    expect(free.textContent!.trim()).toBe('23.7 TB');
  });

  it('a unit from Intl is split off into its own span too', () => {
    const { root } = setup();
    const free = root.querySelector('#units .naif-stat__value')!;
    expect(free.querySelector('.naif-stat__unit')!.textContent).toBe('TB');
    expect(free.textContent!.replace(/\s+/g, ' ').trim()).toBe('5.86 TB');
  });

  it('without a value the projected content is the value', () => {
    const { root } = setup();
    const nodes = root.querySelectorAll('#units .naif-stat__value')[1];
    expect(nodes.querySelector('b')!.textContent).toBe('3');
    expect(nodes.textContent!.trim()).toBe('3 of 4 up');
  });

  it('the description is its own definition; mono for a name', () => {
    const { stats } = setup();
    const sub = stats()[3].querySelector('dd.naif-stat__sub')!;
    expect(sub.textContent!.trim()).toBe('DC2.CSV.Prd.Int.T01.L001');
    expect(sub.classList).toContain('naif-stat__sub--mono');
    expect(sub.querySelectorAll('wbr').length, 'it may break after each dot').toBe(6);
    expect(stats()[5].querySelector('.naif-stat__sub'), 'no description, no dd').toBeNull();
  });

  it('a status colours the value; the state is also said in words', () => {
    const { stats } = setup();
    expect(stats()[0].classList).toContain('naif-stat--success');
    expect(stats()[1].className).not.toMatch(/--(accent|success|warning|critical)/);
    expect(stats()[5].classList).toContain('naif-stat--warning');
    expect(stats()[5].querySelector('.naif-stat__sr')!.textContent).toBe('Watch: ');
  });

  it('stale data is never healthy: grey, the dashed ring and “as of” beside the value', () => {
    const { fixture, host, stats } = setup();
    const iops = stats()[5];
    expect(iops.querySelector('.naif-stat__as-of'), 'fresh: no time').toBeNull();
    host.stale.set(true);
    host.tone.set('success');
    fixture.detectChanges();
    expect(iops.classList).toContain('naif-stat--stale');
    const asOf = iops.querySelector('.naif-stat__as-of')!;
    expect(asOf.closest('dd'), 'beside the value').toBe(iops.querySelector('.naif-stat__value'));
    expect(asOf.querySelector('.naif-stat__ring')!.getAttribute('aria-hidden')).toBe('true');
    const time = asOf.querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe('2026-12-02T08:46:00Z');
    expect(time.textContent, 'HH:mm in the user’s zone').toMatch(/\d\d:\d\d$/);
    expect(time.textContent, 'a day before today: its day is said too (R-40)').not.toMatch(
      /^\d\d:\d\d$/,
    );
    expect(asOf.textContent).toContain('as of');
  });

  it('stale with no time still draws the dashed ring and says "out of date"', () => {
    const { fixture, host, stats } = setup();
    host.stale.set(true);
    host.asOf = null;
    fixture.detectChanges();
    const asOf = stats()[5].querySelector('.naif-stat__as-of');
    expect(asOf?.querySelector('.naif-stat__ring')).not.toBeNull();
    expect(asOf?.textContent?.trim()).toBe('out of date');
  });

  it('six cells: six across, three, then two; the first of each row starts flush', () => {
    const { strip, stats } = setup();
    expect(strip.style.getPropertyValue('--naif-stat-cols-l')).toBe('6');
    expect(strip.style.getPropertyValue('--naif-stat-cols-m')).toBe('3');
    expect(strip.style.getPropertyValue('--naif-stat-cols-s')).toBe('2');
    const first = (size: string) =>
      stats()
        .map((s, i) => (s.classList.contains(`naif-stat--first-${size}`) ? i : -1))
        .filter((i) => i >= 0);
    expect(first('l')).toEqual([0]);
    expect(first('m')).toEqual([0, 3]);
    expect(first('s')).toEqual([0, 2, 4]);
    for (const stat of stats())
      expect(stat.style.getPropertyValue('--naif-stat-span-m'), 'no cell spans').toBe('1');
  });

  it('five cells leave no grey patch: the count divides, or the last cell spans the rest', () => {
    const { fixture, host, strip, stats } = setup();
    host.six.set(false);
    fixture.detectChanges();
    expect(stats().length).toBe(5);
    expect(strip.style.getPropertyValue('--naif-stat-cols-l'), 'one row of five').toBe('5');
    expect(strip.style.getPropertyValue('--naif-stat-cols-m')).toBe('3');
    expect(strip.style.getPropertyValue('--naif-stat-cols-s')).toBe('2');
    const last = stats()[4];
    expect(last.style.getPropertyValue('--naif-stat-span-l')).toBe('1');
    expect(last.style.getPropertyValue('--naif-stat-span-m'), '3 + 2: the last spans two').toBe(
      '2',
    );
    expect(last.style.getPropertyValue('--naif-stat-span-s'), '2 + 2 + 1: spans two').toBe('2');
  });
});
