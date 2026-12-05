import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifNav, NaifNavItem } from './nav';

@Component({
  imports: [NaifNav, NaifNavItem],
  template: `<naif-nav>
    <naif-nav-item
      label="Hosts & clusters"
      [active]="view() === 'hosts'"
      (click)="view.set('hosts')"
      >H</naif-nav-item
    >
    <naif-nav-item label="Storage" [active]="view() === 'storage'" (click)="view.set('storage')"
      >S</naif-nav-item
    >
    <naif-nav-item active="false">Words</naif-nav-item>
  </naif-nav>`,
})
class Host {
  readonly view = signal('hosts');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const items = () => [...el.querySelectorAll<HTMLElement>('naif-nav-item')];
  const buttons = () => items().map((i) => i.querySelector<HTMLButtonElement>('button')!);
  return { fixture, el, items, buttons };
}

describe('NaifNav (UIStruct strct-nav)', () => {
  it('a strip of items', () => {
    const { el, items } = setup();
    expect(el.querySelector('naif-nav')?.classList).toContain('naif-nav');
    expect(items().every((i) => i.classList.contains('naif-nav-item'))).toBe(true);
  });
});

describe('NaifNavItem (UIStruct strct-nav-item)', () => {
  it('a native button, pressed while active, named by its label', () => {
    const { items, buttons } = setup();
    const [hosts, storage, words] = buttons();
    expect(hosts.type).toBe('button');
    expect(hosts.getAttribute('aria-pressed')).toBe('true');
    expect(items()[0].classList).toContain('naif-nav-item--active');
    expect(storage.getAttribute('aria-pressed')).toBe('false');
    expect(items()[1].classList).not.toContain('naif-nav-item--active');
    expect(hosts.getAttribute('aria-label')).toBe('Hosts & clusters');
    expect(words.hasAttribute('aria-label'), 'its words name it').toBe(false);
  });

  it('reads active="false" as false', () => {
    const { items, buttons } = setup();
    expect(items()[2].classList).not.toContain('naif-nav-item--active');
    expect(buttons()[2].getAttribute('aria-pressed')).toBe('false');
  });

  it('a press on the button is a click on the item', () => {
    const { fixture, items, buttons } = setup();
    const heard = vi.fn();
    items()[1].addEventListener('click', heard);
    buttons()[1].click();
    fixture.detectChanges();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(buttons()[1].getAttribute('aria-pressed')).toBe('true');
    expect(buttons()[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('its label is said in the Naif tooltip, never a native title', () => {
    vi.useFakeTimers();
    try {
      const { items, buttons } = setup();
      expect(items()[0].hasAttribute('title')).toBe(false);
      expect(buttons()[0].hasAttribute('title')).toBe(false);
      buttons()[1].dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      const tip = TestBed.inject(NaifTooltips).element!;
      expect(tip.hidden).toBe(false);
      expect(tip.textContent).toBe('Storage');
    } finally {
      vi.useRealTimers();
    }
  });
});
