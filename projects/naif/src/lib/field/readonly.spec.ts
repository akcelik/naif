import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifReadonly } from './readonly';

@Component({
  imports: [NaifReadonly],
  template: `
    <naif-readonly class="id" label="Volume group" value="DC2.TnD.VG.01" mono copy />
    <naif-readonly class="plain" label="Owner node">TND-HV-04</naif-readonly>
    <naif-readonly class="named" label="Object ID" copy copyLabel="Copy object ID">
      01JDZ8K4T6R2M9V3QX5HB7C1NE
    </naif-readonly>
  `,
})
class Host {}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const item = (name: string) => el.querySelector(`naif-readonly.${name}`) as HTMLElement;
  return { fixture, item };
}

describe('NaifReadonly', () => {
  let writeText: ReturnType<typeof vi.fn>;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  beforeEach(() => {
    writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  });

  it('shows a label and a value, with no control to edit', () => {
    const { item } = setup();
    const plain = item('plain');
    expect(plain.querySelector('.naif-readonly__label')?.textContent?.trim()).toBe('Owner node');
    expect(plain.querySelector('.naif-readonly__value')?.textContent?.trim()).toBe('TND-HV-04');
    expect(plain.querySelector('input, button'), 'nothing to press without copy').toBeNull();
    expect(plain.classList).not.toContain('naif-readonly--mono');
  });

  it('mono marks an identifier', () => {
    const { item } = setup();
    expect(item('id').classList).toContain('naif-readonly--mono');
    expect(item('id').querySelector('.naif-readonly__value')?.textContent?.trim()).toBe(
      'DC2.TnD.VG.01',
    );
  });

  it('copy is a named ghost button that puts the value on the clipboard', async () => {
    const { fixture, item } = setup();
    const button = item('id').querySelector('button') as HTMLButtonElement;
    expect(button.classList).toContain('naif-button--ghost');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label'), 'named after the label').toBe('Copy Volume group');
    const said = item('id').querySelector('[aria-live]') as HTMLElement;
    expect(said.textContent?.trim()).toBe('');

    button.click();
    expect(writeText, 'the value is written').toHaveBeenCalledWith('DC2.TnD.VG.01');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(said.textContent?.trim(), 'and it says so').toBe('Copied');

    button.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(said.textContent?.trim(), 'until the hand moves on').toBe('');
  });

  it('copies the projected text when there is no value, under a given name', () => {
    const { item } = setup();
    const button = item('named').querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Copy object ID');
    button.click();
    expect(writeText).toHaveBeenCalledWith('01JDZ8K4T6R2M9V3QX5HB7C1NE');
  });

  it('without a clipboard nothing breaks, and the text stays there to select', () => {
    delete (navigator as { clipboard?: unknown }).clipboard;
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const { item } = setup();
    const button = item('id').querySelector('button') as HTMLButtonElement;
    expect(() => button.click()).not.toThrow();
    expect(item('id').querySelector('.naif-readonly__value')?.textContent).toContain(
      'DC2.TnD.VG.01',
    );
  });
});
