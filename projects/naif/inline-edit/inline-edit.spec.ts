import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifInlineEdit } from './inline-edit';

@Component({
  imports: [NaifInlineEdit, ReactiveFormsModule],
  template: `<naif-inline-edit [formControl]="description" editLabel="Edit description" />`,
})
class Host {
  description = new FormControl<string>('Billing database');
  readonly edit = viewChild.required(NaifInlineEdit);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = async () => {
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  };
  const words = () => el.querySelector('.naif-inline-edit__value') as HTMLButtonElement | null;
  const pencil = () => el.querySelector('.naif-inline-edit__pencil') as HTMLButtonElement | null;
  const input = () => el.querySelector('.naif-inline-edit__input') as HTMLInputElement | null;
  const said = () => el.querySelector('.naif-inline-edit__said')!;
  const type = (text: string) => {
    input()!.value = text;
    input()!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const key = (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    input()!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return {
    fixture,
    el,
    host: fixture.componentInstance,
    render,
    words,
    pencil,
    input,
    said,
    type,
    key,
  };
}

describe('NaifInlineEdit', () => {
  it('reads as a button with the value; the pencil, named, is not a tab stop', () => {
    const { words, pencil, said } = setup();
    expect(words()?.tagName).toBe('BUTTON');
    expect(words()?.textContent?.trim()).toBe('Billing database');
    expect(pencil()?.getAttribute('aria-label')).toBe('Edit description');
    expect(pencil()?.getAttribute('tabindex')).toBe('-1');
    expect(said().getAttribute('aria-live')).toBe('polite');
  });

  it('a press opens a named field with the value chosen; Enter saves and says so', async () => {
    const { host, render, words, input, said, type, key } = setup();
    words()!.click();
    await render();
    expect(host.edit().editing()).toBe(true);
    expect(input()?.value).toBe('Billing database');
    expect(document.activeElement).toBe(input());
    expect(input()?.getAttribute('aria-label') ?? input()?.labels?.[0]?.textContent?.trim()).toBe(
      'Edit description',
    );
    type('Billing database, replica');
    expect(key('Enter').defaultPrevented).toBe(true);
    await render();
    expect(host.description.value).toBe('Billing database, replica');
    expect(host.description.touched).toBe(true);
    expect(input()).toBeNull();
    expect(said().textContent).toBe('Changed to Billing database, replica');
    expect(document.activeElement).toBe(words());
  });

  it('Esc puts it back, saves nothing and stops there', async () => {
    const { host, render, words, pencil, input, said, type, key } = setup();
    pencil()!.click();
    await render();
    type('wrong');
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    key('Escape');
    document.removeEventListener('keydown', outer);
    // The blur that follows the field's going finds it closed.
    await render();
    expect(outer).not.toHaveBeenCalled();
    expect(host.description.value).toBe('Billing database');
    expect(said().textContent).toBe('');
    expect(input()).toBeNull();
    expect(document.activeElement).toBe(words());
  });

  it('leaving the field saves; an empty value reads quiet and is said cleared', async () => {
    const { host, render, words, input, said, type } = setup();
    words()!.click();
    await render();
    type('');
    input()!.dispatchEvent(new FocusEvent('blur'));
    await render();
    expect(host.description.value).toBe('');
    expect(said().textContent).toBe('Value cleared');
    expect(words()?.textContent?.trim()).toBe('Empty');
    expect(words()?.classList).toContain('naif-inline-edit__value--empty');
    expect(words()?.hasAttribute('aria-label'), 'its words name it').toBe(false);
  });

  it('an empty placeholder shows nothing, as UIStruct drew, and keeps a name (K-73)', () => {
    const fixture = TestBed.createComponent(NaifInlineEdit);
    fixture.componentRef.setInput('placeholder', '');
    fixture.componentRef.setInput('editLabel', 'Edit notes');
    fixture.detectChanges();
    const words = (fixture.nativeElement as HTMLElement).querySelector('.naif-inline-edit__value')!;
    expect(words.textContent?.trim()).toBe('');
    expect(words.getAttribute('aria-label'), 'never a nameless button').toBe('Edit notes');
  });

  it('off, it only reads: no pencil, the words disabled', async () => {
    const { host, render, words, pencil, input } = setup();
    host.description.disable();
    await render();
    expect(words()?.disabled).toBe(true);
    expect(pencil()).toBeNull();
    words()!.click();
    await render();
    expect(input()).toBeNull();
  });
});
