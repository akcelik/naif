import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifMenubar, NaifMenubarItem, NaifMenubarPick } from './menubar';

const ran: string[] = [];

const MENUS: NaifMenubarItem[] = [
  {
    id: 'file',
    label: 'File',
    items: [
      { label: 'New virtual machine', icon: 'plus', action: () => ran.push('new') },
      { label: 'Open console', icon: 'console', data: 'SQL-PRD-01' },
      { divider: true },
      { label: 'Turn off', disabled: true, hint: 'Requires Compute Operator role' },
      { label: 'Delete', critical: true },
    ],
  },
  {
    id: 'view',
    label: 'View',
    items: [
      {
        label: 'Density',
        children: [{ label: 'Comfortable' }, { label: 'Compact' }],
      },
      { label: 'Refresh', icon: 'refresh', hint: 'Reads every host again' },
    ],
  },
  {
    id: 'help',
    label: 'Help',
    items: [
      { label: 'Keyboard shortcuts' },
      { label: 'Send feedback', disabledReason: 'Feedback is off for this console' },
    ],
  },
];

@Component({
  imports: [NaifMenubar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-menubar
      [menus]="menus"
      (select)="picks.push($event)"
      (picked)="uiPicks.push($event)"
    />
    <button id="after">After</button>`,
})
class Host {
  menus = MENUS;
  picks: NaifMenubarPick[] = [];
  uiPicks: NaifMenubarPick[] = [];
}

function setup() {
  ran.length = 0;
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  document.body.append(fixture.nativeElement);
  const el = fixture.nativeElement as HTMLElement;
  const settle = () => fixture.detectChanges();
  const tops = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-menubar__top')];
  const menu = (i: number) =>
    el.querySelector<HTMLElement>(`#${tops()[i].getAttribute('aria-controls')}`)!;
  const items = (i: number) => [...menu(i).querySelectorAll<HTMLElement>('[naifDropdownItem]')];
  return { fixture, host: fixture.componentInstance, el, settle, tops, menu, items };
}

const key = (k: string, target: Element | null = document.activeElement) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target!.dispatchEvent(event);
  return event;
};
const active = () => document.activeElement as HTMLElement;
const words = (el: Element | null) => (el?.textContent ?? '').trim();

describe('NaifMenubar', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a named menubar of menu titles, one of them a tab stop', () => {
    const { el, tops, menu, settle } = setup();
    const bar = el.querySelector('[role="menubar"]')!;
    expect(bar.getAttribute('aria-label')).toBe('Application menu');
    expect(tops().map(words)).toEqual(['File', 'View', 'Help']);
    for (const top of tops()) {
      expect(top.getAttribute('role')).toBe('menuitem');
      expect(top.getAttribute('aria-haspopup')).toBe('menu');
      expect(top.getAttribute('aria-expanded')).toBe('false');
    }
    expect(tops().map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(menu(0).getAttribute('role')).toBe('menu');
    tops()[0].click();
    settle();
    expect(menu(0).getAttribute('aria-labelledby'), 'named by its title').toBe(tops()[0].id);
  });

  it('opens a menu with a press, on its first entry, and closes it with another', () => {
    const { tops, settle, items } = setup();
    tops()[0].click();
    settle();
    expect(tops()[0].getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(items(0)[0]);
    tops()[0].click();
    settle();
    expect(tops()[0].getAttribute('aria-expanded')).toBe('false');
    expect(active(), 'focus back on the title').toBe(tops()[0]);
  });

  it('goes along the bar with ← → and Home End, moving its tab stop', () => {
    const { tops, settle } = setup();
    tops()[0].focus();
    key('ArrowRight');
    settle();
    expect(active()).toBe(tops()[1]);
    expect(tops()[1].getAttribute('tabindex')).toBe('0');
    expect(tops()[0].getAttribute('tabindex')).toBe('-1');
    key('ArrowLeft');
    key('ArrowLeft');
    expect(active(), 'round to the last').toBe(tops()[2]);
    key('Home');
    expect(active()).toBe(tops()[0]);
    key('End');
    expect(active()).toBe(tops()[2]);
  });

  it('opens on ↓ (first entry) and ↑ (last entry); Enter opens without a click', () => {
    const { tops, settle, items } = setup();
    tops()[0].focus();
    key('ArrowDown');
    settle();
    expect(active()).toBe(items(0)[0]);
    key('Escape');
    settle();
    expect(active()).toBe(tops()[0]);
    key('ArrowUp');
    settle();
    expect(words(active().querySelector('.naif-dropdown-item__label'))).toBe('Delete');
    key('Escape');
    settle();
    const enter = key('Enter');
    settle();
    expect(enter.defaultPrevented, 'the key opens it; no click follows to close it').toBe(true);
    expect(tops()[0].getAttribute('aria-expanded')).toBe('true');
  });

  it('moves to the next and previous menu with → ← inside an open one', () => {
    const { tops, settle, items } = setup();
    tops()[0].click();
    settle();
    key('ArrowRight');
    settle();
    expect(tops()[0].getAttribute('aria-expanded')).toBe('false');
    expect(tops()[1].getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(items(1)[0]);
    key('ArrowLeft');
    settle();
    expect(tops()[0].getAttribute('aria-expanded')).toBe('true');
    key('ArrowLeft');
    settle();
    expect(tops()[2].getAttribute('aria-expanded'), 'round to the last').toBe('true');
  });

  it('opens an entry’s submenu with →, and comes back with ←', () => {
    const { tops, settle, items, el } = setup();
    tops()[1].click();
    settle();
    const density = items(1)[0];
    expect(density.getAttribute('aria-haspopup')).toBe('menu');
    key('ArrowRight', density);
    settle();
    expect(density.getAttribute('aria-expanded')).toBe('true');
    const sub = el.querySelector<HTMLElement>(`#${density.getAttribute('aria-controls')}`)!;
    expect(words(active())).toBe('Comfortable');
    expect(sub.contains(active())).toBe(true);
    key('ArrowLeft');
    settle();
    expect(active(), 'back on its entry; the bar stays where it was').toBe(density);
    expect(tops()[1].getAttribute('aria-expanded')).toBe('true');
  });

  it('runs an entry: its action, then select (and UIStruct’s picked), and the menu closes', () => {
    const { tops, settle, items, host } = setup();
    tops()[0].click();
    settle();
    items(0)[0].click();
    settle();
    expect(ran).toEqual(['new']);
    expect(host.picks.map((p) => [p.menu.id, p.item.label])).toEqual([
      ['file', 'New virtual machine'],
    ]);
    expect(host.uiPicks).toEqual(host.picks);
    expect(tops()[0].getAttribute('aria-expanded')).toBe('false');
    expect(active()).toBe(tops()[0]);
  });

  it('keeps an entry that cannot run, says why, and never runs it', () => {
    const { tops, settle, items, host } = setup();
    tops()[0].click();
    settle();
    const off = items(0)[2];
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.textContent).toContain('Requires Compute Operator role');
    off.click();
    settle();
    expect(host.picks.length).toBe(0);
    expect(items(0)[3].classList).toContain('naif-dropdown-item--critical');
  });

  it('never takes a reason given alone as unavailable (K-64)', () => {
    const { tops, settle, items, host } = setup();
    tops()[2].click();
    settle();
    const alone = items(2)[1];
    expect(alone.getAttribute('aria-disabled')).toBeNull();
    expect(alone.textContent).not.toContain('Feedback is off for this console');
    alone.click();
    settle();
    expect(host.picks.map((p) => p.item.label)).toEqual(['Send feedback']);
  });

  it('gives an entry with a submenu no pick of its own', () => {
    const { tops, settle, items, host } = setup();
    tops()[1].click();
    settle();
    items(1)[0].click();
    settle();
    expect(host.picks.length).toBe(0);
    expect(items(1)[0].getAttribute('aria-expanded')).toBe('true');
  });
});
