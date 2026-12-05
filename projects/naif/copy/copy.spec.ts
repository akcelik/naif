import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NaifCopy } from './copy';

@Component({
  imports: [NaifCopy],
  template: `
    <naif-copy class="bare" text="172.16.75.100" (copied)="copies.push($event)" />
    <naif-copy class="worded" text="01JDZ8K4" label="Copy ID" />
    <naif-copy class="named" text="01JDZ8K4" label="Copy ID" ariaLabel="Copy the object ID" />
    <naif-copy
      class="own"
      [text]="read"
      copyLabel="Kopyala"
      copiedLabel="Kopyalandı"
      failedLabel="Kopyalanamadı"
    />
  `,
})
class Host {
  copies: string[] = [];
  read = () => 'vm-42';
}

describe('NaifCopy', () => {
  let writeText: ReturnType<typeof vi.fn>;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  beforeEach(() => {
    vi.useFakeTimers();
    writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  });

  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const copy = (name: string) => el.querySelector(`naif-copy.${name}`) as HTMLElement;
    const button = (name: string) => copy(name).querySelector('button') as HTMLButtonElement;
    const settle = async () => {
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
    };
    return { fixture, copy, button, settle };
  }

  it('is the icon alone, named "Copy", until a label gives it a word', () => {
    const { button } = setup();
    expect(button('bare').classList).toContain('naif-button--icon');
    expect(button('bare').getAttribute('aria-label')).toBe('Copy');
    expect(button('worded').classList).not.toContain('naif-button--icon');
    expect(button('worded').textContent?.trim()).toBe('Copy ID');
  });

  it('keeps the visible word in its name; ariaLabel names it apart', () => {
    const { button } = setup();
    expect(button('worded').getAttribute('aria-label')).toBe('Copy ID');
    expect(button('named').getAttribute('aria-label')).toBe('Copy the object ID');
    expect(button('own').getAttribute('aria-label')).toBe('Kopyala');
  });

  it('copies, emits the text, says so, and turns back after a moment', async () => {
    const { fixture, copy, button, settle } = setup();
    button('bare').click();
    await settle();
    expect(writeText).toHaveBeenCalledWith('172.16.75.100');
    expect(fixture.componentInstance.copies).toEqual(['172.16.75.100']);
    expect(copy('bare').querySelector('[aria-live]')?.textContent?.trim()).toBe('Copied');
    expect(button('bare').getAttribute('aria-label')).toBe('Copied');
    vi.advanceTimersByTime(1600);
    fixture.detectChanges();
    expect(copy('bare').querySelector('[aria-live]')?.textContent?.trim()).toBe('');
  });

  it('reads a function at the press, and says its own words', async () => {
    const { copy, button, settle } = setup();
    button('own').click();
    await settle();
    expect(writeText).toHaveBeenCalledWith('vm-42');
    expect(copy('own').querySelector('[aria-live]')?.textContent?.trim()).toBe('Kopyalandı');
  });

  it('the word beside the icon says what happened', async () => {
    const { button, settle } = setup();
    button('worded').click();
    await settle();
    expect(button('worded').textContent?.trim()).toBe('Copied');
  });

  it('a refused write says "Copy failed" and emits nothing', async () => {
    writeText.mockImplementation(() => Promise.reject(new Error('denied')));
    const { fixture, copy, button, settle } = setup();
    button('bare').click();
    await settle();
    expect(fixture.componentInstance.copies).toEqual([]);
    expect(copy('bare').classList).toContain('naif-copy--failed');
    expect(copy('bare').querySelector('[aria-live]')?.textContent?.trim()).toBe('Copy failed');
  });

  it('without a clipboard it fails politely, in its own words', () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const { fixture, copy, button } = setup();
    expect(() => button('own').click()).not.toThrow();
    fixture.detectChanges();
    expect(copy('own').querySelector('[aria-live]')?.textContent?.trim()).toBe('Kopyalanamadı');
  });

  it('copy() is public: the page may copy without a press', async () => {
    const { fixture, settle } = setup();
    const instance = fixture.debugElement.query(By.directive(NaifCopy)).injector.get(NaifCopy);
    instance.copy();
    await settle();
    expect(writeText).toHaveBeenCalledWith('172.16.75.100');
  });
});
