import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifPassword, naifPasswordScore } from './password';

@Component({
  imports: [NaifField, NaifPassword, ReactiveFormsModule],
  template: `<naif-field label="Password">
      <naif-password [formControl]="pw" (capsLock)="caps.set($event)" />
    </naif-field>
    <naif-field label="New password">
      <naif-password class="next" meter autocomplete="new-password" />
    </naif-field>`,
})
class Host {
  pw = new FormControl('');
  caps = signal<boolean | null>(null);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('naif-password input') as HTMLInputElement;
  const eye = el.querySelector('naif-password button') as HTMLButtonElement;
  const next = el.querySelector('naif-password.next input') as HTMLInputElement;
  const type = (target: HTMLInputElement, value: string) => {
    target.value = value;
    target.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  return { fixture, el, input, eye, next, type, host: fixture.componentInstance };
}

describe('NaifPassword', () => {
  it("the field's label is for the input, a password that password managers fill", () => {
    const { el, input } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.type).toBe('password');
    expect(input.getAttribute('autocomplete')).toBe('current-password');
  });

  it('the eye shows what was typed while pressed, and keeps one name', () => {
    const { fixture, input, eye } = setup();
    expect(eye.getAttribute('aria-label')).toBe('Show password');
    expect(eye.getAttribute('aria-pressed')).toBe('false');
    eye.click();
    fixture.detectChanges();
    expect(input.type).toBe('text');
    expect(eye.getAttribute('aria-pressed')).toBe('true');
    expect(eye.getAttribute('aria-label')).toBe('Show password');
  });

  it('says when Caps Lock is on, from a key typed into it', () => {
    const { fixture, el, input, host } = setup();
    const key = new KeyboardEvent('keydown', { key: 'A' });
    Object.defineProperty(key, 'getModifierState', { value: () => true });
    input.dispatchEvent(key);
    fixture.detectChanges();
    const caps = el.querySelector('.naif-password__caps') as HTMLElement;
    expect(caps.textContent?.trim()).toBe('Caps Lock is on');
    expect(caps.getAttribute('role')).toBe('status');
    expect(input.getAttribute('aria-describedby')).toContain(caps.id);
    expect(host.caps()).toBe(true);
  });

  it('an empty capsLockText turns the warning off, UIStruct’s way (K-73)', () => {
    const fixture = TestBed.createComponent(NaifPassword);
    fixture.componentRef.setInput('capsLockText', '');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input')!;
    const key = new KeyboardEvent('keydown', { key: 'A' });
    Object.defineProperty(key, 'getModifierState', { value: () => true });
    input.dispatchEvent(key);
    fixture.detectChanges();
    const caps = el.querySelector('.naif-password__caps')!;
    expect(caps.textContent?.trim(), 'the live region stays, silent').toBe('');
    expect(caps.querySelector('naif-icon')).toBeNull();
    expect(input.getAttribute('aria-describedby') ?? '').not.toContain(caps.id);
  });

  it('is a form control, both ways', () => {
    const { fixture, input, eye, type, host } = setup();
    type(input, 's3cret');
    expect(host.pw.value).toBe('s3cret');
    host.pw.setValue('other');
    fixture.detectChanges();
    expect(input.value).toBe('other');
    host.pw.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(eye.getAttribute('aria-disabled') === 'true' || eye.disabled).toBe(true);
  });

  it("a new password's strength: a word and a line, coloured by its state", () => {
    const { el, next, type } = setup();
    type(next, 'abc');
    const word = el.querySelector('.naif-password__strength') as HTMLElement;
    expect(word.textContent).toBe('Weak');
    expect(word.classList).toContain('naif-password__strength--critical');
    expect(next.getAttribute('aria-describedby')).toContain(word.id);
    type(next, 'Correct-Horse-9');
    expect(word.textContent).toBe('Strong');
    expect(word.classList).toContain('naif-password__strength--success');
    const fill = el.querySelector('.naif-password__fill') as HTMLElement;
    expect(fill.style.width).toBe('100%');
  });

  it('scores length, both cases, a digit and a sign', () => {
    expect(naifPasswordScore('')).toBe(0);
    expect(naifPasswordScore('abcdefgh')).toBe(1);
    expect(naifPasswordScore('abcdEFGH1')).toBe(3);
    expect(naifPasswordScore('abcdEFGH1!')).toBe(4);
  });
});
