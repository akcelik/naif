import { Component, LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { NaifProgress } from './progress';

@Component({
  imports: [NaifProgress],
  template: `
    <naif-progress
      class="full"
      label="Uploading"
      [value]="value()"
      valueText="1.2 GB of 4.0 GB"
      note="About 2 minutes left"
    />
    <naif-progress class="unknown" label="Collecting the bundle" />
    <naif-progress class="row" label="Restore of SQL-PRD-01" [value]="64.25" inline note="unseen" />
    <naif-progress class="edges" label="Copy" [value]="edge()" />
    <naif-progress class="ground" label="Copy" [value]="10" surface="ground" />
  `,
})
class Host {
  value = signal<number | null>(30);
  edge = signal<number>(140);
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
  it('is a progress bar named by its label', () => {
    const { bar } = setup();
    expect(bar('full').getAttribute('role')).toBe('progressbar');
    expect(bar('full').getAttribute('aria-label')).toBe('Uploading');
    expect(bar('full').querySelector('.naif-progress__label')?.textContent).toBe('Uploading');
  });

  it('says the share, and the other words for it with it', () => {
    const { bar } = setup();
    const b = bar('full');
    expect(b.getAttribute('aria-valuemin')).toBe('0');
    expect(b.getAttribute('aria-valuemax')).toBe('100');
    expect(b.getAttribute('aria-valuenow')).toBe('30');
    expect(b.getAttribute('aria-valuetext')).toBe('30%, 1.2 GB of 4.0 GB');
    expect(b.querySelector('.naif-progress__text')?.textContent).toBe('1.2 GB of 4.0 GB');
    expect(b.querySelector('.naif-progress__value')?.textContent).toBe('30%');
    expect(b.querySelector('.naif-progress__unit')?.textContent).toBe('%');
  });

  it('fills the track to the share, in the accent', () => {
    const { fill } = setup();
    expect(fill('full').style.width).toBe('30%');
    expect(fill('full').classList).toContain('naif-progress__fill--some');
    expect(fill('full').classList).not.toContain('naif-progress__fill--drift');
  });

  it('describes itself by its note', () => {
    const { bar } = setup();
    const note = bar('full').querySelector('.naif-progress__note') as HTMLElement;
    expect(note.textContent).toBe('About 2 minutes left');
    expect(bar('full').getAttribute('aria-describedby')).toBe(note.id);
    expect(note.id).toMatch(/^naif-progress-\d+-note$/);
  });

  it('drifts when the share is not known, and says no number', () => {
    const { bar, fill } = setup();
    const b = bar('unknown');
    for (const a of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'])
      expect(b.hasAttribute(a), a).toBe(false);
    expect(fill('unknown').classList).toContain('naif-progress__fill--drift');
    expect(fill('unknown').style.width).toBe('');
    expect(b.querySelector('.naif-progress__share'), 'no share shown').toBeNull();
  });

  it('goes from known to not known and back', () => {
    const { fixture, host, bar, fill } = setup();
    host.value.set(null);
    fixture.detectChanges();
    expect(bar('full').hasAttribute('aria-valuenow')).toBe(false);
    expect(bar('full').getAttribute('aria-valuetext')).toBe('1.2 GB of 4.0 GB');
    expect(fill('full').classList).toContain('naif-progress__fill--drift');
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
