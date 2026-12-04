import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifTag, NaifTagAdd } from './tag';

@Component({
  imports: [NaifTag, NaifTagAdd],
  template: `
    <naif-tag class="plain">owner:ops</naif-tag>
    <naif-tag class="removable" removable (removed)="removed = removed + 1">{{ words() }}</naif-tag>
    <naif-tag class="labelled" removable label="environment production">env:prod</naif-tag>
    <naif-tag class="named" removable removeLabel="Remove filter env: prod">env:prod</naif-tag>
    <button naif-tag-add class="add" (click)="adds = adds + 1">Add</button>
    <button naif-tag-add class="add-off" [disabledReason]="reason()" (click)="adds = adds + 1">
      Add label
    </button>
  `,
})
class Host {
  words = signal('env:prod');
  reason = signal('Requires Tag Editor role');
  removed = 0;
  adds = 0;
}

/** Focus as the keyboard gives it: jsdom's :focus-visible reads the last key. */
const tabTo = (el: HTMLElement) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const q = <T extends Element>(selector: string) => el.querySelector(selector) as T;
  return { fixture, host: fixture.componentInstance, q };
}

describe('NaifTag', () => {
  it('is a plate with the words and no remove button by default', () => {
    const { q } = setup();
    const tag = q<HTMLElement>('naif-tag.plain');
    expect(tag.classList, 'the host carries the class').toContain('naif-tag');
    expect(tag.textContent?.trim()).toBe('owner:ops');
    expect(tag.querySelector('button'), 'no remove button unless asked').toBeNull();
    expect(tag.classList).not.toContain('naif-tag--removable');
  });

  it('a removable tag has a native remove button named after its words', () => {
    const { q } = setup();
    const tag = q<HTMLElement>('naif-tag.removable');
    const button = tag.querySelector('button') as HTMLButtonElement;
    expect(tag.classList).toContain('naif-tag--removable');
    expect(button, 'a native button').toBeInstanceOf(HTMLButtonElement);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Remove env:prod');
    expect(button.querySelector('naif-icon'), 'the close icon').toBeTruthy();
  });

  it('the remove button emits removed', () => {
    const { q, host } = setup();
    q<HTMLButtonElement>('naif-tag.removable button').click();
    expect(host.removed, 'one click, one removed').toBe(1);
  });

  it('the remove button follows the words when they change', () => {
    const { fixture, host, q } = setup();
    host.words.set('site:dc2');
    fixture.detectChanges();
    expect(q('naif-tag.removable button').getAttribute('aria-label')).toBe('Remove site:dc2');
  });

  it('label names the remove button instead of the words', () => {
    const { q } = setup();
    expect(q('naif-tag.labelled button').getAttribute('aria-label')).toBe(
      'Remove environment production',
    );
  });

  it('removeLabel is the remove button’s whole name', () => {
    const { q } = setup();
    expect(q('naif-tag.named button').getAttribute('aria-label')).toBe('Remove filter env: prod');
  });
});

describe('NaifTagAdd', () => {
  it('is a native button of type button with the plus before its words', () => {
    const { q, host } = setup();
    const add = q<HTMLButtonElement>('button.add');
    expect(add.classList).toContain('naif-tag-add');
    expect(add.getAttribute('type')).toBe('button');
    expect(add.textContent?.trim()).toBe('Add');
    expect(add.querySelector('naif-icon'), 'the plus icon').toBeTruthy();
    add.click();
    expect(host.adds).toBe(1);
  });

  it('with a reason it stays focusable, says why and swallows the click', () => {
    const { fixture, host, q } = setup();
    const add = q<HTMLButtonElement>('button.add-off');
    expect(add.textContent?.trim(), 'the projected words').toBe('Add label');
    expect(add.disabled).toBe(false);
    expect(add.getAttribute('aria-disabled')).toBe('true');
    expect(add.hasAttribute('title'), 'the Naif tooltip, not the native title').toBe(false);
    expect(add.classList).toContain('naif-tag-add--off');
    add.click();
    expect(host.adds, 'the click was swallowed').toBe(0);

    host.reason.set('');
    fixture.detectChanges();
    expect(add.getAttribute('aria-disabled')).toBeNull();
    add.click();
    expect(host.adds).toBe(1);
  });

  it('says the reason in the Naif tooltip, linked with aria-describedby', () => {
    vi.useFakeTimers();
    try {
      const { q } = setup();
      const add = q<HTMLButtonElement>('button.add-off');
      tabTo(add);
      vi.advanceTimersByTime(400);
      const tip = TestBed.inject(NaifTooltips).element!;
      expect(tip.hidden).toBe(false);
      expect(tip.textContent).toBe('Requires Tag Editor role');
      expect(add.getAttribute('aria-describedby')).toBe(tip.id);
      add.blur();
      expect(tip.hidden).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
