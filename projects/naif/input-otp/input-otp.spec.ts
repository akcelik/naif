import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifInputOtp } from './input-otp';

@Component({
  imports: [NaifField, NaifInputOtp, ReactiveFormsModule],
  template: `<naif-field label="Code" hint="Sent to your phone.">
    <naif-input-otp [length]="6" [groupSize]="3" [formControl]="code" />
  </naif-field>`,
})
class Host {
  code = new FormControl('');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const cells = Array.from(el.querySelectorAll('.naif-input-otp__cell')) as HTMLInputElement[];
  const type = (i: number, value: string) => {
    cells[i].value = value;
    cells[i].dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  return { fixture, el, cells, type, host: fixture.componentInstance };
}

describe('NaifInputOtp', () => {
  it('a group named by the field, each cell its place, the label for the first', () => {
    const { el, cells } = setup();
    expect(cells.length).toBe(6);
    const group = el.querySelector('[role="group"]') as HTMLElement;
    expect(group.getAttribute('aria-label')).toBe('Code');
    expect(el.querySelector('label')?.getAttribute('for')).toBe(cells[0].id);
    expect(cells[0].getAttribute('autocomplete')).toBe('one-time-code');
    expect(cells[1].getAttribute('aria-label')).toBe('Character 2 of 6');
    expect(cells[1].getAttribute('aria-describedby')).toBeTruthy();
    expect(el.querySelectorAll('.naif-input-otp__sep').length).toBe(1);
    expect(el.querySelector('.naif-field--bare')).toBeTruthy();
  });

  it('a character moves the caret on; Backspace on an empty cell goes back', () => {
    const { fixture, cells, type, host } = setup();
    cells[0].focus();
    type(0, '4');
    expect(document.activeElement).toBe(cells[1]);
    type(1, '2');
    expect(host.code.value).toBe('42');
    cells[2].focus();
    cells[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(cells[1]);
    expect(host.code.value).toBe('4');
  });

  it('a code pasted or filled in by the system spreads over the cells', () => {
    const { fixture, cells, type, host } = setup();
    type(0, '913482');
    expect(host.code.value).toBe('913482');
    expect(cells.map((c) => c.value).join('')).toBe('913482');
    const paste = new Event('paste', { cancelable: true }) as ClipboardEvent;
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '123 456' } });
    cells[3].dispatchEvent(paste);
    fixture.detectChanges();
    expect(host.code.value).toBe('123456');
  });

  it('is a form control, both ways', () => {
    const { fixture, cells, host } = setup();
    host.code.setValue('777000');
    fixture.detectChanges();
    expect(cells[2].value).toBe('7');
    host.code.disable();
    fixture.detectChanges();
    expect(cells.every((c) => c.disabled)).toBe(true);
  });
});

describe('NaifInputOtp size (K-61)', () => {
  it('alone, the size is the cells’ height; isDisabled merges the form', () => {
    const fixture = TestBed.createComponent(NaifInputOtp);
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-naif-size')).toBe('lg');
    const otp = fixture.componentInstance;
    expect(otp.isDisabled()).toBe(false);
    otp.setDisabledState(true);
    expect(otp.isDisabled()).toBe(true);
  });
});
