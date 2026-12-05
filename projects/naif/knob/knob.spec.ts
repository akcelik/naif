import { Component, signal } from '@angular/core';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifKnob, NaifKnobStatus } from './knob';

@Component({
  imports: [NaifField, NaifKnob, ReactiveFormsModule],
  template: `<naif-field label="Fan speed" [error]="error()">
      <naif-knob [min]="0" [max]="100" [step]="5" [formControl]="fan" />
    </naif-field>
    <naif-knob [min]="1" [max]="10" label="Weight" [formControl]="weight" />`,
})
class Host {
  error = signal('');
  fan = new FormControl(40);
  weight = new FormControl(3);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const inputs = el.querySelectorAll<HTMLInputElement>('input[type="range"]');
  const key = (input: HTMLInputElement, k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, cancelable: true });
    input.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return { fixture, el, host: fixture.componentInstance, fan: inputs[0], weight: inputs[1], key };
}

@Component({
  imports: [NaifKnob, NaifInput],
  template: `<naif-knob label="Queue depth" /><input naif-input />`,
})
class Alone {}

@Component({
  imports: [NaifKnob],
  template: `<naif-knob label="Fan duty" [status]="status()" [thickness]="12" />`,
})
class Toned {
  status = signal<NaifKnobStatus>('accent');
}

describe('NaifKnob', () => {
  it('is a native range under the dial, named by the field, its own plate', () => {
    const { el, fan, weight } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(fan.id);
    expect(fan.min).toBe('0');
    expect(fan.max).toBe('100');
    expect(fan.step).toBe('5');
    expect(fan.value).toBe('40');
    expect(fan.getAttribute('aria-label')).toBeNull();
    expect(el.querySelector('.naif-field--bare')).toBeTruthy();
    expect(el.querySelector('.naif-knob__num')?.textContent).toBe('40');
    expect(el.querySelector('.naif-knob__center')?.getAttribute('aria-hidden')).toBe('true');
    // Outside a field its label is its name, written under the dial.
    expect(weight.getAttribute('aria-label')).toBe('Weight');
    const written = el.querySelectorAll('.naif-knob__label');
    expect(written.length).toBe(1);
    expect(written[0].textContent).toBe('Weight');
    expect(written[0].getAttribute('aria-hidden')).toBe('true');
  });

  it('turns with the keys: arrows a step, pages ten, Home and End the ends', () => {
    const { host, fan, key } = setup();
    expect(key(fan, 'ArrowUp').defaultPrevented).toBe(true);
    expect(host.fan.value).toBe(45);
    key(fan, 'ArrowLeft');
    key(fan, 'ArrowLeft');
    expect(host.fan.value).toBe(35);
    key(fan, 'PageUp');
    expect(host.fan.value).toBe(85);
    key(fan, 'PageUp');
    expect(host.fan.value).toBe(100);
    key(fan, 'Home');
    expect(host.fan.value).toBe(0);
    key(fan, 'End');
    expect(host.fan.value).toBe(100);
    expect(fan.value).toBe('100');
    expect(key(fan, 'Tab').defaultPrevented).toBe(false);
  });

  it('turns with a drag up and with the wheel, held to the step', () => {
    const { fixture, el, host, fan } = setup();
    const dial = el.querySelector('.naif-knob__dial') as HTMLElement;
    dial.dispatchEvent(new PointerEvent('pointerdown', { clientY: 200, cancelable: true }));
    expect(document.activeElement === fan || !fan.isConnected).toBe(true);
    window.dispatchEvent(new PointerEvent('pointermove', { clientY: 170 }));
    fixture.detectChanges();
    // 30 px of 150 is a fifth of the range: 40 + 20.
    expect(host.fan.value).toBe(60);
    window.dispatchEvent(new PointerEvent('pointermove', { clientY: 168 }));
    expect(host.fan.value).toBe(60);
    window.dispatchEvent(new PointerEvent('pointerup'));
    window.dispatchEvent(new PointerEvent('pointermove', { clientY: 0 }));
    expect(host.fan.value).toBe(60);
    expect(host.fan.touched).toBe(true);
    const wheel = new WheelEvent('wheel', { deltaY: -10, cancelable: true });
    dial.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(host.fan.value).toBe(65);
  });

  it('draws the arc up to the value and the tick where it stands', () => {
    const { fixture, el, host } = setup();
    const value = el.querySelector('.naif-knob__value') as SVGCircleElement;
    const [part, whole] = value.getAttribute('stroke-dasharray')!.split(' ').map(Number);
    const r = Number(value.getAttribute('r'));
    expect(whole).toBeCloseTo(2 * Math.PI * r, 1);
    expect(part).toBeCloseTo(0.4 * 0.75 * whole, 1);
    host.fan.setValue(0);
    fixture.detectChanges();
    expect(value.getAttribute('stroke-dasharray')!.startsWith('0 ')).toBe(true);
    // At the least value the tick stands at the lower left.
    const tick = el.querySelector('.naif-knob__tick')!;
    expect(Number(tick.getAttribute('x1'))).toBeLessThan(48);
    expect(Number(tick.getAttribute('y1'))).toBeGreaterThan(48);
  });

  it('is a form control both ways, off when the form says so', () => {
    const { fixture, el, host, fan, key } = setup();
    host.fan.setValue(250);
    fixture.detectChanges();
    expect(el.querySelector('.naif-knob__num')?.textContent).toBe('100');
    host.fan.disable();
    fixture.detectChanges();
    expect(fan.disabled).toBe(true);
    expect(el.querySelector('.naif-knob--off')).toBeTruthy();
    expect(el.querySelector('.naif-field__plate')?.getAttribute('aria-disabled')).toBe('true');
    key(fan, 'Home');
    expect(fan.value).toBe('100');
  });

  it('wires the field error onto the input', () => {
    const { fixture, el, fan } = setup();
    fixture.componentInstance.error.set('Above the limit.');
    fixture.detectChanges();
    expect(fan.getAttribute('aria-invalid')).toBe('true');
    const error = el.querySelector('.naif-field__error')!;
    expect(fan.getAttribute('aria-describedby')).toContain(error.id);
  });

  it('stands outside a field when its label names it; a nameless input is still told', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Alone);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls
      .map((c) => String(c[0]))
      .filter((w) => w.startsWith('[naif-field]'));
    expect(said, 'the input only, not the knob').toHaveLength(1);
    warn.mockRestore();
    naifForgetWarnings();
  });

  it('takes UIStruct’s status words; accent is the interaction’s and writes nothing', () => {
    const fixture = TestBed.createComponent(Toned);
    fixture.detectChanges();
    const knob = (fixture.nativeElement as HTMLElement).querySelector('naif-knob')!;
    expect(knob.hasAttribute('data-naif-status')).toBe(false);
    for (const status of ['success', 'warning', 'critical'] as const) {
      fixture.componentInstance.status.set(status);
      fixture.detectChanges();
      expect(knob.getAttribute('data-naif-status')).toBe(status);
    }
  });

  it('takes UIStruct’s thickness and keeps the meter’s 2 px line', () => {
    const fixture = TestBed.createComponent(Toned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const value = el.querySelector('.naif-knob__value')!;
    expect(value.hasAttribute('stroke-width')).toBe(false);
    // The radius is the size's, not the thickness's: the arc does not move inwards.
    expect(Number(value.getAttribute('r'))).toBe(96 / 2 - 5 - 2);
  });
});
