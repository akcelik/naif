import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifContextMenu,
  NaifMenu,
  NaifMenuDivider,
  NaifMenuItem,
  NaifMenuItemDescription,
  NaifMenuTrigger,
} from './menu';

@Component({
  imports: [NaifMenu, NaifMenuItem, NaifMenuDivider, NaifMenuTrigger],
  template: `
    <button id="trigger" [naifMenuTrigger]="actions">Actions</button>
    <naif-menu #actions id="actions" context="VM · SQL-PRD-01" (closed)="closings = closings + 1">
      <button naif-menu-item icon="console" shortcut="Ctrl+↵" (click)="ran('console')">
        Open console
      </button>
      <button naif-menu-item icon="migrate" [naifSubmenu]="hosts">Live migrate to</button>
      <button naif-menu-item icon="ckpt" (click)="ran('checkpoint')">Create checkpoint</button>
      <naif-menu-divider />
      <button naif-menu-item icon="power" danger (click)="ran('shutdown')">Shut down…</button>
      <button naif-menu-item icon="stop" disabledReason="operator only" (click)="ran('turnoff')">
        Turn off
      </button>
    </naif-menu>
    <naif-menu #hosts id="hosts" aria-label="Hosts">
      <button naif-menu-item (click)="ran('n02')">HV-DC2-N02</button>
      <button naif-menu-item note="current" disabled>HV-DC2-N03</button>
      <button naif-menu-item (click)="ran('n04')">HV-DC2-N04</button>
    </naif-menu>
    <naif-menu inline aria-label="Row actions">
      <button naif-menu-item>Open console</button>
    </naif-menu>
    <button id="outside">Elsewhere</button>
  `,
})
class Host {
  log: string[] = [];
  closings = 0;
  ran(what: string) {
    this.log.push(what);
  }
}

const key = (k: string, target: Element | null = document.activeElement) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target!.dispatchEvent(event);
  return event;
};
const press = (el: Element) => el.dispatchEvent(new Event('pointerdown', { bubbles: true }));
const active = () => document.activeElement as HTMLElement;
const words = (el: Element | null) =>
  (el?.querySelector('.naif-menu-item__label')?.textContent ?? '').trim();

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector<HTMLButtonElement>('#trigger')!;
  const menu = el.querySelector<HTMLElement>('#actions')!;
  const sub = el.querySelector<HTMLElement>('#hosts')!;
  const items = [...menu.querySelectorAll<HTMLButtonElement>('[naif-menu-item]')];
  const subItems = [...sub.querySelectorAll<HTMLButtonElement>('[naif-menu-item]')];
  const settle = () => fixture.detectChanges();
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    trigger,
    menu,
    sub,
    items,
    subItems,
    settle,
  };
}

describe('NaifMenu', () => {
  it('speaks ARIA: a menu button, a menu, its items and a separator', () => {
    const { el, trigger, menu, items, sub } = setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('actions');
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.classList).toContain('naif-layer');
    const context = menu.querySelector('.naif-menu__context')!;
    expect(context.textContent?.trim()).toBe('VM · SQL-PRD-01');
    expect(
      context.querySelector('.naif-menu__context-name')?.textContent,
      'the name apart, out of the LABEL’s uppercase (K-16)',
    ).toBe('SQL-PRD-01');
    expect(menu.getAttribute('aria-labelledby'), 'named by its context').toBe(context.id);
    expect(sub.hasAttribute('aria-labelledby'), 'its own aria-label names it').toBe(false);
    for (const item of items) {
      expect(item.getAttribute('role')).toBe('menuitem');
      expect(item.getAttribute('tabindex')).toBe('-1');
      expect(item.getAttribute('type')).toBe('button');
    }
    expect(el.querySelector('naif-menu-divider')!.getAttribute('role')).toBe('separator');
    expect(items[1].getAttribute('aria-haspopup')).toBe('menu');
    expect(items[1].getAttribute('aria-expanded')).toBe('false');
    expect(items[1].getAttribute('aria-controls')).toBe('hosts');
    expect(items[0].querySelector('.naif-menu-item__aside--key')?.textContent).toBe('Ctrl+↵');
    expect(items[3].classList).toContain('naif-menu-item--danger');
  });

  it('an unauthorised item stays, says why and is not hidden', () => {
    const { items } = setup();
    const off = items[4];
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.disabled, 'never the native attribute').toBe(false);
    const reason = off.querySelector('.naif-menu-item__aside')!;
    expect(reason.textContent?.trim()).toBe('operator only');
    expect(off.getAttribute('aria-describedby')).toBe(reason.id);
  });

  it('starts closed; a click opens it on its first item and closes it again', () => {
    const { trigger, menu, items, settle } = setup();
    expect(menu.hidden, 'closed').toBe(true);
    trigger.click();
    settle();
    expect(menu.hidden, 'open').toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(items[0]);
    expect(menu.getAttribute('data-naif-side'), 'placed').toBe('below');
    trigger.click();
    settle();
    expect(menu.hidden).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(active()).toBe(trigger);
  });

  it('↓ on the trigger opens on the first item, ↑ on the last', () => {
    const { trigger, items, menu } = setup();
    trigger.focus();
    expect(key('ArrowDown').defaultPrevented).toBe(true);
    expect(active()).toBe(items[0]);
    key('Escape');
    expect(menu.hidden).toBe(true);
    key('ArrowUp', trigger);
    expect(active()).toBe(items[items.length - 1]);
  });

  it('↑ ↓ go round, Home and End go to the ends, disabled items included', () => {
    const { trigger, items } = setup();
    trigger.click();
    key('ArrowUp');
    expect(active(), '↑ from the first goes round to the last').toBe(items[4]);
    key('ArrowDown');
    expect(active(), '↓ from the last goes round to the first').toBe(items[0]);
    key('ArrowDown');
    expect(active()).toBe(items[1]);
    key('End');
    expect(active()).toBe(items[4]);
    key('Home');
    expect(active()).toBe(items[0]);
  });

  it('a letter goes to the next item that begins with it', () => {
    vi.useFakeTimers();
    try {
      const { trigger, items } = setup();
      trigger.click();
      const typeAfterPause = (k: string) => {
        vi.advanceTimersByTime(600);
        key(k);
      };
      typeAfterPause('c');
      expect(words(active()), 'the next C after Open console').toBe('Create checkpoint');
      typeAfterPause('s');
      expect(words(active())).toBe('Shut down…');
      typeAfterPause('L');
      expect(words(active()), 'case does not matter').toBe('Live migrate to');
      typeAfterPause('o');
      expect(active(), 'goes round').toBe(items[0]);
      // Quick letters spell a word.
      typeAfterPause('s');
      key('h');
      expect(words(active())).toBe('Shut down…');
    } finally {
      vi.useRealTimers();
    }
  });

  it('Esc closes and gives focus back to the trigger', () => {
    const { trigger, menu, host, settle } = setup();
    trigger.click();
    const event = key('Escape');
    settle();
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(trigger);
    expect(event.defaultPrevented).toBe(true);
    expect(host.closings).toBe(1);
  });

  it('running an item closes the menu and gives focus back to the trigger', () => {
    const { trigger, menu, items, host } = setup();
    trigger.click();
    key('ArrowDown');
    key('ArrowDown');
    expect(active()).toBe(items[2]);
    // Enter on a native button is its click.
    active().click();
    expect(host.log).toEqual(['checkpoint']);
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(trigger);
  });

  it('an unauthorised item is focusable but does not run', () => {
    const { trigger, menu, items, host } = setup();
    trigger.click();
    key('End');
    expect(active()).toBe(items[4]);
    items[4].click();
    expect(host.log).toEqual([]);
    expect(menu.hidden, 'the menu stays open').toBe(false);
  });

  it('Tab closes the menu and leaves the key to the browser, from the trigger', () => {
    const { trigger, menu } = setup();
    trigger.click();
    const event = key('Tab');
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(trigger);
    expect(event.defaultPrevented, 'the browser moves on from the trigger').toBe(false);
  });

  it('→ opens the submenu on its first item; ← closes it back to its item', () => {
    const { trigger, menu, sub, items, subItems, settle } = setup();
    trigger.click();
    key('ArrowDown');
    expect(active()).toBe(items[1]);
    key('ArrowRight');
    settle();
    expect(sub.hidden, 'submenu open').toBe(false);
    expect(items[1].getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(subItems[0]);
    expect(sub.getAttribute('data-naif-side'), 'beside its item').toBe('after');
    key('ArrowDown');
    expect(active(), 'its disabled item is reachable').toBe(subItems[1]);
    // jsdom lets a disabled button take the focus; a browser does not. The
    // item written `disabled` must not carry the native attribute at all.
    expect(subItems[1].hasAttribute('disabled'), 'never natively disabled').toBe(false);
    expect(subItems[1].getAttribute('aria-disabled')).toBe('true');
    key('ArrowLeft');
    settle();
    expect(sub.hidden, 'submenu closed').toBe(true);
    expect(menu.hidden, 'the menu stays').toBe(false);
    expect(active()).toBe(items[1]);
    expect(items[1].getAttribute('aria-expanded')).toBe('false');
  });

  it('Esc in the submenu closes only the submenu', () => {
    const { trigger, menu, sub, items } = setup();
    trigger.click();
    key('ArrowDown');
    key('ArrowRight');
    key('Escape');
    expect(sub.hidden).toBe(true);
    expect(menu.hidden).toBe(false);
    expect(active()).toBe(items[1]);
  });

  it('running a submenu item closes both and gives focus to the trigger', () => {
    const { trigger, menu, sub, host } = setup();
    trigger.click();
    key('ArrowDown');
    // Enter on a native button is its click (detail 0: no pointer).
    active().click();
    expect(sub.hidden, 'Enter opened the submenu').toBe(false);
    expect(words(active())).toBe('HV-DC2-N02');
    key('End');
    active().click();
    expect(host.log).toEqual(['n04']);
    expect(sub.hidden).toBe(true);
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(trigger);
  });

  it('the pointer opens the submenu and focus follows it, one level only', () => {
    const { trigger, sub, items } = setup();
    trigger.click();
    items[1].dispatchEvent(new MouseEvent('pointerenter'));
    expect(sub.hidden, 'opened by the pointer').toBe(false);
    expect(active(), 'focus stays on the item').toBe(items[1]);
    items[2].dispatchEvent(new MouseEvent('pointerenter'));
    expect(sub.hidden, 'another item closes it').toBe(true);
    expect(active()).toBe(items[2]);
  });

  it('a press in the submenu keeps both; a press outside closes both', () => {
    const { el, trigger, menu, sub, subItems } = setup();
    trigger.click();
    key('ArrowDown');
    key('ArrowRight');
    press(subItems[0]);
    expect(menu.hidden, 'a press in the submenu is inside').toBe(false);
    expect(sub.hidden).toBe(false);
    press(el.querySelector('#outside')!);
    expect(sub.hidden).toBe(true);
    expect(menu.hidden).toBe(true);
  });

  it('closes when the page scrolls', () => {
    const { trigger, menu } = setup();
    trigger.click();
    document.dispatchEvent(new Event('scroll'));
    expect(menu.hidden).toBe(true);
  });

  it('a trigger that cannot act opens nothing', () => {
    const { trigger, menu } = setup();
    trigger.setAttribute('aria-disabled', 'true');
    trigger.click();
    key('ArrowDown', trigger);
    expect(menu.hidden).toBe(true);
  });

  it('inline: drawn open in the page, with no layer', () => {
    const { el } = setup();
    const inline = el.querySelectorAll<HTMLElement>('naif-menu')[2];
    expect(inline.classList).toContain('naif-layer--inline');
    expect(inline.hidden).toBe(false);
    expect(inline.hasAttribute('popover')).toBe(false);
    expect(inline.getAttribute('aria-label')).toBe('Row actions');
  });

  it('a menu named by nothing else is named by what opened it', () => {
    @Component({
      imports: [NaifMenu, NaifMenuItem, NaifMenuTrigger],
      template: `<button [naifMenuTrigger]="m">More</button>
        <naif-menu #m><button naif-menu-item>Rename</button></naif-menu>`,
    })
    class Plain {}
    const fixture = TestBed.createComponent(Plain);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    button.click();
    fixture.detectChanges();
    const menu = (fixture.nativeElement as HTMLElement).querySelector('naif-menu')!;
    expect(button.id).toBeTruthy();
    expect(menu.getAttribute('aria-labelledby')).toBe(button.id);
  });
});

@Component({
  imports: [NaifMenu, NaifMenuItem, NaifMenuTrigger, NaifContextMenu],
  template: `
    <div id="row" [naifContextMenu]="on() ? vm : null">
      <a id="link" href="#vm">SQL-PRD-01</a>
      <span id="plain">Running on HV-DC2-N04</span>
      <input id="field" aria-label="Note" />
    </div>
    <button id="more" aria-label="Actions for SQL-PRD-01" [naifMenuTrigger]="vm"></button>
    <naif-menu #vm id="vm" context="VM · SQL-PRD-01">
      <button naif-menu-item (click)="log.push('console')">Open console</button>
      <button naif-menu-item (click)="log.push('checkpoint')">Create checkpoint</button>
    </naif-menu>
  `,
})
class ContextHost {
  on = signal(true);
  log: string[] = [];
}

describe('NaifContextMenu (K-46)', () => {
  function context() {
    const fixture = TestBed.createComponent(ContextHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
    const right = (target: Element, init: MouseEventInit = {}) => {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 120,
        clientY: 80,
        ...init,
      });
      target.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    const items = [...q('#vm').querySelectorAll<HTMLButtonElement>('[naif-menu-item]')];
    return { fixture, host: fixture.componentInstance, q, right, items, menu: q('#vm') };
  }
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('the right button opens the menu where the pointer pressed, on its first item', () => {
    const { q, right, menu, items, fixture } = context();
    const event = right(q('#link'));
    expect(event.defaultPrevented, 'not the browser’s menu').toBe(true);
    expect(menu.hidden).toBe(false);
    // The mat's corner on the pointer: 6 px below it and after it.
    expect(menu.style.left).toBe('126px');
    expect(menu.style.top).toBe('86px');
    expect(active()).toBe(items[0]);
    // Esc gives the focus to what was pressed: the link.
    key('Escape');
    fixture.detectChanges();
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(q('#link'));
  });

  it('pressed again elsewhere, it moves to the new point', () => {
    const { q, right, menu } = context();
    right(q('#plain'));
    right(q('#plain'), { clientX: 300, clientY: 200 });
    expect(menu.hidden).toBe(false);
    expect(menu.style.left).toBe('306px');
    expect(menu.style.top).toBe('206px');
  });

  it('opened from the visible trigger, it opens beside it as before', () => {
    const { q, right, menu, fixture } = context();
    right(q('#plain'));
    key('Escape');
    q('#more').click();
    fixture.detectChanges();
    expect(menu.hidden).toBe(false);
    expect(q('#more').getAttribute('aria-expanded')).toBe('true');
    expect(menu.getAttribute('data-naif-side')).toBe('below');
  });

  it('leaves the browser its menu: with Shift, in a field, on selected text', () => {
    const { q, right, menu } = context();
    expect(right(q('#link'), { shiftKey: true }).defaultPrevented, 'Shift').toBe(false);
    expect(right(q('#field')).defaultPrevented, 'a field').toBe(false);
    const range = document.createRange();
    range.selectNodeContents(q('#plain'));
    document.getSelection()!.removeAllRanges();
    document.getSelection()!.addRange(range);
    expect(right(q('#plain')).defaultPrevented, 'selected text').toBe(false);
    expect(menu.hidden).toBe(true);
  });

  it('Shift+F10 and the Menu key open it beside the focused element, on its first item', () => {
    const { q, menu, items, fixture } = context();
    const link = q('#link');
    link.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'F10',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    link.dispatchEvent(event);
    fixture.detectChanges();
    expect(event.defaultPrevented).toBe(true);
    expect(menu.hidden).toBe(false);
    expect(menu.getAttribute('data-naif-side')).toBe('below');
    expect(active()).toBe(items[0]);
    key('Escape');
    expect(active()).toBe(link);
    key('ContextMenu', link);
    fixture.detectChanges();
    expect(menu.hidden).toBe(false);
  });

  it('keys in a field are the field’s', () => {
    const { q, menu } = context();
    expect(key('ContextMenu', q('#field')).defaultPrevented).toBe(false);
    expect(menu.hidden).toBe(true);
  });

  it('the right button in the open menu opens nothing over it', () => {
    const { q, right, items } = context();
    right(q('#link'));
    expect(right(items[1]).defaultPrevented).toBe(true);
    expect(active()).toBe(items[0]);
  });

  it('with null, the browser’s menu everywhere', () => {
    const { q, right, menu, host, fixture } = context();
    host.on.set(false);
    fixture.detectChanges();
    expect(right(q('#link')).defaultPrevented).toBe(false);
    expect(key('ContextMenu', q('#link')).defaultPrevented).toBe(false);
    expect(menu.hidden).toBe(true);
  });
});

@Component({
  imports: [NaifMenu, NaifMenuItem, NaifMenuItemDescription],
  template: `<naif-menu inline aria-label="Products">
    <a naif-menu-item href="/backup" selected (click)="$event.preventDefault()">
      Backup
      <span naifMenuItemDescription>2 VMs past RPO</span>
    </a>
    <a naif-menu-item href="/recovery" [selected]="false">Site Recovery</a>
    <a naif-menu-item href="/admin" disabledReason="Administrators only">Administration</a>
    <button naif-menu-item>Sign out</button>
  </naif-menu>`,
})
class Chooser {}

describe('NaifMenuItem as a link and one of a set (K-55)', () => {
  function chooser() {
    const fixture = TestBed.createComponent(Chooser);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return [...el.querySelectorAll<HTMLElement>('[naif-menu-item]')];
  }

  it('a link is an item that goes somewhere, with no button type', () => {
    const [backup, , , signOut] = chooser();
    expect(backup.tagName).toBe('A');
    expect(backup.getAttribute('href')).toBe('/backup');
    expect(backup.hasAttribute('type')).toBe(false);
    expect(signOut.getAttribute('type')).toBe('button');
    expect(signOut.getAttribute('role')).toBe('menuitem');
  });

  it('selected makes a radio item, checked on the chosen one; the bare attribute too', () => {
    const [backup, recovery, admin] = chooser();
    expect(backup.getAttribute('role')).toBe('menuitemradio');
    expect(backup.getAttribute('aria-checked')).toBe('true');
    expect(backup.classList).toContain('naif-menu-item--selected');
    expect(backup.querySelector('.naif-menu-item__check')).not.toBeNull();
    expect(recovery.getAttribute('role')).toBe('menuitemradio');
    expect(recovery.getAttribute('aria-checked')).toBe('false');
    expect(recovery.querySelector('.naif-menu-item__check')).toBeNull();
    expect(admin.getAttribute('role')).toBe('menuitem');
    expect(admin.hasAttribute('aria-checked')).toBe(false);
  });

  it('a second line sits under the words, outside them', () => {
    const [backup] = chooser();
    const line = backup.querySelector('.naif-menu-item__description')!;
    expect(line.textContent).toContain('2 VMs past RPO');
    expect(backup.querySelector('.naif-menu-item__label')!.textContent!.trim()).toBe('Backup');
  });

  it('a link that cannot run follows no click, middle or not', () => {
    const [, , admin] = chooser();
    expect(admin.getAttribute('aria-disabled')).toBe('true');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    admin.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    const middle = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    admin.dispatchEvent(middle);
    expect(middle.defaultPrevented).toBe(true);
  });
});
