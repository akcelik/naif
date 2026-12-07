import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  NaifFooter,
  NaifHeader,
  NaifHeaderAction,
  NaifRail,
  NaifRailItem,
  NaifVerticalNav,
} from './frame';
import { NaifButton } from '@akcelik/naif/button';
import { NaifStateRibbon } from '@akcelik/naif/state-ribbon';
import { NaifShell, NaifShellService, naifShellTier } from './shell';

/** UIStruct's frame, written as UIStruct writes it. */
@Component({
  imports: [NaifShell, NaifHeader, NaifHeaderAction, NaifVerticalNav, NaifRail, NaifFooter],
  template: `
    <naif-shell skipLinkTarget="content" closeNavLabel="Close the menu" storageKey="">
      <naif-header drawerToggleAriaLabel="Toggle navigation" accent="var(--brand)">
        <span class="brand">Console</span>
        <ng-container *naifHeaderAction="{ label: 'Create', icon: 'plus', run: create }">
          <button id="create" type="button">Create</button>
        </ng-container>
      </naif-header>
      <naif-vertical-nav closeButton>
        <naif-rail
          ariaLabel="Primary"
          [items]="items"
          [(activeId)]="active"
          [(collapsed)]="collapsed"
          (select)="chosen.push($event.id)"
        />
      </naif-vertical-nav>
      <main id="content">Page</main>
      <naif-footer>v1.0</naif-footer>
    </naif-shell>
  `,
})
class Frame {
  readonly shell = viewChild.required(NaifShell);
  items: NaifRailItem[] = [
    { id: 'hosts', label: 'Hosts', icon: 'host', badge: 3, badgeStatus: 'critical' },
    { id: 'vms', label: 'Virtual machines', icon: 'vm', dot: true },
    { id: 'off', label: 'Reports', icon: 'chart', disabled: true },
    { id: 'admin', label: 'Administration', icon: 'settings', placement: 'bottom' },
  ];
  active = signal<string | null>('hosts');
  collapsed = signal(false);
  chosen: string[] = [];
  created = 0;
  create = () => this.created++;
}

function setup() {
  const fixture = TestBed.createComponent(Frame);
  fixture.detectChanges();
  TestBed.tick();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
  return { fixture, el, render, q, host: fixture.componentInstance };
}

describe('UIStruct’s frame in the Naif shell', () => {
  it('takes the regions: banner, navigation, a plain main, contentinfo', () => {
    const { q, host } = setup();
    expect(q('naif-header').getAttribute('role')).toBe('banner');
    expect(q('naif-footer').getAttribute('role')).toBe('contentinfo');
    const main = q('main');
    expect(main.classList, 'the content’s look and scroll').toContain('naif-shell__content');
    expect(main.getAttribute('tabindex')).toBe('-1');
    expect(host.shell().region('main')).toBe(main);
    expect(host.shell().region('bar')).toBe(q('naif-header'));
    expect(host.shell().region('nav')).toBe(q('naif-vertical-nav'));
    expect(host.shell().region('tasks')).toBe(q('naif-footer'));
    expect(host.shell().region('rail'), 'a rail in the vertical nav is part of it').toBeUndefined();
    const skip = q<HTMLAnchorElement>('.naif-shell__skip');
    expect(skip.getAttribute('href')).toBe('#content');
    skip.click();
    expect(document.activeElement).toBe(main);
  });

  it('the header’s toggle opens the drawer the service shares; closeNav closes it', () => {
    const { q, render, host, fixture } = setup();
    const shell = host.shell();
    shell.measureTier(760);
    render();
    const toggle = q<HTMLButtonElement>('.naif-header__toggle');
    expect(toggle.getAttribute('aria-label')).toBe('Toggle navigation');
    expect(toggle.classList, 'UIStruct’s class, a hook (K-69)').toContain(
      'naif-header__drawer-toggle',
    );
    toggle.click();
    render();
    expect(shell.drawerOpen()).toBe(true);
    expect(q('.naif-shell__scrim').classList).toContain('naif-vnav__backdrop');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const nav = q('naif-vertical-nav');
    expect(toggle.getAttribute('aria-controls')).toBe(nav.id);
    expect(nav.getAttribute('role'), 'a drawer is a dialog').toBe('dialog');
    expect(q('main').hasAttribute('inert'), 'the page under it').toBe(true);
    const service = fixture.debugElement
      .query((d) => d.name === 'naif-vertical-nav')
      .injector.get(NaifShellService);
    expect(service.mobileNavOpen()).toBe(true);
    expect(nav.id).toBe(service.navId);
    const close = q<HTMLButtonElement>('.naif-vertical-nav__close');
    expect(close.getAttribute('aria-label'), 'the shell’s name for it').toBe('Close the menu');
    expect(close.classList).toContain('naif-vnav__close');
    close.click();
    render();
    expect(shell.drawerOpen()).toBe(false);
    expect(service.mobileNavOpen()).toBe(false);
    service.mobileNavOpen.set(true);
    render();
    expect(shell.drawerOpen(), 'one state').toBe(true);
    service.closeNav();
    render();
    expect(shell.drawerOpen()).toBe(false);
  });

  it('draws header actions at the end', () => {
    const { q } = setup();
    const header = q('naif-header');
    expect(header.classList, 'UIStruct’s class, a hook; nothing drawn (K-69)').toContain(
      'naif-header--accent',
    );
    expect(header.style.getPropertyValue('--naif-header-accent')).toBe('var(--brand)');
    expect(q('.naif-header__actions #create')).not.toBeNull();
    expect(q('.naif-header__more')).toBeNull();
  });

  it('the rail: current line, badge and dot, the foot, disabled, select', () => {
    const { el, q, render, host } = setup();
    const items = () => [...el.querySelectorAll<HTMLElement>('.naif-rail__item')];
    expect(q('.naif-rail__nav').getAttribute('aria-label')).toBe('Primary');
    expect(items()[0].hasAttribute('aria-label'), 'its label names it').toBe(false);
    expect(items()[0].getAttribute('aria-current')).toBe('page');
    expect(items()[0].querySelector('naif-badge')?.textContent).toContain('3');
    expect(items()[1].querySelector('naif-status-dot')).not.toBeNull();
    expect(q('.naif-rail__group--bottom').textContent).toContain('Administration');
    const off = items()[2];
    expect(off.getAttribute('aria-disabled')).toBe('true');
    off.click();
    render();
    expect(host.chosen, 'a disabled line does nothing').toEqual([]);
    items()[1].click();
    render();
    expect(host.chosen).toEqual(['vms']);
    expect(host.active()).toBe('vms');
    expect(items()[1].getAttribute('aria-current')).toBe('page');
  });

  it('folds to its icons, the badge a dot', () => {
    const { el, q, render, host } = setup();
    const toggle = q<HTMLButtonElement>('.naif-rail__toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    render();
    expect(host.collapsed()).toBe(true);
    expect(q('naif-rail').classList).toContain('naif-rail--collapsed');
    expect(toggle.getAttribute('aria-label')).toBe('Expand navigation');
    const first = el.querySelector('.naif-rail__item')!;
    expect(first.getAttribute('aria-label'), 'its label not drawn, it names the line').toBe(
      'Hosts',
    );
    expect(first.querySelector('naif-badge')).toBeNull();
    expect(first.querySelector('naif-status-dot')).not.toBeNull();
  });
});

/** The frame's parts written in any order, a ribbon among them, as an app may. */
@Component({
  imports: [NaifShell, NaifHeader, NaifVerticalNav, NaifFooter, NaifStateRibbon],
  template: `<naif-shell storageKey="">
    <naif-footer>v1.0</naif-footer>
    <main id="page">Page</main>
    <naif-vertical-nav>Views</naif-vertical-nav>
    @if (ribbon()) {
      <naif-state-ribbon status="warning" state="Read-only" />
    }
    <naif-header>Console</naif-header>
  </naif-shell>`,
})
class Shuffled {
  readonly shell = viewChild.required(NaifShell);
  readonly ribbon = signal(true);
}

describe('the shell’s slots (UIStruct’s)', () => {
  it('lays the bar, the ribbon, the body and the foot out in that order', () => {
    const fixture = TestBed.createComponent(Shuffled);
    fixture.detectChanges();
    TestBed.tick();
    const host = (fixture.nativeElement as HTMLElement).querySelector('naif-shell')!;
    expect(host.firstElementChild?.classList, 'the skip link first').toContain('naif-shell__skip');
    const grid = host.querySelector('.naif-shell__grid')!;
    const name = (c: Element) =>
      c.classList.contains('naif-shell__body') ? 'body' : c.tagName.toLowerCase();
    const order = () => [...grid.children].map(name);
    expect(order()).toEqual(['naif-header', 'naif-state-ribbon', 'body', 'naif-footer']);
    const body = grid.querySelector('.naif-shell__body')!;
    expect([...body.children].map(name), 'the body: what the app wrote, in its order').toEqual([
      'main',
      'naif-vertical-nav',
    ]);
    fixture.componentInstance.ribbon.set(false);
    fixture.detectChanges();
    expect(order(), 'a ribbon under @if keeps its slot').toEqual([
      'naif-header',
      'body',
      'naif-footer',
    ]);
    const shell = fixture.componentInstance.shell();
    shell.measureTier(760);
    shell.openDrawer();
    fixture.detectChanges();
    expect(order(), 'the scrim is the shell’s, before the body, outside the drawer').toEqual([
      'naif-header',
      'div',
      'body',
      'naif-footer',
    ]);
    expect(grid.querySelector('.naif-vertical-nav .naif-shell__scrim')).toBeNull();
  });

  it('measures the regions before the content into the service’s leadColumns', () => {
    const rect = Element.prototype.getBoundingClientRect;
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.localName === 'naif-vertical-nav'
        ? ({ width: 240.4 } as DOMRect)
        : rect.call(this);
    });
    const fixture = TestBed.createComponent(Frame);
    fixture.detectChanges();
    const nav = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      'naif-vertical-nav',
    )!;
    const service = fixture.debugElement
      .query((d) => d.name === 'naif-vertical-nav')
      .injector.get(NaifShellService);
    TestBed.tick();
    expect(service.leadColumns()).toEqual([240]);
    nav.style.position = 'absolute';
    fixture.componentInstance.shell().navCollapsed.set(true);
    fixture.detectChanges();
    TestBed.tick();
    expect(service.leadColumns(), 'a drawer, out of the flow, is not one').toEqual([]);
    spy.mockRestore();
  });
});

@Component({
  imports: [NaifShell, NaifRail],
  template: `<naif-shell storageKey="">
    <naif-rail [items]="items" />
    <main>Page</main>
  </naif-shell>`,
})
class BareRail {
  readonly shell = viewChild.required(NaifShell);
  items: NaifRailItem[] = [{ id: 'a', label: 'A', icon: 'host' }];
}

@Component({
  imports: [NaifRail],
  template: `<naif-rail [items]="items" />`,
})
class LinkRail {
  items: NaifRailItem[] = [
    { id: 'hosts', label: 'Hosts', icon: 'host', routerLink: '/hosts' },
    { id: 'docs', label: 'Docs', icon: 'book', href: 'https://example.org/docs' },
    { id: 'off', label: 'Reports', icon: 'chart', routerLink: '/reports', disabled: true },
  ];
}

/** UIStruct's body as an app writes it: its sidebar and its column, each in a wrapper. */
@Component({
  imports: [NaifShell, NaifHeader, NaifVerticalNav, NaifFooter],
  template: `<naif-shell skipLinkTarget="page" storageKey="">
    <naif-header>Console</naif-header>
    <div class="sidebar" role="region" aria-label="Sidebar" style="display: flex; flex: none">
      <naif-vertical-nav>Views</naif-vertical-nav>
    </div>
    <div class="column" style="flex: 1; min-width: 0">
      <main id="page">Page</main>
    </div>
    <naif-footer>v1.0</naif-footer>
  </naif-shell>`,
})
class WrappedBody {
  readonly shell = viewChild.required(NaifShell);
}

describe('UIStruct’s body in the Naif shell (K-70)', () => {
  const body = (fixture: { nativeElement: HTMLElement }) =>
    fixture.nativeElement.querySelector<HTMLElement>('.naif-shell__body')!;

  it('is one row of what the app wrote, under UIStruct’s class', () => {
    const fixture = TestBed.createComponent(WrappedBody);
    fixture.detectChanges();
    TestBed.tick();
    const row = body(fixture);
    expect(row.classList, 'UIStruct’s class for its body row, a hook').toContain(
      'naif-shell__main',
    );
    expect([...row.children].map((c) => c.className)).toEqual(['sidebar', 'column']);
    expect(getComputedStyle(row).display, 'a row, as UIStruct drew it').toBe('flex');
  });

  it('is no box of its own where the regions are written in it', () => {
    const { fixture } = setup();
    expect(getComputedStyle(body(fixture)).display, 'the regions are the grid’s').toBe('contents');
  });

  it('leaves a main inside the app’s column to the app; the navigator is still the drawer', () => {
    const fixture = TestBed.createComponent(WrappedBody);
    fixture.detectChanges();
    TestBed.tick();
    const shell = fixture.componentInstance.shell();
    const el = fixture.nativeElement as HTMLElement;
    const main = el.querySelector('main')!;
    expect(main.classList).not.toContain('naif-shell__content');
    expect(shell.region('main')).toBeUndefined();
    expect(el.querySelector('.naif-shell__skip')?.getAttribute('href')).toBe('#page');
    expect(shell.region('nav')).toBe(el.querySelector('naif-vertical-nav'));
    shell.measureTier(760);
    shell.openDrawer();
    fixture.detectChanges();
    expect(el.querySelector('naif-shell')!.classList).toContain('naif-shell--drawer');
  });
});

@Component({ template: '' })
class Blank {}

/** UIStruct's body with the rail's links in the vertical nav, and the page's main in its column. */
@Component({
  imports: [NaifShell, NaifHeader, NaifVerticalNav, NaifRail],
  template: `<naif-shell skipLinkTarget="page" storageKey="">
    <naif-header>Console</naif-header>
    <div class="sidebar">
      <naif-vertical-nav><naif-rail [items]="items" /></naif-vertical-nav>
    </div>
    <div class="column">
      @if (withMain()) {
        <main>Page</main>
      } @else {
        <div id="page">Page</div>
      }
    </div>
  </naif-shell>`,
})
class RoutedBody {
  readonly shell = viewChild.required(NaifShell);
  readonly withMain = signal(true);
  items: NaifRailItem[] = [
    { id: 'hosts', label: 'Hosts', icon: 'host', routerLink: '/hosts' },
    { id: 'vms', label: 'Virtual machines', icon: 'vm', routerLink: '/vms' },
  ];
}

describe('UIStruct’s breakpoint and the focus after the drawer (K-73)', () => {
  /** The rules of a component's sheet inside one container query. */
  const query = (marker: string, condition: string): string => {
    const sheet = [...document.querySelectorAll('style')]
      .map((st) => st.textContent ?? '')
      .find((css) => css.includes(marker))!;
    const blocks = sheet.split('@container naif-shell ').slice(1);
    return blocks
      .filter((b) => b.startsWith(`(${condition})`))
      .map((b) => b.slice(0, b.search(/\n\s*@|$/)))
      .join('\n');
  };

  it('is a column down to 769 px and a drawer from 768, as UIStruct’s vertical nav was', () => {
    const { fixture, host, render, q } = setup();
    const shell = host.shell();
    expect(fixture.nativeElement.querySelector('naif-shell').classList).toContain(
      'naif-shell--vertical-nav',
    );
    shell.measureTier(1024);
    render();
    expect(shell.tier(), 'beside the content, where UIStruct drew it').toBe('mid');
    expect(shell.drawerTier()).toBe(false);
    shell.measureTier(769);
    expect(shell.tier()).toBe('mid');
    shell.measureTier(768);
    expect(shell.tier(), 'UIStruct’s (max-width: 768px)').toBe('drawer');
    shell.measureTier(700);
    expect(shell.tier()).toBe('narrow');
    expect(naifShellTier(1024), 'Naif’s own navigator keeps spec §18').toBe('drawer');
    expect(q('naif-vertical-nav')).toBeTruthy();

    const naif = query('.naif-shell__scrim', 'width < 1080px');
    expect(naif).toContain('.naif-shell-nav');
    expect(naif, 'not the vertical nav under 1080').not.toContain('.naif-vertical-nav');
    expect(naif).toContain('.naif-shell:not(.naif-shell--vertical-nav) > .naif-shell__grid');
    expect(query('.naif-shell__scrim', 'width <= 768px')).toContain('.naif-vertical-nav');
    expect(query('.naif-header__toggle', 'width <= 768px')).toContain('.naif-header__toggle');
    expect(query('.naif-header__toggle', 'width < 1080px')).toContain(
      ':not(.naif-shell--vertical-nav)',
    );
    expect(query('.naif-vertical-nav__close', 'width <= 768px')).toContain(
      '.naif-vertical-nav__close',
    );
  });

  async function routed(withMain = true) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'hosts', component: Blank },
          { path: 'vms', component: Blank },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(RoutedBody);
    fixture.componentInstance.withMain.set(withMain);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const shell = fixture.componentInstance.shell();
    shell.measureTier(760);
    const toggle = el.querySelector<HTMLButtonElement>('.naif-header__toggle')!;
    toggle.focus();
    toggle.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(shell.drawerOpen()).toBe(true);
    const link = el.querySelector<HTMLAnchorElement>('naif-vertical-nav a[href="/vms"]')!;
    link.focus();
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      TestBed.tick();
    };
    return { fixture, el, shell, toggle, link, settle };
  }

  it('choosing a destination in the drawer puts the focus on the page’s main, not on <body>', async () => {
    const { el, shell, link, settle } = await routed();
    link.click();
    await settle();
    expect(shell.drawerOpen()).toBe(false);
    const main = el.querySelector('main')!;
    expect(document.activeElement, 'where the chosen page now is').toBe(main);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });

  it('with no main in the page, the focus goes back to the ☰', async () => {
    const { shell, toggle, link, settle } = await routed(false);
    link.click();
    await settle();
    expect(shell.drawerOpen()).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it('closed by UIStruct’s flag alone, the drawer leaves the focus on the page’s main', async () => {
    const { fixture, el, settle } = await routed();
    const service = fixture.debugElement
      .query((d) => d.name === 'naif-vertical-nav')
      .injector.get(NaifShellService);
    service.mobileNavOpen.set(false);
    await settle();
    expect(document.activeElement).toBe(el.querySelector('main'));
  });
});

describe('a naif-rail’s links', () => {
  it('a router line and a plain link are links; a disabled one is not', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LinkRail);
    fixture.detectChanges();
    const lines = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.naif-rail__item')];
    expect(lines[0].tagName).toBe('A');
    expect(lines[0].getAttribute('href')).toBe('/hosts');
    expect(lines[1].getAttribute('href')).toBe('https://example.org/docs');
    expect(lines[2].tagName, 'a disabled line keeps its place, not its link').toBe('BUTTON');
    expect(lines[2].getAttribute('aria-disabled')).toBe('true');
  });
});

describe('a naif-rail written straight into the shell', () => {
  it('takes the rail’s column', () => {
    const fixture = TestBed.createComponent(BareRail);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.shell().region('rail')).toBe(el.querySelector('naif-rail'));
    expect(el.querySelector('.naif-shell__skip')?.getAttribute('href')).toMatch(
      /^#naif-shell-main-/,
    );
  });

  it('names its lines under 720, where the shell draws its icons alone', () => {
    const fixture = TestBed.createComponent(BareRail);
    fixture.detectChanges();
    TestBed.tick();
    const line = (fixture.nativeElement as HTMLElement).querySelector('.naif-rail__item')!;
    expect(line.hasAttribute('aria-label')).toBe(false);
    fixture.componentInstance.shell().measureTier(600);
    fixture.detectChanges();
    TestBed.tick();
    expect(line.getAttribute('aria-label')).toBe('A');
  });
});

/** A tool in the bar, and a layer the bar opened: a menu, a dialog. */
@Component({
  imports: [NaifShell, NaifHeader, NaifHeaderAction, NaifButton],
  template: `
    <naif-shell storageKey="">
      <naif-header>
        <ng-container *naifHeaderAction="{ label: 'Tools' }">
          <button naif-button variant="flat" id="tool" type="button">Tools</button>
          <div class="naif-layer">
            <button naif-button variant="flat" id="in-layer" type="button">Rename</button>
          </div>
        </ng-container>
      </naif-header>
      <main>Page</main>
    </naif-shell>
  `,
})
class BarLayer {}

describe('the bar’s tools and its layers (K-71)', () => {
  it('a flat button in a layer the bar opened keeps its own ink', () => {
    const fixture = TestBed.createComponent(BarLayer);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const tool = el.querySelector<HTMLElement>('#tool')!;
    const inLayer = el.querySelector<HTMLElement>('#in-layer')!;
    expect(
      inLayer.closest('.naif-header__actions'),
      'the layer’s element is in the bar',
    ).not.toBeNull();
    expect(getComputedStyle(tool).color, 'the bar’s tool: the quiet ink').toContain(
      '--nf-text-secondary',
    );
    expect(getComputedStyle(inLayer).color, 'the layer’s button: a button’s own').not.toContain(
      '--nf-text-secondary',
    );
  });
});
