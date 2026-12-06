import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifToastOutlet, NaifToastService } from '@akcelik/naif/toast';
import { NaifShellNav } from './navigator';
import { NaifShellRail, NaifShellView } from './rail';
import { NaifShell, NaifShellMain, NaifShellSearch, naifShellTier } from './shell';
import { NaifShellBar } from './shell-bar';
import { NaifTaskbar } from './taskbar';

@Component({
  imports: [
    NaifShell,
    NaifShellBar,
    NaifShellSearch,
    NaifShellRail,
    NaifShellView,
    NaifShellNav,
    NaifShellMain,
    NaifTaskbar,
    NaifField,
    NaifInput,
  ],
  template: `
    <naif-shell [storageKey]="key()" [searchShortcut]="shortcut()">
      <header naif-shell-bar product="Console">
        <naif-field naifShellSearch label="Search" labelHidden>
          <input naif-input type="search" id="search" />
        </naif-field>
        <button id="user">ops-compute</button>
      </header>
      <nav naif-shell-rail [(view)]="view">
        <button naif-shell-view view="hosts" icon="cl" aria-label="Hosts & clusters"></button>
        <button naif-shell-view view="storage" icon="vg" aria-label="Storage"></button>
        <button naif-shell-view id="settings" icon="settings" aria-label="Settings" end></button>
      </nav>
      <nav
        naif-shell-nav
        title="Storage"
        [(filter)]="filter"
        summary="6 volume groups · 24 CSVs"
        total="312 TB"
        (reveal)="revealed = revealed + 1"
      >
        <a id="object" href="#vg" (click)="$event.preventDefault()">DC2.TnD.VG.01</a>
      </nav>
      <main naifShellMain id="content"><p>The page</p></main>
      <footer naif-taskbar></footer>
    </naif-shell>
  `,
})
class Host {
  readonly key = signal('');
  readonly shortcut = signal(true);
  view = 'storage';
  filter = '';
  revealed = 0;
  readonly shell = viewChild.required(NaifShell);
}

/** A shell with its own toast stack in it. */
@Component({
  imports: [NaifShell, NaifShellBar, NaifShellMain, NaifTaskbar, NaifToastOutlet],
  template: `
    <naif-shell>
      <header naif-shell-bar product="Console"><button id="user">ops</button></header>
      <main naifShellMain id="page"><p>The page</p></main>
      <footer naif-taskbar></footer>
      <naif-toast-outlet />
    </naif-shell>
  `,
})
class ToastHost {}

const key = (k: string, init: KeyboardEventInit = {}, target: EventTarget | null = null) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  (target ?? document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};
const active = () => document.activeElement as HTMLElement;

function setup(before?: (host: Host) => void) {
  const fixture: ComponentFixture<Host> = TestBed.createComponent(Host);
  before?.(fixture.componentInstance);
  const settle = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  settle();
  const el = fixture.nativeElement as HTMLElement;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
  return {
    fixture,
    host: fixture.componentInstance,
    shell: fixture.componentInstance.shell(),
    el,
    q,
    settle,
    shellEl: q('naif-shell'),
    bar: q('header'),
    rail: q('nav[naif-shell-rail]'),
    nav: q('nav[naif-shell-nav]'),
    main: q('main'),
    taskbar: q('footer'),
    search: q<HTMLInputElement>('#search'),
    views: Array.from(el.querySelectorAll<HTMLButtonElement>('[naif-shell-view]')),
    handle: () => q('.naif-shell-nav__handle'),
  };
}

/** A shell with no naifShellMain (review §6). */
@Component({
  imports: [NaifShell, NaifShellBar],
  template: `<naif-shell storageKey=""
    ><header naif-shell-bar product="Console"></header>
    <div>Page</div></naif-shell
  >`,
})
class NoMain {}

/** The page's own main, deeper down, named by skipLinkTarget (UIStruct's way, K-69). */
@Component({
  imports: [NaifShell, NaifShellBar],
  template: `<naif-shell storageKey="" skipLinkTarget="page-main"
    ><header naif-shell-bar product="Console"></header>
    <div><main id="page-main" tabindex="-1">Page</main></div></naif-shell
  >`,
})
class TargetMain {}

describe('NaifShell', () => {
  afterEach(() => localStorage.clear());

  it('with a skipLinkTarget has a place to go, and says nothing (K-69)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(TargetMain);
    fixture.detectChanges();
    await fixture.whenStable();
    const skip = (fixture.nativeElement as HTMLElement).querySelector('.naif-shell__skip');
    expect(skip?.getAttribute('href')).toBe('#page-main');
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/\[naif-shell\]/);
    warn.mockRestore();
  });

  it('with no naifShellMain draws no skip link that goes nowhere, and says so (§6)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(NoMain);
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.naif-shell__skip')).toBeNull();
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
      /\[naif-shell\].*naifShellMain/,
    );
    warn.mockRestore();
  });

  it('speaks in landmarks: header, two named navs, main, a footer named Tasks', () => {
    const { bar, rail, nav, main, taskbar } = setup();
    expect(bar.tagName).toBe('HEADER');
    expect(rail.getAttribute('aria-label')).toBe('Views');
    expect(nav.getAttribute('aria-label')).toBe('Navigator');
    expect(main.tagName).toBe('MAIN');
    expect(taskbar.tagName).toBe('FOOTER');
    expect(taskbar.getAttribute('aria-label')).toBe('Tasks');
  });

  it('opens with "Skip to content", which jumps to the content', () => {
    const { shellEl, main } = setup();
    const focusables = shellEl.querySelectorAll('a[href], button, input, [tabindex="0"]');
    const skip = focusables[0] as HTMLAnchorElement;
    expect(skip.textContent?.trim(), 'the first focusable element').toBe('Skip to content');
    expect(skip.getAttribute('href')).toBe('#content');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    skip.dispatchEvent(click);
    expect(click.defaultPrevented, 'no navigation past a base href').toBe(true);
    expect(active()).toBe(main);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });

  it('F6 walks the regions — bar, rail, navigator, content, taskbar — and Shift+F6 back', () => {
    const { search, views, nav, main, taskbar, bar } = setup();
    search.focus();
    const f6 = key('F6');
    expect(f6.defaultPrevented).toBe(true);
    expect(active(), 'the rail: its current view').toBe(views[1]);
    key('F6');
    expect(nav.contains(active()), 'the navigator').toBe(true);
    expect(active().tagName, 'its filter').toBe('INPUT');
    key('F6');
    expect(active(), 'the content itself').toBe(main);
    key('F6');
    expect(taskbar.contains(active()), 'the taskbar').toBe(true);
    key('F6');
    expect(active(), 'round, back to where focus was in the bar').toBe(search);
    key('F6', { shiftKey: true });
    expect(taskbar.contains(active()), 'Shift+F6 goes back').toBe(true);
    expect(bar.contains(active())).toBe(false);
  });

  it('F6 works from <body> too: at page load, or after the focused element went away', () => {
    const { bar } = setup();
    (document.activeElement as HTMLElement | null)?.blur();
    expect(active()).toBe(document.body);
    const f6 = key('F6', {}, document.body);
    expect(f6.defaultPrevented).toBe(true);
    expect(bar.contains(active()), 'the first region').toBe(true);
  });

  it('the navigator going away under focus (the window narrowed) hands the focus to the content', () => {
    const { shell, nav, main, settle } = setup();
    shell.measureTier(1300);
    settle();
    nav.querySelector('input')!.focus();
    shell.measureTier(900);
    settle();
    expect(active(), 'not <body>').toBe(main);
  });

  it('F6 reaches the toasts in the shell while there are any, and passes them by when not', () => {
    const fixture = TestBed.createComponent(ToastHost);
    const settle = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    settle();
    const el = fixture.nativeElement as HTMLElement;
    const main = el.querySelector('main')!;
    const taskbar = el.querySelector('footer')!;
    const stack = el.querySelector('naif-toast-outlet')!;
    main.focus();
    key('F6');
    expect(taskbar.contains(active()), 'no toasts: content, then the taskbar').toBe(true);
    key('F6');
    expect(el.querySelector('header')!.contains(active()), 'and round to the bar').toBe(true);

    const toasts = TestBed.inject(NaifToastService);
    const ref = toasts.show('Remediation failed', {
      type: 'critical',
      object: 'BATCH-NGT-07',
      action: { label: 'Retry', run: () => undefined },
    });
    settle();
    taskbar.querySelector('button')!.focus();
    key('F6');
    expect(stack.contains(active()), 'a toast: after the taskbar comes the stack').toBe(true);
    expect(active().textContent?.trim(), 'on its first action').toBe('Retry');
    key('F6');
    expect(el.querySelector('header')!.contains(active()), 'round from the stack').toBe(true);
    key('F6', { shiftKey: true });
    expect(stack.contains(active()), 'Shift+F6 goes back to it').toBe(true);

    toasts.dismiss(ref);
    settle();
    main.focus();
    key('F6');
    key('F6');
    expect(
      el.querySelector('header')!.contains(active()),
      'the empty stack is no region again',
    ).toBe(true);
    toasts.clear();
  });

  it('F6 returns to where focus last was in a region, and skips a collapsed navigator', () => {
    const { el, shell, views, main, settle } = setup();
    el.querySelector<HTMLButtonElement>('#user')!.focus();
    key('F6');
    expect(active()).toBe(views[1]);
    key('F6', { shiftKey: true });
    expect(active().id, 'back to the user button, not the search').toBe('user');
    shell.navCollapsed.set(true);
    settle();
    views[1].focus();
    key('F6');
    expect(active(), 'the collapsed navigator is skipped').toBe(main);
  });

  it('Ctrl K and ⌘K focus the search from anywhere; searchShortcut turns it off', () => {
    const { search, fixture, settle } = setup();
    expect(search.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K');
    (document.activeElement as HTMLElement | null)?.blur();
    const ctrl = key('k', { ctrlKey: true }, document);
    expect(ctrl.defaultPrevented).toBe(true);
    expect(active()).toBe(search);
    search.blur();
    key('K', { metaKey: true }, document);
    expect(active(), '⌘K').toBe(search);
    search.blur();
    fixture.componentInstance.shortcut.set(false);
    settle();
    const off = key('k', { ctrlKey: true }, document);
    expect(off.defaultPrevented).toBe(false);
    expect(active()).not.toBe(search);
  });

  it('marks the current view, names each button and keeps settings at the end', () => {
    const { views, host, settle } = setup();
    const [hosts, storage, settings] = views;
    expect(storage.getAttribute('aria-current')).toBe('true');
    expect(hosts.getAttribute('aria-current')).toBeNull();
    expect(hosts.getAttribute('aria-label')).toBe('Hosts & clusters');
    expect(hosts.getAttribute('type')).toBe('button');
    expect(hosts.hasAttribute('title'), 'no native title (K-13)').toBe(false);
    expect(settings.classList).toContain('naif-shell-view--end');
    expect(settings.hasAttribute('aria-current')).toBe(false);
    hosts.click();
    settle();
    expect(host.view).toBe('hosts');
    expect(hosts.getAttribute('aria-current')).toBe('true');
  });

  it('brings a collapsed navigator back when a view is pressed (spec §18)', () => {
    const { shell, shellEl, views, settle } = setup();
    shell.navCollapsed.set(true);
    settle();
    expect(shellEl.classList).toContain('naif-shell--collapsed');
    views[1].click();
    settle();
    expect(shell.navCollapsed()).toBe(false);
    expect(shellEl.classList).not.toContain('naif-shell--collapsed');
  });

  it('the navigator: band, filter, footer, reveal and collapse', () => {
    const { nav, host, shell, views, settle } = setup();
    expect(nav.querySelector('.naif-shell-nav__heading')?.textContent?.trim()).toBe('Storage');
    const filter = nav.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(filter.placeholder).toBe('Filter by name');
    filter.value = 'L00';
    filter.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host.filter).toBe('L00');
    const down = key('ArrowDown', {}, filter);
    expect(down.defaultPrevented).toBe(true);
    expect(active().id, '↓ goes from the filter into the tree').toBe('object');
    expect(nav.querySelector('.naif-shell-nav__summary')?.textContent?.trim()).toBe(
      '6 volume groups · 24 CSVs',
    );
    expect(nav.querySelector('.naif-shell-nav__total')?.textContent?.trim()).toBe('312 TB');
    nav.querySelector<HTMLButtonElement>('[aria-label="Reveal selected"]')!.click();
    expect(host.revealed).toBe(1);
    const collapse = nav.querySelector<HTMLButtonElement>('[aria-label="Collapse navigator"]')!;
    collapse.focus();
    collapse.click();
    settle();
    expect(shell.navCollapsed()).toBe(true);
    expect(active(), 'focus goes to the view that brings it back').toBe(views[1]);
  });

  it('its edge is a window splitter: ← → step 10 px, Home End to the measures, Enter collapses', () => {
    const { handle, nav, shell, shellEl, settle } = setup();
    const h = handle();
    expect(h.getAttribute('role')).toBe('separator');
    expect(h.getAttribute('aria-orientation')).toBe('vertical');
    expect(h.getAttribute('tabindex')).toBe('0');
    expect(h.getAttribute('aria-controls')).toBe(nav.id);
    expect(h.getAttribute('aria-valuenow'), 'the default width').toBe('280');
    expect(h.getAttribute('aria-valuemin')).toBe('220');
    expect(h.getAttribute('aria-valuemax')).toBe('420');
    key('ArrowRight', {}, h);
    settle();
    expect(shell.navWidth()).toBe(290);
    expect(h.getAttribute('aria-valuenow')).toBe('290');
    expect(shellEl.style.getPropertyValue('--nf-nav-width'), 'the grid reads it').toBe('290px');
    key('ArrowLeft', {}, h);
    key('ArrowLeft', {}, h);
    settle();
    expect(shell.navWidth()).toBe(270);
    key('Home', {}, h);
    expect(shell.navWidth()).toBe(220);
    key('ArrowLeft', {}, h);
    expect(shell.navWidth(), 'held at the minimum').toBe(220);
    key('End', {}, h);
    key('ArrowRight', {}, h);
    expect(shell.navWidth(), 'held at the maximum').toBe(420);
    h.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    settle();
    expect(shell.navWidth(), 'a double click goes back to the default').toBeNull();
    expect(h.getAttribute('aria-valuenow')).toBe('280');
    expect(shellEl.style.getPropertyValue('--nf-nav-width')).toBe('');
    key('Enter', {}, h);
    expect(shell.navCollapsed()).toBe(true);
  });

  it('follows the pointer dragging its edge, between 220 and 420', () => {
    const { handle, shell, settle } = setup();
    const h = handle();
    const at = (type: string, clientX: number) =>
      h.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 }),
      );
    at('pointerdown', 300);
    settle();
    expect(h.classList).toContain('naif-shell-nav__handle--drag');
    at('pointermove', 360);
    expect(shell.navWidth()).toBe(340);
    at('pointermove', 1000);
    expect(shell.navWidth()).toBe(420);
    at('pointermove', 0);
    expect(shell.navWidth()).toBe(220);
    at('pointerup', 0);
    settle();
    at('pointermove', 360);
    expect(shell.navWidth(), 'the drag has ended').toBe(220);
    expect(h.classList).not.toContain('naif-shell-nav__handle--drag');
  });

  it('remembers the width and the collapse under its key, and nothing without one', () => {
    localStorage.setItem('ops.shell', JSON.stringify({ width: 999, collapsed: true }));
    const { shell, settle } = setup((h) => h.key.set('ops.shell'));
    expect(shell.navWidth(), 'read back, held at the maximum').toBe(420);
    expect(shell.navCollapsed()).toBe(true);
    shell.resizeNav(300);
    shell.navCollapsed.set(false);
    settle();
    expect(JSON.parse(localStorage.getItem('ops.shell')!)).toEqual({
      width: 300,
      collapsed: false,
    });
    localStorage.clear();
    const other = setup();
    other.shell.resizeNav(250);
    other.settle();
    expect(localStorage.length, "storageKey '' keeps nothing").toBe(0);
  });

  it('a key that comes late — the user, after sign-in — reads its own width first (R-33)', () => {
    localStorage.setItem('shell-u42', JSON.stringify({ width: 400, collapsed: false }));
    const { host, shell, settle } = setup((h) => h.key.set('naif-shell'));
    shell.resizeNav(260);
    settle();
    host.key.set('shell-u42');
    settle();
    expect(shell.storageKey(), 'the key arrived').toBe('shell-u42');
    expect(shell.navWidth(), "the user's own width").toBe(400);
    expect(JSON.parse(localStorage.getItem('shell-u42')!), 'not written over').toEqual({
      width: 400,
      collapsed: false,
    });
    shell.resizeNav(380);
    settle();
    expect(JSON.parse(localStorage.getItem('shell-u42')!).width).toBe(380);
    expect(
      JSON.parse(localStorage.getItem('naif-shell')!).width,
      'the first key keeps its own',
    ).toBe(260);
  });

  it('names its tiers by its own width', () => {
    expect(naifShellTier(2560)).toBe('wide');
    expect(naifShellTier(1280)).toBe('wide');
    expect(naifShellTier(1279)).toBe('mid');
    expect(naifShellTier(1080)).toBe('mid');
    expect(naifShellTier(1079)).toBe('drawer');
    expect(naifShellTier(720)).toBe('drawer');
    expect(naifShellTier(719)).toBe('narrow');
  });

  it('starts the navigator at 240 between 1080 and 1280 px', () => {
    const { shell, handle, settle } = setup();
    shell.measureTier(1100);
    settle();
    expect(shell.tier()).toBe('mid');
    expect(handle().getAttribute('aria-valuenow')).toBe('240');
    shell.resizeNav(300);
    settle();
    expect(handle().getAttribute('aria-valuenow'), "the user's width wins").toBe('300');
  });

  it('under 1080 px the navigator is a drawer: over a scrim, inert content, Esc and the scrim close it', () => {
    const { shell, shellEl, views, nav, main, settle } = setup();
    shell.measureTier(900);
    settle();
    expect(shell.drawerTier()).toBe(true);
    expect(shell.navShown(), 'closed at first').toBe(false);
    expect(nav.querySelector('[aria-label="Close navigator"]')).toBeTruthy();

    views[0].focus();
    views[0].click();
    settle();
    expect(shell.drawerOpen()).toBe(true);
    expect(shellEl.classList).toContain('naif-shell--drawer');
    expect(shellEl.querySelector('.naif-shell__scrim')).toBeTruthy();
    expect(main.hasAttribute('inert'), 'the content under the scrim').toBe(true);
    expect(nav.contains(active()), 'focus goes into the drawer').toBe(true);

    key('Escape');
    settle();
    expect(shell.drawerOpen()).toBe(false);
    expect(main.hasAttribute('inert')).toBe(false);
    expect(active(), 'back to what opened it').toBe(views[0]);

    views[0].click();
    settle();
    shellEl.querySelector<HTMLElement>('.naif-shell__scrim')!.click();
    settle();
    expect(shell.drawerOpen(), 'the scrim closes it').toBe(false);
  });

  it('closes the drawer when an object is chosen, and focus goes to the content', () => {
    const { shell, views, nav, main, settle } = setup();
    shell.measureTier(900);
    views[1].click();
    settle();
    nav.querySelector<HTMLAnchorElement>('#object')!.click();
    settle();
    expect(shell.drawerOpen()).toBe(false);
    expect(active()).toBe(main);
    shell.openDrawer();
    settle();
    shell.objectChosen();
    settle();
    expect(shell.drawerOpen()).toBe(false);
  });

  it('under 720 px the bar’s menu button opens the drawer with the views in it', () => {
    const { shell, bar, rail, nav, views, settle } = setup();
    shell.measureTier(600);
    settle();
    const menu = bar.querySelector<HTMLButtonElement>('.naif-shell-bar__menu')!;
    expect(menu.getAttribute('aria-label')).toBe('Views and navigator');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(menu.getAttribute('aria-controls')).toBe(`${rail.id} ${nav.id}`);
    menu.focus();
    menu.click();
    settle();
    expect(shell.drawerOpen()).toBe(true);
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(active(), 'the current view').toBe(views[1]);
    key('Escape');
    settle();
    expect(active(), 'Esc gives focus back to the menu button').toBe(menu);
  });

  it('a wider shell closes the drawer', () => {
    const { shell, settle } = setup();
    shell.measureTier(900);
    shell.openDrawer();
    settle();
    shell.measureTier(1300);
    settle();
    expect(shell.drawerOpen()).toBe(false);
    expect(shell.navShown()).toBe(true);
  });
});

/** A shell as UIStruct's apps write it, under the router. */
@Component({
  imports: [NaifShell, NaifShellBar, NaifShellMain],
  template: `<naif-shell storageKey=""
    ><header naif-shell-bar product="Console"></header>
    <main naifShellMain>Page</main></naif-shell
  >`,
})
class Routed {
  readonly shell = viewChild.required(NaifShell);
}

describe('NaifShell, its drawer as UIStruct’s (K-69)', () => {
  it('takes the window’s tier until it has a width of its own', () => {
    const view = document.defaultView as unknown as { matchMedia?: (query: string) => unknown };
    const had = view.matchMedia;
    const below = (query: string) => 600 <= Number(/(\d+)px/.exec(query)![1]);
    view.matchMedia = (query: string) => ({ matches: below(query), media: query });
    try {
      const fixture = TestBed.createComponent(Routed);
      fixture.detectChanges();
      TestBed.tick();
      expect(fixture.componentInstance.shell().tier(), 'a 600 px window').toBe('narrow');
    } finally {
      view.matchMedia = had;
    }
  });

  it('closes an open drawer on a navigation at any width', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    const fixture = TestBed.createComponent(Routed);
    fixture.detectChanges();
    TestBed.tick();
    const shell = fixture.componentInstance.shell();
    expect(shell.drawerTier()).toBe(false);
    shell.openDrawer();
    expect(shell.drawerOpen()).toBe(true);
    await TestBed.inject(Router).navigateByUrl('/hosts');
    expect(shell.drawerOpen()).toBe(false);
  });
});
