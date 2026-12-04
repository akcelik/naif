import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifChips } from './chips';

@Component({
  imports: [NaifField, NaifChips, ReactiveFormsModule],
  template: `<naif-field label="Labels" hint="Enter or a comma adds a label.">
    <naif-chips [formControl]="labels" placeholder="env:prod" />
  </naif-field>`,
})
class Host {
  labels = new FormControl<string[]>(['env:prod', 'tier:db']);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('.naif-chips__input') as HTMLInputElement;
  const tags = () =>
    [...el.querySelectorAll('.naif-chips__tag')].map((t) =>
      t.textContent?.replace(/\s+/g, ' ').trim(),
    );
  const type = (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const key = (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return { fixture, el, host: fixture.componentInstance, input, tags, type, key };
}

describe('NaifChips', () => {
  it('the input is the field control: labelled, described, the tags from the form', () => {
    const { el, input, tags } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
    expect(tags()).toEqual(['env:prod', 'tier:db']);
    expect(input.placeholder, 'no placeholder beside tags').toBe('');
    const remove = el.querySelector('.naif-tag__remove') as HTMLButtonElement;
    expect(remove.getAttribute('aria-label')).toBe('Remove env:prod');
  });

  it('Enter and a comma make a tag; a twin is not added; empty words are not', () => {
    const { host, input, tags, type, key } = setup();
    type('  owner:ops ');
    expect(key('Enter').defaultPrevented).toBe(true);
    expect(tags()).toEqual(['env:prod', 'tier:db', 'owner:ops']);
    expect(input.value).toBe('');
    type('backup:daily');
    expect(key(',').defaultPrevented).toBe(true);
    type('env:prod');
    key('Enter');
    type('   ');
    key('Enter');
    expect(host.labels.value).toEqual(['env:prod', 'tier:db', 'owner:ops', 'backup:daily']);
  });

  it('Backspace in an empty input takes the last tag back', () => {
    const { host, type, key } = setup();
    key('Backspace');
    expect(host.labels.value).toEqual(['env:prod']);
    type('x');
    key('Backspace');
    expect(host.labels.value, 'not while there are words').toEqual(['env:prod']);
  });

  it('leaving the input makes a tag of its words and touches the form', () => {
    const { host, input, type } = setup();
    type('zone:b');
    input.dispatchEvent(new FocusEvent('blur'));
    expect(host.labels.value).toEqual(['env:prod', 'tier:db', 'zone:b']);
    expect(host.labels.touched).toBe(true);
  });

  it('a tag’s × removes it and gives the focus back to the input', () => {
    const { fixture, el, host, input } = setup();
    (el.querySelector('.naif-tag__remove') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.labels.value).toEqual(['tier:db']);
    expect(document.activeElement).toBe(input);
  });

  it('off: the input is disabled and the tags lose their ×', () => {
    const { fixture, el, host, input } = setup();
    host.labels.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(el.querySelector('.naif-tag__remove')).toBeNull();
  });
});
