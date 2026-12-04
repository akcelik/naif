import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NAIF_MASKS, NaifInputMask, naifMask } from './input-mask';

@Component({
  imports: [NaifField, NaifInputMask, ReactiveFormsModule],
  template: `<naif-field label="MAC address">
    <naif-input-mask [mask]="mac" uppercase [formControl]="value" />
  </naif-field>`,
})
class Host {
  mac = NAIF_MASKS.mac;
  value = new FormControl('001b44113ab7');
}

describe('NaifInputMask', () => {
  it('fits what is typed to the mask, dropping what does not fit', () => {
    expect(naifMask('001b44113ab7', NAIF_MASKS.mac, true)).toBe('00:1B:44:11:3A:B7');
    expect(naifMask('5321234567', NAIF_MASKS.phoneTr)).toBe('(532) 123 45 67');
    expect(naifMask('12x4', '99-99')).toBe('12-4');
  });

  it('writes the value formatted, both ways; the mask is the placeholder', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('naif-input-mask input') as HTMLInputElement;
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.value).toBe('00:1B:44:11:3A:B7');
    expect(input.placeholder).toBe('HH:HH:HH:HH:HH:HH');
    input.value = 'aabbcc';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('AA:BB:CC');
    expect(fixture.componentInstance.value.value).toBe('AA:BB:CC');
  });
});
