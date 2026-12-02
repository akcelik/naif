import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifMeter, NaifMeterSurface } from './meter';

@Component({
  imports: [NaifMeter],
  template: `
    <naif-meter
      [label]="label()"
      [value]="value()"
      [threshold]="threshold()"
      [surface]="surface()"
      [quiet]="quiet()"
      [progress]="progress()"
    />
  `,
})
class Host {
  label = signal('CPU');
  value = signal(42);
  threshold = signal<number | undefined>(70);
  surface = signal<NaifMeterSurface>('sheet');
  quiet = signal(false);
  progress = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const meter = (fixture.nativeElement as HTMLElement).querySelector('naif-meter') as HTMLElement;
  const q = (selector: string) => meter.querySelector(selector) as HTMLElement;
  return { fixture, host: fixture.componentInstance, meter, q };
}

describe('NaifMeter', () => {
  it('is a meter from 0 to 100, named by its label', () => {
    const { meter } = setup();
    expect(meter.getAttribute('role')).toBe('meter');
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('100');
    expect(meter.getAttribute('aria-valuenow')).toBe('42');
    expect(meter.getAttribute('aria-label')).toBe('CPU');
    expect(meter.getAttribute('aria-valuetext')).toBe('42.0%, threshold 70.0%');
  });

  it('writes the value to one decimal, the unit in its own span', () => {
    const { q } = setup();
    expect(q('.naif-meter__label').textContent).toBe('CPU');
    expect(q('.naif-meter__value').textContent).toBe('42.0%');
    expect(q('.naif-meter__unit').textContent, 'the unit apart').toBe('%');
  });

  it('fills to the value and stands the notch at the threshold', () => {
    const { q } = setup();
    expect(q('.naif-meter__fill').style.width).toBe('42%');
    expect(q('.naif-meter__notch').style.left, 'notch at the threshold').toBe('70%');
  });

  it('work under way is a progress meter: the class that draws the accent fill', () => {
    const { fixture, host, meter } = setup();
    expect(meter.classList).not.toContain('naif-meter--progress');
    host.progress.set(true);
    fixture.detectChanges();
    expect(meter.classList).toContain('naif-meter--progress');
  });

  it('no threshold, no notch and never over', () => {
    const { fixture, host, meter, q } = setup();
    host.threshold.set(undefined);
    host.value.set(95);
    fixture.detectChanges();
    expect(q('.naif-meter__notch')).toBeNull();
    expect(meter.classList.contains('naif-meter--over')).toBe(false);
    expect(meter.getAttribute('aria-valuetext')).toBe('95.0%');
  });

  it('is over only past the threshold', () => {
    const { fixture, host, meter } = setup();
    expect(meter.classList.contains('naif-meter--over'), '42 under 70').toBe(false);
    host.value.set(70);
    fixture.detectChanges();
    expect(meter.classList.contains('naif-meter--over'), 'at the threshold is not past it').toBe(
      false,
    );
    host.value.set(71);
    fixture.detectChanges();
    expect(meter.classList, '71 over 70').toContain('naif-meter--over');
    expect(meter.getAttribute('aria-valuetext')).toBe('71.0%, above the 70.0% threshold');
  });

  it('keeps a minimum width above zero, and none at zero', () => {
    const { fixture, host, meter, q } = setup();
    host.value.set(0.4);
    fixture.detectChanges();
    const fill = q('.naif-meter__fill');
    expect(fill.classList, '0.4% still shows').toContain('naif-meter__fill--some');
    expect(fill.style.width).toBe('0.4%');
    expect(meter.getAttribute('aria-valuenow')).toBe('0.4');
    expect(q('.naif-meter__value').textContent).toBe('0.4%');

    host.value.set(0);
    fixture.detectChanges();
    expect(fill.classList.contains('naif-meter__fill--some'), 'zero is empty').toBe(false);
  });

  it('clamps to 0–100', () => {
    const { fixture, host, meter, q } = setup();
    host.value.set(140);
    host.threshold.set(120);
    fixture.detectChanges();
    expect(meter.getAttribute('aria-valuenow')).toBe('100');
    expect(q('.naif-meter__fill').style.width).toBe('100%');
    expect(q('.naif-meter__notch').style.left).toBe('100%');
  });

  it('marks the ground surface and the quiet fill with classes', () => {
    const { fixture, host, meter } = setup();
    expect(meter.classList.contains('naif-meter--ground'), 'sheet by default').toBe(false);
    host.surface.set('ground');
    host.quiet.set(true);
    fixture.detectChanges();
    expect(meter.classList).toContain('naif-meter--ground');
    expect(meter.classList).toContain('naif-meter--quiet');
  });
});
