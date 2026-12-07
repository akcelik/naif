import { ApplicationRef, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifContextMenuTrigger,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownGroup,
  NaifDropdownItem,
  NaifDropdownItemAction,
  NaifDropdownItemDescription,
  NaifDropdownItemIcon,
  NaifDropdownItemLabel,
  NaifDropdownTrigger,
  NaifMenuItem,
  NaifMenuPanel,
  NaifMenuService,
  NaifSubmenu,
} from './dropdown';

@Component({
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownDivider, NaifDropdownTrigger],
  template: `
    <button id="trigger" [naifDropdownTrigger]="actions">Actions</button>
    <naif-dropdown #actions id="actions" title="VM · SQL-PRD-01" (closed)="closings = closings + 1">
      <button naifDropdownItem icon="console" shortcut="Ctrl+↵" (click)="ran('console')">
        Open console
      </button>
      <button naifDropdownItem icon="migrate" [naifSubmenu]="hosts">Live migrate to</button>
      <button naifDropdownItem icon="ckpt" (click)="ran('checkpoint')">Create checkpoint</button>
      <naif-dropdown-divider />
      <button naifDropdownItem icon="power" critical (click)="ran('shutdown')">Shut down…</button>
      <button
        naifDropdownItem
        icon="stop"
        disabled
        disabledReason="operator only"
        (click)="ran('turnoff')"
      >
        Turn off
      </button>
    </naif-dropdown>
    <naif-dropdown #hosts id="hosts" aria-label="Hosts">
      <button naifDropdownItem (click)="ran('n02')">HV-DC2-N02</button>
      <button naifDropdownItem hint="current" disabled>HV-DC2-N03</button>
      <button naifDropdownItem (click)="ran('n04')">HV-DC2-N04</button>
    </naif-dropdown>
    <naif-dropdown inline aria-label="Row actions">
      <button naifDropdownItem>Open console</button>
    </naif-dropdown>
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
  (el?.querySelector('.naif-dropdown-item__label')?.textContent ?? '').trim();

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector<HTMLButtonElement>('#trigger')!;
  const menu = el.querySelector<HTMLElement>('#actions')!;
  const sub = el.querySelector<HTMLElement>('#hosts')!;
  const items = [...menu.querySelectorAll<HTMLButtonElement>('[naifDropdownItem]')];
  const subItems = [...sub.querySelectorAll<HTMLButtonElement>('[naifDropdownItem]')];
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

describe('NaifDropdown', () => {
  it('speaks ARIA: a menu button, a menu, its items and a separator', () => {
    const { el, trigger, menu, items, sub } = setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('actions');
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.classList).toContain('naif-layer');
    const context = menu.querySelector('.naif-dropdown__title')!;
    expect(context.textContent?.trim()).toBe('VM · SQL-PRD-01');
    expect(
      context.querySelector('.naif-dropdown__title-name')?.textContent,
      'the name apart, out of the LABEL’s uppercase (K-16)',
    ).toBe('SQL-PRD-01');
    expect(menu.getAttribute('aria-labelledby'), 'named by its title').toBe(context.id);
    expect(sub.hasAttribute('aria-labelledby'), 'its own aria-label names it').toBe(false);
    for (const item of items) {
      expect(item.getAttribute('role')).toBe('menuitem');
      expect(item.getAttribute('tabindex')).toBe('-1');
      expect(item.getAttribute('type')).toBe('button');
    }
    expect(el.querySelector('naif-dropdown-divider')!.getAttribute('role')).toBe('separator');
    expect(items[1].getAttribute('aria-haspopup')).toBe('menu');
    expect(items[1].getAttribute('aria-expanded')).toBe('false');
    expect(items[1].getAttribute('aria-controls')).toBe('hosts');
    expect(items[0].querySelector('.naif-dropdown-item__aside--key')?.textContent).toBe('Ctrl+↵');
    expect(items[3].classList).toContain('naif-dropdown-item--critical');
  });

  it('an unauthorised item stays, says why and is not hidden', () => {
    const { items } = setup();
    const off = items[4];
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.disabled, 'never the native attribute').toBe(false);
    const reason = off.querySelector('.naif-dropdown-item__aside')!;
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

  it('a press opens the submenu, not the pointer passing over; a second press closes it (K-76)', () => {
    const { trigger, sub, items } = setup();
    // A press with the pointer: a click with a count (Enter's has none).
    const pointerPress = (el: Element) =>
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    trigger.click();
    items[1].dispatchEvent(new MouseEvent('pointerenter'));
    expect(sub.hidden, 'passing over opens nothing').toBe(true);
    expect(active(), 'focus follows the pointer').toBe(items[1]);
    pointerPress(items[1]);
    expect(sub.hidden, 'opened by a press').toBe(false);
    expect(active(), 'focus stays on the item').toBe(items[1]);
    items[2].dispatchEvent(new MouseEvent('pointerenter'));
    expect(sub.hidden, 'the way to it may cross another item').toBe(false);
    expect(active()).toBe(items[2]);
    items[1].dispatchEvent(new MouseEvent('pointerenter'));
    pointerPress(items[1]);
    expect(sub.hidden, 'a second press closes it').toBe(true);
    expect(active(), 'focus stays on the item').toBe(items[1]);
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

  it('closes when the page scrolls with its trigger out of view (K-73: in view, it follows)', () => {
    const { trigger, menu } = setup();
    trigger.click();
    // jsdom lays nothing out: the trigger has no box, so it is not in view.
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
    const inline = el.querySelectorAll<HTMLElement>('.naif-dropdown__panel')[2];
    expect(inline.classList).toContain('naif-layer--inline');
    expect(inline.hidden).toBe(false);
    expect(inline.hasAttribute('popover')).toBe(false);
    expect(inline.getAttribute('aria-label')).toBe('Row actions');
  });

  it('inline: the pointer does not take the focus from the page; inside the menu, focus follows it', () => {
    @Component({
      imports: [NaifDropdown, NaifDropdownItem],
      template: `<input id="field" />
        <naif-dropdown inline aria-label="Row actions">
          <button naifDropdownItem>Open console</button>
          <button naifDropdownItem>Snapshot</button>
        </naif-dropdown>`,
    })
    class Typing {}
    const fixture = TestBed.createComponent(Typing);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const field = el.querySelector<HTMLInputElement>('#field')!;
    const items = [...el.querySelectorAll<HTMLElement>('.naif-dropdown-item')];
    field.focus();
    items[0].dispatchEvent(new MouseEvent('pointerenter'));
    expect(document.activeElement, 'the reader is typing').toBe(field);
    items[0].focus();
    items[1].dispatchEvent(new MouseEvent('pointerenter'));
    expect(document.activeElement, 'in the menu, focus follows the pointer').toBe(items[1]);
    el.remove();
  });

  it('a menu named by nothing else is named by what opened it', () => {
    @Component({
      imports: [NaifDropdown, NaifDropdownItem, NaifDropdownTrigger],
      template: `<button [naifDropdownTrigger]="m">More</button>
        <naif-dropdown #m><button naifDropdownItem>Rename</button></naif-dropdown>`,
    })
    class Plain {}
    const fixture = TestBed.createComponent(Plain);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    button.click();
    fixture.detectChanges();
    const menu = (fixture.nativeElement as HTMLElement).querySelector('.naif-dropdown__panel')!;
    expect(button.id).toBeTruthy();
    expect(menu.getAttribute('aria-labelledby')).toBe(button.id);
  });
});

@Component({
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownTrigger, NaifContextMenuTrigger],
  template: `
    <div id="row" [naifContextMenu]="on() ? vm : null">
      <a id="link" href="#vm">SQL-PRD-01</a>
      <span id="plain">Running on HV-DC2-N04</span>
      <input id="field" aria-label="Note" />
    </div>
    <button id="more" aria-label="Actions for SQL-PRD-01" [naifDropdownTrigger]="vm"></button>
    <naif-dropdown #vm id="vm" title="VM · SQL-PRD-01">
      <button naifDropdownItem (click)="log.push('console')">Open console</button>
      <button naifDropdownItem (click)="log.push('checkpoint')">Create checkpoint</button>
    </naif-dropdown>
  `,
})
class ContextHost {
  on = signal(true);
  log: string[] = [];
}

describe('NaifContextMenuTrigger (K-46)', () => {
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
    const items = [...q('#vm').querySelectorAll<HTMLButtonElement>('[naifDropdownItem]')];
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
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownItemDescription],
  template: `<naif-dropdown inline aria-label="Products">
    <a naifDropdownItem href="/backup" selected (click)="$event.preventDefault()">
      Backup
      <span naifDropdownItemDescription>2 VMs past RPO</span>
    </a>
    <a naifDropdownItem href="/recovery" [selected]="false">Site Recovery</a>
    <a naifDropdownItem href="/admin" disabled disabledReason="Administrators only"
      >Administration</a
    >
    <button naifDropdownItem>Sign out</button>
    <button naifDropdownItem disabledReason="Exports are paused">Export</button>
  </naif-dropdown>`,
})
class Chooser {}

describe('NaifDropdownItem as a link and one of a set (K-55)', () => {
  function chooser() {
    const fixture = TestBed.createComponent(Chooser);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return [...el.querySelectorAll<HTMLElement>('[naifDropdownItem]')];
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
    expect(backup.classList).toContain('naif-dropdown-item--selected');
    expect(backup.querySelector('.naif-dropdown-item__check')).not.toBeNull();
    expect(recovery.getAttribute('role')).toBe('menuitemradio');
    expect(recovery.getAttribute('aria-checked')).toBe('false');
    expect(recovery.querySelector('.naif-dropdown-item__check')).toBeNull();
    expect(admin.getAttribute('role')).toBe('menuitem');
    expect(admin.hasAttribute('aria-checked')).toBe(false);
  });

  it('a second line sits under the words, outside them', () => {
    const [backup] = chooser();
    const line = backup.querySelector('.naif-dropdown-item__description')!;
    expect(line.textContent).toContain('2 VMs past RPO');
    expect(backup.querySelector('.naif-dropdown-item__label')!.textContent!.trim()).toBe('Backup');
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

  it('a reason alone never disables an item, nor shows (K-64)', () => {
    const exported = chooser()[4];
    expect(exported.getAttribute('aria-disabled')).toBeNull();
    expect(exported.querySelector('.naif-dropdown-item__aside')).toBeNull();
    expect(exported.hasAttribute('aria-describedby')).toBe(false);
  });
});

@Component({
  imports: [
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownTrigger,
    NaifDropdownDivider,
    NaifDropdownGroup,
    NaifDropdownItemAction,
    NaifDropdownItemIcon,
    NaifDropdownItemLabel,
    NaifDropdownItemDescription,
  ],
  template: `
    <naif-dropdown align="end" id="views" aria-label="Saved views">
      <button id="open-views" naifDropdownTrigger>Views</button>
      <naif-dropdown-group label="Saved">
        <naif-dropdown-item id="last-week" (click)="log.push('open')">
          <span naifDropdownItemIcon tone="var(--app-tone)">◆</span>
          <span naifDropdownItemLabel>Last week</span>
          <span naifDropdownItemDescription>12 alarms</span>
          <button id="forget" naifDropdownItemAction (click)="log.push('forget')">×</button>
        </naif-dropdown-item>
        <naif-dropdown-item id="clone" disabled hint="Power off the VM to clone it">
          Clone
        </naif-dropdown-item>
      </naif-dropdown-group>
      <naif-dropdown-divider />
      <naif-dropdown-group label="Manage">
        <naif-dropdown-item id="delete" critical (click)="log.push('delete')">
          Delete
        </naif-dropdown-item>
      </naif-dropdown-group>
    </naif-dropdown>
    <naif-dropdown popover popoverLabel="Filters" [focusable]="focusable()">
      <button id="open-filters" naifDropdownTrigger>Filters</button>
      <label>Severity <input id="severity" /></label>
      <naif-dropdown-item id="only-mine">Only mine</naif-dropdown-item>
    </naif-dropdown>
  `,
})
class Shaped {
  log: string[] = [];
  focusable = signal(false);
}

describe('NaifDropdown, as UIStruct writes it', () => {
  function shaped() {
    const fixture = TestBed.createComponent(Shaped);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
    const settle = () => fixture.detectChanges();
    const panels = [...el.querySelectorAll<HTMLElement>('.naif-dropdown__panel')];
    const dropdowns = fixture.debugElement
      .queryAll((d) => d.name === 'naif-dropdown')
      .map((d) => d.componentInstance as NaifDropdown);
    return { fixture, host: fixture.componentInstance, el, q, settle, panels, dropdowns };
  }

  it('takes its trigger inside it; the panel, not the host, carries the id and the name', () => {
    const { el, q, panels } = shaped();
    const trigger = q('#open-views');
    const host = el.querySelector('naif-dropdown')!;
    expect(host.hasAttribute('id')).toBe(false);
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(panels[0].id).toBe('views');
    expect(panels[0].getAttribute('aria-label')).toBe('Saved views');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-controls')).toBe('views');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('a click on the trigger opens it on its first item; open() says so', () => {
    const { q, settle, panels, dropdowns } = shaped();
    q('#open-views').click();
    settle();
    expect(dropdowns[0].open()).toBe(true);
    expect(panels[0].hidden).toBe(false);
    expect(q('#open-views').getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(q('#last-week'));
    dropdowns[0].close(true);
    settle();
    expect(dropdowns[0].open()).toBe(false);
    expect(active()).toBe(q('#open-views'));
  });

  it('toggle() and openMenu() open it from its trigger; ↓ on the trigger too', () => {
    const { q, settle, dropdowns } = shaped();
    const [views] = dropdowns;
    views.toggle();
    settle();
    expect(views.open()).toBe(true);
    expect(views.openedFrom()).toBe(q('#open-views'));
    views.toggle();
    expect(views.open()).toBe(false);
    views.openMenu();
    views.openMenu();
    expect(views.open()).toBe(true);
    views.close();
    q('#open-views').focus();
    expect(key('ArrowDown').defaultPrevented).toBe(true);
    expect(active()).toBe(q('#last-week'));
  });

  it('Enter and Space run an item that is neither a button nor a link, and close it', () => {
    const { host, q, dropdowns } = shaped();
    q('#open-views').click();
    q('#delete').focus();
    const event = key('Enter');
    expect(event.defaultPrevented).toBe(true);
    expect(host.log).toEqual(['delete']);
    expect(dropdowns[0].open()).toBe(false);
    expect(active()).toBe(q('#open-views'));
    q('#open-views').click();
    q('#delete').focus();
    key(' ');
    expect(host.log).toEqual(['delete', 'delete']);
  });

  it('a disabled item with a hint is reached, says why at its end, and does not run', () => {
    const { host, q, dropdowns } = shaped();
    const clone = q('#clone');
    expect(clone.getAttribute('aria-disabled')).toBe('true');
    const hint = clone.querySelector('.naif-dropdown-item__aside')!;
    expect(hint.textContent?.trim()).toBe('Power off the VM to clone it');
    expect(clone.getAttribute('aria-describedby')).toBe(hint.id);
    expect(clone.hasAttribute('title'), 'never a native tooltip (K-13)').toBe(false);
    q('#open-views').click();
    key('ArrowDown');
    expect(active(), 'the arrows reach it').toBe(clone);
    key('Enter');
    expect(host.log).toEqual([]);
    expect(dropdowns[0].open()).toBe(true);
  });

  it('a named group: role group, named by its LABEL; the arrows pass the label by', () => {
    const { el, q } = shaped();
    const groups = [...el.querySelectorAll('naif-dropdown-group')];
    expect(groups.map((g) => g.getAttribute('role'))).toEqual(['group', 'group']);
    const label = document.getElementById(groups[0].getAttribute('aria-labelledby')!);
    expect(label?.textContent?.trim()).toBe('Saved');
    q('#open-views').click();
    key('ArrowUp');
    expect(active(), 'round to the last item, in the second group').toBe(q('#delete'));
    expect(q('#delete').classList).toContain('naif-dropdown-item--critical');
  });

  it('the slots: an icon in the item’s ink, the label read before its second line', () => {
    const { q } = shaped();
    const item = q('#last-week');
    const lead = item.querySelector<HTMLElement>('[naifDropdownItemIcon]')!;
    expect(lead.classList).toContain('naif-dropdown-item__lead');
    expect(lead.style.color, 'tone is taken, not drawn: colour is state').toBe('');
    const text = item.querySelector('.naif-dropdown-item__text')!.textContent!;
    expect(text.indexOf('Last week')).toBe(0);
    expect(text.indexOf('12 alarms')).toBeGreaterThan(0);
  });

  it('a second action: its click is its own; → reaches it, ← comes back, Delete presses it', () => {
    const { host, q, dropdowns } = shaped();
    const forget = q('#forget');
    expect(forget.getAttribute('tabindex')).toBe('-1');
    q('#open-views').click();
    forget.click();
    expect(host.log, 'the item did not run').toEqual(['forget']);
    expect(dropdowns[0].open(), 'the menu stays open').toBe(true);
    expect(active()).toBe(q('#last-week'));
    key('ArrowRight');
    expect(active()).toBe(forget);
    key('ArrowLeft');
    expect(active()).toBe(q('#last-week'));
    key('Delete');
    expect(host.log).toEqual(['forget', 'forget']);
  });

  it('popover: a dialog named by popoverLabel that a press inside never closes', () => {
    const { q, settle, panels, dropdowns } = shaped();
    const trigger = q('#open-filters');
    const panel = panels[1];
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Filters');
    trigger.focus();
    expect(key('ArrowDown').defaultPrevented, 'the arrows are not the trigger’s').toBe(false);
    trigger.click();
    settle();
    expect(dropdowns[1].open()).toBe(true);
    expect(active(), 'the focus stays on the trigger').toBe(trigger);
    q('#severity').focus();
    q('#only-mine').click();
    expect(dropdowns[1].open(), 'a press inside').toBe(true);
    expect(key('ArrowDown').defaultPrevented, 'the field keeps its keys').toBe(false);
    key('Escape');
    expect(dropdowns[1].open()).toBe(false);
    expect(active()).toBe(trigger);
  });

  it('popover focusable: its items keep a tab stop', () => {
    const { host, q, settle } = shaped();
    expect(q('#only-mine').getAttribute('tabindex')).toBe('-1');
    host.focusable.set(true);
    settle();
    expect(q('#only-mine').getAttribute('tabindex')).toBe('0');
  });
});

@Component({ template: `<button id="anchor">Actions</button>` })
class Anchors {}

describe('NaifMenuService: menus from data (UIStruct StrctMenuService)', () => {
  let menus: NaifMenuService;
  let log: string[];
  let items: NaifMenuItem[];
  beforeEach(() => {
    menus = TestBed.inject(NaifMenuService);
    log = [];
    items = [
      { label: 'Open console', icon: 'console', action: (d) => log.push(`console ${d}`) },
      {
        label: 'Clone',
        disabled: true,
        hint: 'Power off the VM to clone it',
        action: () => log.push('clone'),
      },
      { divider: true },
      {
        label: 'Move to',
        children: [
          { label: 'HV-DC2-N02', action: (d) => log.push(`n02 ${d}`) },
          { label: 'HV-DC2-N04', action: (d) => log.push(`n04 ${d}`) },
        ],
      },
      { label: 'Delete', critical: true, action: () => log.push('delete') },
    ];
  });
  afterEach(() => menus.close());

  const panel = () =>
    document.querySelector<HTMLElement>(
      'body > naif-menu-panel > naif-dropdown > .naif-dropdown__panel',
    );
  const entries = (root: Element | null = panel()) => [
    ...(root?.querySelectorAll<HTMLButtonElement>(':scope > [naifDropdownItem]') ?? []),
  ];

  it('opens beside its anchor, on its first entry; choosing one runs it with the data', () => {
    const fixture = TestBed.createComponent(Anchors);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const anchor = el.querySelector<HTMLButtonElement>('#anchor')!;
    const chosen: NaifMenuItem[] = [];
    menus.open({
      anchor,
      placement: 'bottom-end',
      items,
      data: 'SQL-PRD-01',
      onSelect: (i) => chosen.push(i),
    });
    const menu = panel()!;
    expect(menu.hidden).toBe(false);
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.getAttribute('data-naif-side')).toBe('below');
    expect(menu.querySelector('naif-dropdown-divider')).not.toBeNull();
    const [console, clone, move, del] = entries();
    expect(active()).toBe(console);
    expect(clone.getAttribute('aria-disabled')).toBe('true');
    expect(clone.querySelector('.naif-dropdown-item__aside')?.textContent?.trim()).toBe(
      'Power off the VM to clone it',
    );
    expect(move.getAttribute('aria-haspopup')).toBe('menu');
    expect(del.classList).toContain('naif-dropdown-item--critical');
    clone.click();
    expect(log, 'an entry that cannot run').toEqual([]);
    console.click();
    expect(log).toEqual(['console SQL-PRD-01']);
    expect(chosen).toEqual([items[0]]);
    expect(panel(), 'closed and gone').toBeNull();
    expect(active(), 'the focus back on the anchor').toBe(anchor);
  });

  it('a submenu from children: → opens it, its entry runs and both close', () => {
    menus.open({ x: 40, y: 50, items, data: 7 });
    const [, , move] = entries();
    move.focus();
    key('ArrowRight');
    const sub = document.getElementById(move.getAttribute('aria-controls')!)!;
    expect(sub.hidden).toBe(false);
    TestBed.inject(ApplicationRef).tick();
    expect(move.getAttribute('aria-expanded')).toBe('true');
    const [n02] = entries(sub);
    expect(active()).toBe(n02);
    n02.click();
    expect(log).toEqual(['n02 7']);
    expect(panel()).toBeNull();
  });

  it('opens at a point: the mat’s corner on it', () => {
    menus.open({ x: 120, y: 80, items });
    expect(panel()!.style.left).toBe('126px');
    expect(panel()!.style.top).toBe('86px');
  });

  it('one at a time; Esc and close() close it', () => {
    menus.open({ x: 10, y: 10, items });
    menus.open({ x: 30, y: 30, items });
    expect(document.querySelectorAll('body > naif-menu-panel').length).toBe(1);
    key('Escape');
    expect(panel()).toBeNull();
    menus.open({ x: 10, y: 10, items });
    menus.close();
    expect(panel()).toBeNull();
  });

  it('no entries, no menu', () => {
    menus.open({ x: 10, y: 10, items: [] });
    expect(panel()).toBeNull();
  });
});

@Component({
  imports: [NaifContextMenuTrigger],
  template: `<div
    id="row"
    [naifContextMenu]="items"
    [naifContextMenuData]="'SQL-PRD-01'"
    (menuSelect)="chosen.push($event.label!)"
  >
    <a id="link" href="#vm">SQL-PRD-01</a>
  </div>`,
})
class DataContext {
  chosen: string[] = [];
  log: string[] = [];
  items: NaifMenuItem[] = [
    { label: 'Open console', action: (d) => this.log.push(`console ${d}`) },
    { label: 'Create checkpoint', action: (d) => this.log.push(`checkpoint ${d}`) },
  ];
}

describe('[naifContextMenu] with entries (UIStruct StrctContextMenuTrigger)', () => {
  afterEach(() => TestBed.inject(NaifMenuService).close());
  const panel = () =>
    document.querySelector<HTMLElement>(
      'body > naif-menu-panel > naif-dropdown > .naif-dropdown__panel',
    );

  it('the right button opens the entries where it pressed; choosing says which, with the data', () => {
    const fixture = TestBed.createComponent(DataContext);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const link = el.querySelector<HTMLElement>('#link')!;
    const event = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 200,
      clientY: 100,
    });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(panel()!.style.left).toBe('206px');
    panel()!.querySelectorAll<HTMLElement>('[naifDropdownItem]')[1].click();
    const host = fixture.componentInstance;
    expect(host.log).toEqual(['checkpoint SQL-PRD-01']);
    expect(host.chosen).toEqual(['Create checkpoint']);
    expect(active(), 'the focus back on what was pressed').toBe(link);
  });

  it('Shift+F10 opens it beside the focused element', () => {
    const fixture = TestBed.createComponent(DataContext);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#link')!;
    link.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'F10',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(panel()!.getAttribute('data-naif-side')).toBe('below');
    key('Escape');
    expect(panel()).toBeNull();
    expect(active()).toBe(link);
  });
});

@Component({
  imports: [NaifMenuPanel],
  template: `<button id="opener">Actions</button>
    @if (at(); as a) {
      <naif-menu-panel
        [items]="items"
        [x]="a.x"
        [y]="a.y"
        [anchorRect]="a.rect"
        placement="bottom-end"
        [offset]="a.offset"
        (select)="log.push('select ' + $event.label)"
        (closed)="log.push('closed'); at.set(null)"
        (close)="log.push('close')"
      />
    }`,
})
class WrittenPanel {
  readonly at = signal<{ x: number; y: number; rect: DOMRect | null; offset?: number } | null>(
    null,
  );
  log: string[] = [];
  items: NaifMenuItem[] = [
    { label: 'Clone', disabled: true, hint: 'Power off the VM to clone it' },
    { label: 'Open console', action: () => this.log.push('ran') },
    {
      label: 'Move to',
      children: [{ label: 'HV-DC2-N02' }, { label: 'HV-DC2-N04' }],
    },
  ];
}

describe('NaifMenuPanel written in a page (UIStruct strct-menu-panel)', () => {
  function written(at: { x: number; y: number; rect: DOMRect | null; offset?: number }) {
    const fixture = TestBed.createComponent(WrittenPanel);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const opener = el.querySelector<HTMLElement>('#opener')!;
    opener.focus();
    fixture.componentInstance.at.set(at);
    fixture.detectChanges();
    TestBed.tick();
    const panel = () =>
      el.querySelector<HTMLElement>('naif-menu-panel > naif-dropdown > .naif-dropdown__panel');
    const entries = (root: Element | null = panel()) => [
      ...(root?.querySelectorAll<HTMLElement>(':scope > [naifDropdownItem]') ?? []),
    ];
    return { fixture, host: fixture.componentInstance, el, opener, panel, entries };
  }

  it('opens as it is drawn, at its point, on its first entry that can run', () => {
    const { panel, entries } = written({ x: 120, y: 80, rect: null });
    const menu = panel()!;
    expect(menu.hidden).toBe(false);
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.style.left).toBe('126px');
    expect(menu.style.top).toBe('86px');
    const [clone, console] = entries();
    expect(clone.getAttribute('aria-disabled')).toBe('true');
    expect(active(), 'past the one that cannot run').toBe(console);
  });

  it('beside anchorRect, on the placement side, offset away', () => {
    // The box is laid on the panel's empty anchor, a fixed element; jsdom
    // has no layout, so its box is read back from its style.
    const real = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (!this.classList.contains('naif-menu-panel__anchor')) return real.call(this);
      const [top, left, width, height] = ['top', 'left', 'width', 'height'].map(
        (side) => parseFloat(this.style.getPropertyValue(side)) || 0,
      );
      return { top, left, width, height, bottom: top + height, right: left + width } as DOMRect;
    });
    try {
      const rect = { top: 100, left: 100, width: 200, height: 30, bottom: 130, right: 300 };
      const { panel } = written({ x: 0, y: 0, rect: rect as DOMRect, offset: 4 });
      expect(panel()!.getAttribute('data-naif-side')).toBe('below');
      expect(panel()!.style.top).toBe('134px');
      expect(panel()!.style.left, 'bottom-end: at the box’s end').toBe('300px');
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('beside anchorRect, a press on the opener is the opener’s: its click decides, not the press', () => {
    const real = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (!this.classList.contains('naif-menu-panel__anchor')) return real.call(this);
      const [top, left, width, height] = ['top', 'left', 'width', 'height'].map(
        (side) => parseFloat(this.style.getPropertyValue(side)) || 0,
      );
      return { top, left, width, height, bottom: top + height, right: left + width } as DOMRect;
    });
    try {
      const rect = { top: 100, left: 100, width: 80, height: 28, bottom: 128, right: 180 };
      const { fixture, host, opener, panel } = written({ x: 0, y: 0, rect: rect as DOMRect });
      const press = (target: Element, x: number, y: number) => {
        target.dispatchEvent(
          new MouseEvent('pointerdown', { bubbles: true, composed: true, clientX: x, clientY: y }),
        );
        fixture.detectChanges();
      };
      press(opener, 140, 114);
      expect(host.log, 'in the box: not outside').toEqual([]);
      expect(panel()).not.toBeNull();
      press(document.body, 400, 300);
      expect(host.log, 'outside the box: closed').toEqual(['closed', 'close']);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('choosing says which, then that it closed; the page runs nothing, the focus goes back', () => {
    const { fixture, host, opener, panel, entries } = written({ x: 10, y: 10, rect: null });
    entries()[1].click();
    fixture.detectChanges();
    expect(host.log).toEqual(['select Open console', 'closed', 'close']);
    expect(panel(), 'the page removed it').toBeNull();
    expect(active()).toBe(opener);
  });

  it('Esc closes it and says so, closed then close', () => {
    const { fixture, host, opener, panel } = written({ x: 10, y: 10, rect: null });
    key('Escape');
    fixture.detectChanges();
    expect(host.log).toEqual(['closed', 'close']);
    expect(panel()).toBeNull();
    expect(active()).toBe(opener);
  });

  it('an entry with children opens them beside it; their choice is said by the panel', () => {
    const { fixture, host, entries } = written({ x: 10, y: 10, rect: null });
    const move = entries()[2];
    expect(move.getAttribute('aria-haspopup')).toBe('menu');
    move.focus();
    key('ArrowRight');
    const sub = document.getElementById(move.getAttribute('aria-controls')!)!;
    expect(sub.hidden).toBe(false);
    expect(words(active())).toBe('HV-DC2-N02');
    key('Escape');
    expect(sub.hidden, 'Esc closes only the submenu').toBe(true);
    expect(host.log).toEqual([]);
    key('ArrowRight', move);
    entries(sub)[1].click();
    fixture.detectChanges();
    expect(host.log).toEqual(['select HV-DC2-N04', 'closed', 'close']);
  });
});

@Component({
  imports: [NaifMenuPanel],
  template: `<div id="flow">
    <naif-menu-panel
      submenu
      [items]="items"
      (select)="log.push('select ' + $event.label)"
      (closed)="log.push('closed')"
      (close)="log.push('close')"
      (back)="log.push('back')"
    />
  </div>`,
})
class FlowPanel {
  log: string[] = [];
  items: NaifMenuItem[] = [
    { label: 'Clone', disabled: true },
    { label: 'Open console' },
    { label: 'Create checkpoint' },
  ];
}

describe('NaifMenuPanel submenu: drawn in the flow of the page', () => {
  function flow() {
    const fixture = TestBed.createComponent(FlowPanel);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const panel = el.querySelector<HTMLElement>('.naif-dropdown__panel')!;
    const entries = [...panel.querySelectorAll<HTMLElement>(':scope > [naifDropdownItem]')];
    return { fixture, host: fixture.componentInstance, el, panel, entries };
  }

  it('shown in the page, no layer, its first entry that can run focused', () => {
    const { panel, entries } = flow();
    expect(panel.hidden).toBe(false);
    expect(panel.classList).toContain('naif-layer--inline');
    expect(active()).toBe(entries[1]);
  });

  it('↓ ↑ go round; choosing says which', () => {
    const { host, entries } = flow();
    key('ArrowDown');
    expect(active()).toBe(entries[2]);
    active().click();
    expect(host.log).toEqual(['select Create checkpoint']);
  });

  it('← asks for back; Esc and Tab say it closed', () => {
    const { host } = flow();
    const left = key('ArrowLeft');
    expect(left.defaultPrevented).toBe(true);
    expect(host.log).toEqual(['back']);
    const esc = key('Escape');
    expect(esc.defaultPrevented).toBe(true);
    expect(host.log).toEqual(['back', 'closed', 'close']);
    const tab = key('Tab');
    expect(tab.defaultPrevented, 'Tab moves on').toBe(false);
    expect(host.log).toEqual(['back', 'closed', 'close', 'closed', 'close']);
  });

  it('right to left, → asks for back', () => {
    const { host, panel } = flow();
    panel.style.direction = 'rtl';
    key('ArrowLeft');
    expect(host.log).toEqual([]);
    key('ArrowRight');
    expect(host.log).toEqual(['back']);
  });
});

@Component({
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownTrigger, NaifSubmenu],
  template: `
    <button id="trigger" [naifDropdownTrigger]="menu">Actions</button>
    <naif-dropdown #menu id="menu">
      <naif-dropdown-item (click)="log.push('console')">Open console</naif-dropdown-item>
      <naif-submenu label="Power" icon="power">
        <span naifSubmenuLabel> · 2</span>
        <naif-dropdown-item (click)="log.push('start')">Start</naif-dropdown-item>
        <naif-dropdown-item disabled disabledReason="operator only" (click)="log.push('off')"
          >Turn off</naif-dropdown-item
        >
      </naif-submenu>
      <naif-dropdown-item (click)="log.push('checkpoint')">Create checkpoint</naif-dropdown-item>
    </naif-dropdown>
  `,
})
class Submenus {
  log: string[] = [];
}

describe('NaifSubmenu (UIStruct strct-submenu)', () => {
  function submenus() {
    const fixture = TestBed.createComponent(Submenus);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector<HTMLElement>('#trigger')!;
    const menu = el.querySelector<HTMLElement>('#menu')!;
    const power = el.querySelector<HTMLElement>('naif-submenu > [naifDropdownItem]')!;
    const sub = el.querySelector<HTMLElement>('naif-submenu .naif-dropdown__panel')!;
    const subItems = [...sub.querySelectorAll<HTMLElement>('naif-dropdown-item')];
    const submenu = fixture.debugElement.query((d) => d.name === 'naif-submenu')
      .componentInstance as NaifSubmenu;
    return {
      fixture,
      host: fixture.componentInstance,
      trigger,
      menu,
      power,
      sub,
      subItems,
      submenu,
    };
  }

  it('an item of its menu that opens a menu; [naifSubmenuLabel] adds to its words', () => {
    const { power, sub } = submenus();
    expect(power.getAttribute('role')).toBe('menuitem');
    expect(power.getAttribute('aria-haspopup')).toBe('menu');
    expect(power.getAttribute('aria-controls')).toBe(sub.id);
    expect(words(power)).toBe('Power · 2');
    expect(power.querySelector('naif-icon')).not.toBeNull();
    expect(sub.getAttribute('role')).toBe('menu');
  });

  it('its items are its own menu’s, not the outer one’s', () => {
    const { trigger, power } = submenus();
    trigger.click();
    key('ArrowDown');
    expect(active()).toBe(power);
    key('ArrowDown');
    expect(words(active())).toBe('Create checkpoint');
    key('ArrowDown');
    expect(words(active()), 'round, past the submenu’s items').toBe('Open console');
  });

  it('→ opens it on its first item; ← and Esc close it back to its item', () => {
    const { fixture, trigger, menu, power, sub, subItems, submenu } = submenus();
    trigger.click();
    power.focus();
    key('ArrowRight');
    fixture.detectChanges();
    expect(sub.hidden).toBe(false);
    expect(submenu.open()).toBe(true);
    expect(sub.getAttribute('data-naif-side')).toBe('after');
    expect(active()).toBe(subItems[0]);
    key('ArrowDown');
    expect(active(), 'the item that cannot run is reached').toBe(subItems[1]);
    key('ArrowLeft');
    expect(sub.hidden).toBe(true);
    expect(submenu.open()).toBe(false);
    expect(active()).toBe(power);
    key('ArrowRight');
    key('Escape');
    expect(sub.hidden).toBe(true);
    expect(menu.hidden, 'the menu stays').toBe(false);
    expect(active()).toBe(power);
  });

  it('Enter opens it; running its item closes both and gives the focus to the trigger', () => {
    const { host, trigger, menu, power, sub, subItems } = submenus();
    trigger.click();
    power.focus();
    power.click();
    expect(sub.hidden).toBe(false);
    expect(active()).toBe(subItems[0]);
    subItems[1].click();
    expect(host.log, 'the item that cannot run').toEqual([]);
    subItems[0].click();
    expect(host.log).toEqual(['start']);
    expect(sub.hidden).toBe(true);
    expect(menu.hidden).toBe(true);
    expect(active()).toBe(trigger);
  });

  it('open, set, opens and closes it while its menu is open, and only then', () => {
    const { fixture, trigger, sub, submenu } = submenus();
    submenu.open.set(true);
    fixture.detectChanges();
    expect(sub.hidden, 'its menu is closed').toBe(true);
    expect(submenu.open()).toBe(false);
    trigger.click();
    submenu.open.set(true);
    fixture.detectChanges();
    expect(sub.hidden).toBe(false);
    submenu.open.set(false);
    fixture.detectChanges();
    expect(sub.hidden).toBe(true);
  });
});

describe('NaifDropdownItem: its name never goes (K-73)', () => {
  it('the name wraps, never cut; why it cannot run follows it, under it when both do not fit', () => {
    const { items } = setup();
    const off = items[4];
    const line = off.querySelector<HTMLElement>('.naif-dropdown-item__text')!;
    const label = line.querySelector<HTMLElement>('.naif-dropdown-item__label')!;
    const reason = off.querySelector<HTMLElement>('.naif-dropdown-item__aside')!;
    expect(reason.parentElement, 'the name and the reason share one line that wraps').toBe(line);
    expect(label.nextElementSibling).toBe(reason);
    expect(getComputedStyle(line).flexWrap).toBe('wrap');
    expect(getComputedStyle(label).whiteSpace).toBe('normal');
    expect(getComputedStyle(label).textOverflow, 'the name is never cut').not.toBe('ellipsis');
    expect(getComputedStyle(reason).whiteSpace, 'a long reason wraps inside the menu').toBe(
      'normal',
    );
    expect(getComputedStyle(reason).flexShrink).not.toBe('0');
    const row = getComputedStyle(off);
    expect(row.minHeight, 'the row grows to hold a second line').toContain('--nf-menu-item-h');
    expect(row.height).not.toContain('--nf-menu-item-h');
    const shortcut = items[0].querySelector<HTMLElement>('.naif-dropdown-item__aside--key')!;
    expect(getComputedStyle(shortcut).whiteSpace, 'a shortcut stays whole').toBe('nowrap');
  });

  it('the icon keeps to the name, not the middle of the wrapped words', () => {
    const { items } = setup();
    const off = items[4];
    const icon = off.querySelector<HTMLElement>('.naif-icon')!;
    expect(getComputedStyle(off).alignItems, 'the row does not centre the block').toBe(
      'flex-start',
    );
    expect(
      getComputedStyle(icon).getPropertyValue('margin-block-start'),
      'the icon in the same place',
    ).toContain('--nf-menu-item-h');
  });
});

@Component({
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownTrigger],
  template: `<div id="pane" style="overflow: auto">
      <button id="filter" [naifDropdownTrigger]="filters">Filter</button>
    </div>
    <naif-dropdown #filters id="filters" aria-label="Filter">
      <button naifDropdownItem>Only running</button>
    </naif-dropdown>`,
})
class InPane {}

describe('NaifDropdown while the page scrolls (K-73)', () => {
  const rect = (top: number, left = 20, width = 80, height = 28) =>
    ({
      top,
      left,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
  const scroll = (target: EventTarget = document) => target.dispatchEvent(new Event('scroll'));

  it('follows its trigger while the trigger is in view, and closes once it has left', () => {
    const { trigger, menu } = setup();
    let at = rect(100);
    vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(() => at);
    trigger.click();
    const before = menu.style.top;
    at = rect(60);
    scroll();
    expect(menu.hidden, 'a filter being filled in stays open').toBe(false);
    expect(menu.style.top, 'placed again beside its trigger').not.toBe(before);
    at = rect(-40);
    scroll();
    expect(menu.hidden, 'the trigger has left the view').toBe(true);
  });

  it('a scroll inside its panel is its own', () => {
    const { trigger, menu } = setup();
    trigger.click();
    scroll(menu);
    expect(menu.hidden).toBe(false);
  });

  it('closes once its trigger is scrolled out of the box that holds it', () => {
    const fixture = TestBed.createComponent(InPane);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const pane = el.querySelector<HTMLElement>('#pane')!;
    const trigger = el.querySelector<HTMLElement>('#filter')!;
    const menu = el.querySelector<HTMLElement>('#filters')!;
    vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 300, 100));
    let at = rect(40);
    vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(() => at);
    trigger.click();
    scroll(pane);
    expect(menu.hidden, 'still in the box').toBe(false);
    at = rect(120);
    scroll(pane);
    expect(menu.hidden, 'in the window, but cut by the box').toBe(true);
  });

  it('opened at a point — a context menu — a scroll closes it', () => {
    const fixture = TestBed.createComponent(ContextHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const link = el.querySelector<HTMLElement>('#link')!;
    const menu = el.querySelector<HTMLElement>('#vm')!;
    vi.spyOn(link, 'getBoundingClientRect').mockReturnValue(rect(100));
    link.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 110 }),
    );
    expect(menu.hidden).toBe(false);
    scroll();
    expect(menu.hidden).toBe(true);
  });

  it('a menu from data closes on a scroll, as UIStruct’s menu service did', () => {
    const fixture = TestBed.createComponent(Anchors);
    fixture.detectChanges();
    const anchor = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#anchor')!;
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100));
    const menus = TestBed.inject(NaifMenuService);
    menus.open({ anchor, items: [{ label: 'Open console' }] });
    expect(document.querySelector('body > naif-menu-panel')).not.toBeNull();
    scroll();
    expect(document.querySelector('body > naif-menu-panel')).toBeNull();
  });
});

@Component({
  imports: [NaifContextMenuTrigger],
  template: `<div id="row" [naifContextMenu]="items()">
    <a id="link" href="#vm">SQL-PRD-01</a>
  </div>`,
})
class LiveContext {
  items = signal<NaifMenuItem[]>([{ label: 'Open console' }]);
}

describe('[naifContextMenu] follows its entries while open (K-73)', () => {
  afterEach(() => TestBed.inject(NaifMenuService).close());

  it('entries that arrive after it opened are drawn in place; none left closes it', () => {
    const fixture = TestBed.createComponent(LiveContext);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#link')!;
    link.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 50 }),
    );
    const entries = () =>
      [...document.querySelectorAll<HTMLElement>('body > naif-menu-panel [naifDropdownItem]')].map(
        (e) => e.textContent!.trim(),
      );
    expect(entries()).toEqual(['Open console']);
    const first = active();
    fixture.componentInstance.items.set([{ label: 'Open console' }, { label: 'Delete' }]);
    fixture.detectChanges();
    TestBed.tick();
    expect(entries(), 'the rights arrived').toEqual(['Open console', 'Delete']);
    expect(active().textContent!.trim(), 'the focus kept in the menu').toBe(
      first.textContent!.trim(),
    );
    fixture.componentInstance.items.set([]);
    fixture.detectChanges();
    TestBed.tick();
    expect(document.querySelector('body > naif-menu-panel'), 'nothing left: it closes').toBeNull();
  });
});
