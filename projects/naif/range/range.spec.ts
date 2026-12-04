import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifRange } from './range';

@Component({
  imports: [NaifField, NaifRange, ReactiveFormsModule],
  template: `<naif-field label="Rebalance above">
    <naif-range
      [min]="5"
      [max]="50"
      [step]="5"
      showValue
      [valueFormat]="pct"
      [formControl]="spread"
    />
  </naif-field>`,
})
class Host {
  pct = (v: number) => `${v}%`;
  spread = new FormControl(20);
}

describe('NaifRange', () => {
  it('the native range, named by the field, its value said as written', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input[type="range"]') as HTMLInputElement;
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.min).toBe('5');
    expect(input.max).toBe('50');
    expect(input.step).toBe('5');
    expect(input.value).toBe('20');
    expect(input.getAttribute('aria-valuetext')).toBe('20%');
    expect(el.querySelector('.naif-range__value')?.textContent).toBe('20%');
    expect(el.querySelector('.naif-field--bare')).toBeTruthy();
    const fill = el.querySelector('.naif-range__fill') as HTMLElement;
    expect(fill.style.getPropertyValue('--naif-range-fill')).toBe(String(15 / 45));
  });

  it('is a form control, both ways', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input[type="range"]') as HTMLInputElement;
    input.value = '35';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.spread.value).toBe(35);
    expect(input.getAttribute('aria-valuetext')).toBe('35%');
    fixture.componentInstance.spread.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(el.querySelector('.naif-range--off')).toBeTruthy();
  });
});
