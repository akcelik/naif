import { Component, LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import type { NaifThresholds } from '@akcelik/naif/core';
import {
  NaifProgress,
  type NaifProgressMarker,
  type NaifProgressSegment,
  type NaifProgressStatus,
} from './progress';

@Component({
  imports: [NaifProgress],
  template: `
    <naif-progress
      class="full"
      label="Uploading"
      [value]="value()"
      visibleLabel
      showValue
      valueText="1.2 GB of 4.0 GB"
      description="About 2 minutes left"
    />
    <naif-progress class="plain" label="CPU" [value]="72" />
    <naif-progress class="unknown" label="Collecting the bundle" indeterminate />
    <naif-progress
      class="row"
      label="Restore of SQL-PRD-01"
      [value]="64.25"
      inline
      caption="unseen"
    />
    <naif-progress class="edges" label="Copy" [value]="edge()" />
    <naif-progress class="ground" label="Copy" [value]="10" surface="ground" />
    <naif-progress
      class="toned"
      label="Memory"
      [value]="tonedValue()"
      [status]="status()"
      [thresholds]="thresholds()"
      showValue
    />
    <naif-progress
      class="uistruct"
      label="Memory"
      ariaLabel="Memory of cluster DC2"
      [value]="61"
      visibleLabel
      showValue
      caption="219 GB free across 2 nodes"
      [captionStatus]="captionStatus()"
    />
    <naif-progress class="end" label="CSV01" [value]="40" showValue valuePosition="end" />
    <naif-progress class="stacked" label="Memory" [segments]="segments()" [markers]="markers()" />
    <naif-progress class="unread" label="Volume" [value]="null" showValue [unreadText]="unread()" />
    <naif-progress class="nameless" />
  `,
})
class Host {
  value = signal<number | null>(30);
  edge = signal<number>(140);
  tonedValue = signal(50);
  status = signal<NaifProgressStatus>('accent');
  thresholds = signal<NaifThresholds | null>(null);
  captionStatus = signal<NaifProgressStatus | null>(null);
  segments = signal<NaifProgressSegment[] | null>([
    { value: 61, label: 'Used' },
    { value: 60, label: 'Arriving', status: 'warning' },
  ]);
  markers = signal<NaifProgressMarker[] | null>(null);
  unread = signal<string | undefined>(undefined);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const bar = (name: string) => el.querySelector(`naif-progress.${name}`) as HTMLElement;
  const fill = (name: string) => bar(name).querySelector('.naif-progress__fill') as HTMLElement;
  return { fixture, host: fixture.componentInstance, bar, fill };
}

describe('NaifProgress', () => {
  it('is a progress bar named by its label, shown only when asked (UIStruct)', () => {
    const { bar } = setup();
    expect(bar('full').getAttribute('role')).toBe('progressbar');
    expect(bar('full').getAttribute('aria-label')).toBe('Uploading');
    expect(bar('full').querySelector('.naif-progress__label')?.textContent).toBe('Uploading');
    // Plain by default: one line, nothing above or under it.
    expect(bar('plain').getAttribute('aria-label')).toBe('CPU');
    expect(bar('plain').querySelector('.naif-progress__head')).toBeNull();
    expect(bar('plain').querySelector('.naif-progress__share')).toBeNull();
    expect(bar('plain').querySelector('.naif-progress__note')).toBeNull();
    expect(bar('plain').querySelectorAll('.naif-progress__fill')).toHaveLength(1);
  });

  it('needs no label: the name comes from NaifText', () => {
    const { bar } = setup();
    expect(bar('nameless').getAttribute('aria-label')).toBe('Progress');
    expect(bar('nameless').getAttribute('aria-valuenow')).toBe('0');
  });

  it('takes ariaLabel as its name, apart from the visible label', () => {
    const { bar } = setup();
    const b = bar('uistruct');
    expect(b.getAttribute('aria-label')).toBe('Memory of cluster DC2');
    expect(b.querySelector('.naif-progress__label')?.textContent).toBe('Memory');
  });

  it('says the share, and shows valueText in its place', () => {
    const { bar } = setup();
    const b = bar('full');
    expect(b.getAttribute('aria-valuemin')).toBe('0');
    expect(b.getAttribute('aria-valuemax')).toBe('100');
    expect(b.getAttribute('aria-valuenow')).toBe('30');
    expect(b.getAttribute('aria-valuetext')).toBe('30%, 1.2 GB of 4.0 GB');
    expect(b.querySelector('.naif-progress__text')?.textContent).toBe('1.2 GB of 4.0 GB');
    expect(b.querySelector('.naif-progress__share .naif-progress__value')).toBeNull();
  });

  it('showValue without valueText prints the share', () => {
    const { bar } = setup();
    const value = bar('toned').querySelector('.naif-progress__value');
    expect(value?.textContent).toBe('50%');
    expect(value?.querySelector('.naif-progress__unit')?.textContent).toBe('%');
  });

  it('fills the track to the share, in the accent', () => {
    const { fill, bar } = setup();
    expect(fill('full').style.width).toBe('30%');
    expect(fill('full').classList).toContain('naif-progress__fill--some');
    expect(fill('full').classList).not.toContain('naif-progress__fill--drift');
    expect(bar('full').className).not.toMatch(/naif-progress--(neutral|success|warning|critical)/);
  });

  it('describes itself by its description, or by UIStruct’s caption', () => {
    const { bar } = setup();
    const note = bar('full').querySelector('.naif-progress__note') as HTMLElement;
    expect(note.textContent?.trim()).toBe('About 2 minutes left');
    expect(bar('full').getAttribute('aria-describedby')).toBe(note.id);
    expect(note.id).toMatch(/^naif-progress-\d+-note$/);
    const caption = bar('uistruct').querySelector('.naif-progress__note') as HTMLElement;
    expect(caption.textContent?.trim()).toBe('219 GB free across 2 nodes');
  });

  it('captionStatus colours the description, and nothing else', () => {
    const { fixture, host, bar } = setup();
    const note = () => bar('uistruct').querySelector('.naif-progress__note')!;
    expect(note().classList).toContain('naif-progress__note--none');
    host.captionStatus.set('critical');
    fixture.detectChanges();
    expect(note().classList).toContain('naif-progress__note--critical');
    expect(bar('uistruct').classList).not.toContain('naif-progress--critical');
  });

  it('indeterminate drifts, says it is running, and says no number', () => {
    const { bar, fill } = setup();
    const b = bar('unknown');
    for (const a of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'])
      expect(b.hasAttribute(a), a).toBe(false);
    expect(b.getAttribute('aria-valuetext')).toBe('In progress');
    expect(fill('unknown').classList).toContain('naif-progress__fill--drift');
  });

  it('a null value was never read: no fill, no colour, "Not read" instead of a number', () => {
    const { fixture, host, bar } = setup();
    const b = bar('unread');
    expect(b.querySelector('.naif-progress__fill')).toBeNull();
    expect(b.classList).toContain('naif-progress--unread');
    expect(b.hasAttribute('aria-valuenow')).toBe(false);
    expect(b.getAttribute('aria-valuetext')).toBe('Not read');
    expect(b.querySelector('.naif-progress__text')?.textContent).toBe('Not read');
    host.unread.set('Okunmadı');
    fixture.detectChanges();
    expect(b.querySelector('.naif-progress__text')?.textContent).toBe('Okunmadı');
  });

  it('an unread bar never looks like 0%: its track is the dashed line (K-73)', () => {
    const { fixture, host, bar } = setup();
    const track = (name: string) => bar(name).querySelector('.naif-progress__track') as HTMLElement;
    expect(track('unread').classList).toContain('naif-progress__track--unread');
    // The engine under test does not cascade a shorthand with var(); read the rule.
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toMatch(/\.naif-progress__track--unread\s*\{[^}]*1px dashed/);
    host.value.set(0);
    fixture.detectChanges();
    expect(track('full').classList, 'a real zero keeps the plain track').not.toContain(
      'naif-progress__track--unread',
    );
  });

  it('an empty unreadText says nothing; the dashed track stays (K-73)', () => {
    const { fixture, host, bar } = setup();
    host.unread.set('');
    fixture.detectChanges();
    const b = bar('unread');
    expect(b.querySelector('.naif-progress__text')?.textContent).toBe('');
    expect(b.hasAttribute('aria-valuetext')).toBe(false);
    expect(b.querySelector('.naif-progress__track--unread')).toBeTruthy();
  });

  it('a real zero is still a real zero', () => {
    const { fixture, host, bar, fill } = setup();
    host.value.set(0);
    fixture.detectChanges();
    expect(bar('full').getAttribute('aria-valuenow')).toBe('0');
    expect(fill('full').style.width).toBe('0%');
    expect(fill('full').classList).not.toContain('naif-progress__fill--some');
  });

  it('goes from read to not read and back', () => {
    const { fixture, host, bar, fill } = setup();
    host.value.set(null);
    fixture.detectChanges();
    expect(bar('full').hasAttribute('aria-valuenow')).toBe(false);
    expect(bar('full').getAttribute('aria-valuetext')).toBe('1.2 GB of 4.0 GB');
    expect(fill('full')).toBeNull();
    host.value.set(80);
    fixture.detectChanges();
    expect(bar('full').getAttribute('aria-valuenow')).toBe('80');
    expect(fill('full').style.width).toBe('80%');
  });

  it('keeps the share inside 0–100', () => {
    const { fixture, host, bar, fill } = setup();
    expect(bar('edges').getAttribute('aria-valuenow')).toBe('100');
    expect(fill('edges').style.width).toBe('100%');
    host.edge.set(-5);
    fixture.detectChanges();
    expect(bar('edges').getAttribute('aria-valuenow')).toBe('0');
    expect(fill('edges').classList).not.toContain('naif-progress__fill--some');
  });

  it('takes its status colour', () => {
    const { fixture, host, bar } = setup();
    for (const s of ['neutral', 'success', 'warning', 'critical'] as const) {
      host.status.set(s);
      fixture.detectChanges();
      expect(bar('toned').classList, s).toContain(`naif-progress--${s}`);
    }
  });

  it('thresholds colour it by its value; equal is not past, and below is quiet', () => {
    const { fixture, host, bar } = setup();
    const tone = () =>
      [...bar('toned').classList].find((c) =>
        /naif-progress--(neutral|accent|success|warning|critical)/.test(c),
      ) ?? 'accent';
    host.thresholds.set({ warning: 70, critical: 90 });
    host.tonedValue.set(50);
    fixture.detectChanges();
    expect(tone()).toBe('naif-progress--neutral');
    host.tonedValue.set(70);
    fixture.detectChanges();
    expect(tone()).toBe('naif-progress--neutral');
    host.tonedValue.set(71);
    fixture.detectChanges();
    expect(tone()).toBe('naif-progress--warning');
    host.tonedValue.set(95);
    fixture.detectChanges();
    expect(tone()).toBe('naif-progress--critical');
    // An explicit status is the base below the thresholds.
    host.status.set('success');
    host.tonedValue.set(10);
    fixture.detectChanges();
    expect(tone()).toBe('naif-progress--success');
  });

  it('stacks segments, clamps their sum to the track, and names them to a screen reader', () => {
    const { bar } = setup();
    const fills = [...bar('stacked').querySelectorAll<HTMLElement>('.naif-progress__fill')];
    expect(fills.map((f) => f.style.width)).toEqual(['61%', '39%']);
    expect(fills[1].classList).toContain('naif-progress__fill--warning');
    expect(fills[0].classList).toContain('naif-progress__fill--accent');
    expect(bar('stacked').getAttribute('aria-valuetext')).toBe('Used 61%, Arriving 60%');
  });

  it('draws a notch per marker, hidden from assistive technology, and says it after the value', () => {
    const { fixture, host, bar } = setup();
    expect(bar('stacked').querySelector('.naif-progress__marker')).toBeNull();
    host.segments.set(null);
    host.markers.set([
      { value: 80, label: 'rebalance at', status: 'warning' },
      { value: 120, label: 'limit', valueText: '5 minutes' },
    ]);
    fixture.detectChanges();
    const marks = [...bar('stacked').querySelectorAll<HTMLElement>('.naif-progress__marker')];
    expect(marks).toHaveLength(2);
    expect(marks[0].style.insetInlineStart).toBe('80%');
    expect(marks[1].style.insetInlineStart).toBe('100%');
    expect(marks[0].classList).toContain('naif-progress__marker--warning');
    expect(marks[1].classList).toContain('naif-progress__marker--none');
    expect(marks.every((m) => m.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(bar('stacked').getAttribute('aria-valuetext')).toBe(
      '0%, rebalance at 80%, limit 5 minutes',
    );
  });

  it('valuePosition "end" puts the value after the line, in a fixed room', () => {
    const { bar } = setup();
    const b = bar('end');
    expect(b.classList).toContain('naif-progress--end');
    expect(b.querySelector('.naif-progress__head')).toBeNull();
    const parts = Array.from(b.children).map((c) => c.className);
    expect(parts).toEqual(['naif-progress__track', 'naif-progress__share']);
    expect(b.querySelector('.naif-progress__value')?.textContent).toBe('40%');
  });

  it('in a row is a line and the share after it; the name is said, not shown', () => {
    const { bar } = setup();
    const b = bar('row');
    expect(b.classList).toContain('naif-progress--inline');
    expect(b.querySelector('.naif-progress__head')).toBeNull();
    expect(b.querySelector('.naif-progress__note'), 'no note in a row').toBeNull();
    expect(b.hasAttribute('aria-describedby')).toBe(false);
    expect(b.getAttribute('aria-label')).toBe('Restore of SQL-PRD-01');
    const parts = Array.from(b.children).map((c) => c.className);
    expect(parts).toEqual(['naif-progress__track', 'naif-progress__share']);
    expect(b.querySelector('.naif-progress__value:not(.naif-progress__ghost)')?.textContent).toBe(
      '64.3%',
    );
  });

  it('in a row keeps the room of the widest share, so the lines of a column align', () => {
    const { bar } = setup();
    const ghost = bar('row').querySelector('.naif-progress__ghost') as HTMLElement;
    expect(ghost.textContent).toBe('100%');
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    expect(ghost.parentElement?.classList).toContain('naif-progress__room');
    expect(bar('full').querySelector('.naif-progress__ghost'), 'not above a line').toBeNull();
  });

  it('takes the ground’s tone on the ground', () => {
    const { bar } = setup();
    expect(bar('ground').classList).toContain('naif-progress--ground');
    expect(bar('full').classList).not.toContain('naif-progress--ground');
  });

  it('writes the share in the app’s locale', () => {
    registerLocaleData(localeTr);
    TestBed.overrideProvider(LOCALE_ID, { useValue: 'tr' });
    const { bar } = setup();
    const row = bar('row');
    expect(row.querySelector('.naif-progress__value:not(.naif-progress__ghost)')?.textContent).toBe(
      '64,3%',
    );
    expect(row.querySelector('.naif-progress__ghost')?.textContent).toBe('100%');
  });
});
