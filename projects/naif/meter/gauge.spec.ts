import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { NaifThresholds } from '@akcelik/naif/core';
import { NaifGauge, NaifGaugeStatus } from './gauge';

@Component({
  imports: [NaifGauge],
  template: `<naif-gauge
    label="CPU"
    [value]="value()"
    [thresholds]="thresholds()"
    [status]="status()"
    [stale]="stale()"
  />`,
})
class Host {
  value = signal<number | null>(42);
  thresholds = signal<NaifThresholds | null>({ warning: 70, critical: 90 });
  status = signal<NaifGaugeStatus | null>(null);
  stale = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const gauge = (fixture.nativeElement as HTMLElement).querySelector('naif-gauge') as HTMLElement;
  const set = (fn: (h: Host) => void) => {
    fn(fixture.componentInstance);
    fixture.detectChanges();
  };
  return { gauge, set };
}

describe('NaifGauge', () => {
  it('is a meter: its name, its value and where it stands from the threshold', () => {
    const { gauge } = setup();
    expect(gauge.getAttribute('role')).toBe('meter');
    expect(gauge.getAttribute('aria-label')).toBe('CPU');
    expect(gauge.getAttribute('aria-valuenow')).toBe('42');
    expect(gauge.getAttribute('aria-valuetext')).toBe('42%, threshold 70%');
    expect(gauge.querySelector('.naif-gauge__value')?.textContent).toBe('42%');
    expect(gauge.querySelector('.naif-gauge__unit')?.textContent).toBe('%');
    expect(gauge.querySelector('.naif-gauge__label')?.textContent).toBe('CPU');
    expect(gauge.querySelectorAll('.naif-gauge__notch').length).toBe(2);
  });

  it('turns amber past warning, red past critical; equal is not past', () => {
    const { gauge, set } = setup();
    set((h) => h.value.set(70));
    expect(gauge.classList.contains('naif-gauge--warning')).toBe(false);
    set((h) => h.value.set(71.5));
    expect(gauge.classList.contains('naif-gauge--warning')).toBe(true);
    expect(gauge.getAttribute('aria-valuetext')).toBe('71.5%, above the 70% threshold');
    set((h) => h.value.set(93));
    expect(gauge.classList.contains('naif-gauge--critical')).toBe(true);
    expect(gauge.classList.contains('naif-gauge--warning')).toBe(false);
    expect(gauge.getAttribute('aria-valuetext')).toBe('93%, above the 90% threshold');
  });

  it('takes its colour outright from status', () => {
    const { gauge, set } = setup();
    set((h) => {
      h.thresholds.set(null);
      h.status.set('critical');
    });
    expect(gauge.classList.contains('naif-gauge--critical')).toBe(true);
    expect(gauge.querySelectorAll('.naif-gauge__notch').length).toBe(0);
    expect(gauge.getAttribute('aria-valuetext')).toBe('42%');
  });

  it('draws the fill up to the value, never thinner than 2 px, none at zero', () => {
    const { gauge, set } = setup();
    const fill = () => gauge.querySelector('.naif-gauge__fill');
    const r = Number(gauge.querySelector('.naif-gauge__track')!.getAttribute('r'));
    const [part] = fill()!.getAttribute('stroke-dasharray')!.split(' ').map(Number);
    expect(part).toBeCloseTo(0.42 * 0.75 * 2 * Math.PI * r, 1);
    set((h) => h.value.set(0.1));
    expect(fill()!.getAttribute('stroke-dasharray')!.startsWith('2 ')).toBe(true);
    set((h) => h.value.set(0));
    expect(fill()).toBeNull();
    set((h) => h.value.set(140));
    expect(gauge.getAttribute('aria-valuenow')).toBe('100');
  });

  it('never read is no value, stale is grey and never an alarm', () => {
    const { gauge, set } = setup();
    set((h) => h.value.set(null));
    expect(gauge.getAttribute('aria-valuenow')).toBeNull();
    expect(gauge.getAttribute('role'), 'a meter must have a value').toBe('img');
    expect(gauge.getAttribute('aria-valuetext')).toBeNull();
    expect(gauge.getAttribute('aria-label')).toMatch(/, Not read$/);
    expect(gauge.querySelector('.naif-gauge__value')?.textContent).toBe('—');
    set((h) => {
      h.value.set(95);
      h.stale.set(true);
    });
    expect(gauge.classList.contains('naif-gauge--critical')).toBe(false);
    expect(gauge.classList.contains('naif-gauge--stale')).toBe(true);
    expect(gauge.getAttribute('aria-valuetext')).toBe('95%, out of date');
  });

  it("takes UIStruct's thickness and keeps the meter's line", () => {
    const fixture = TestBed.createComponent(NaifGauge);
    fixture.componentRef.setInput('thickness', 20);
    fixture.componentRef.setInput('value', 50);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.naif-gauge__track')?.getAttribute('stroke-width')).toBeNull();
    expect(el.getAttribute('aria-label')).toBe('Gauge');
  });
});
