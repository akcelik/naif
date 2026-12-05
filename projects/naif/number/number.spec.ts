import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifNumber } from './number';

@Component({
  imports: [NaifField, NaifNumber, ReactiveFormsModule],
  template: `<naif-field label="Virtual processors" unit="vCPU" [required]="required()">
    <naif-number [min]="1" [max]="16" [step]="2" [formControl]="n" />
  </naif-field>`,
})
class Host {
  n = new FormControl<number | null>(4);
  required = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('naif-number input') as HTMLInputElement;
  const [minus, plus] = Array.from(
    el.querySelectorAll('naif-number button'),
  ) as HTMLButtonElement[];
  const key = (k: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true }));
    fixture.detectChanges();
  };
  return { fixture, el, input, minus, plus, key, host: fixture.componentInstance };
}

describe('NaifNumber', () => {
  it('a spinbutton named by the field, its bounds and value said', () => {
    const { el, input } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('role')).toBe('spinbutton');
    expect(input.getAttribute('aria-valuemin')).toBe('1');
    expect(input.getAttribute('aria-valuemax')).toBe('16');
    expect(input.getAttribute('aria-valuenow')).toBe('4');
    expect(input.value).toBe('4');
  });

  it('says the field is required on the spinbutton itself', () => {
    const { fixture, input, host } = setup();
    expect(input.hasAttribute('aria-required')).toBe(false);
    host.required.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.naif-field__required'), 'the mark').not.toBeNull();
    expect(input.getAttribute('aria-required')).toBe('true');
  });

  it('steps by the keys, held to the bounds', () => {
    const { input, key, host } = setup();
    key('ArrowUp');
    expect(host.n.value).toBe(6);
    key('ArrowDown');
    expect(host.n.value).toBe(4);
    key('PageUp');
    expect(host.n.value).toBe(16);
    key('Home');
    expect(host.n.value).toBe(1);
    key('End');
    expect(input.value).toBe('16');
  });

  it('− and + step for the pointer, out of the tab order, off at the bounds', () => {
    const { fixture, minus, plus, key, host } = setup();
    expect(minus.getAttribute('aria-label')).toBe('Decrement');
    expect(plus.getAttribute('aria-label')).toBe('Increment');
    expect(plus.getAttribute('tabindex')).toBe('-1');
    plus.click();
    fixture.detectChanges();
    expect(host.n.value).toBe(6);
    key('End');
    expect(plus.getAttribute('aria-disabled') === 'true' || plus.disabled).toBe(true);
  });

  it('typing is free; leaving the field holds it to the bounds or takes it back', () => {
    const { fixture, input, host } = setup();
    input.value = '-';
    input.dispatchEvent(new Event('input'));
    expect(host.n.value).toBe(4);
    input.value = '40';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(host.n.value).toBe(16);
    expect(input.value).toBe('16');
    input.value = 'x';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(input.value).toBe('16');
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(host.n.value).toBeNull();
  });

  it("the steps stand after the field's unit", () => {
    const { el } = setup();
    const plate = el.querySelector('.naif-field__plate') as HTMLElement;
    const steps = el.querySelector('.naif-number__steps') as HTMLElement;
    expect(plate.querySelector('.naif-field__unit')?.textContent).toBe('vCPU');
    expect(getComputedStyle(steps).order).toBe('1');
  });

  it("off, the plate says so: its unit is read as an inactive control's text", () => {
    const { fixture, el, host } = setup();
    const plate = el.querySelector('.naif-field__plate') as HTMLElement;
    expect(plate.hasAttribute('aria-disabled')).toBe(false);
    host.n.disable();
    fixture.detectChanges();
    expect(plate.getAttribute('aria-disabled')).toBe('true');
  });
});

/** Outside a field (K-61): a plate of its own, sized. */
@Component({
  imports: [NaifNumber],
  template: `<naif-number ariaLabel="Replicas" size="lg" [min]="1" />`,
})
class AloneNumber {}

describe('NaifNumber outside a field (K-61)', () => {
  it('is a plate of its own, of its size', () => {
    const fixture = TestBed.createComponent(AloneNumber);
    fixture.detectChanges();
    const host = (fixture.nativeElement as HTMLElement).querySelector('naif-number')!;
    expect(host.classList).toContain('naif-alone');
    expect(host.getAttribute('data-naif-size')).toBe('lg');
    expect(host.querySelector('input')!.getAttribute('aria-label')).toBe('Replicas');
  });
});
