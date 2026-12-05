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
import { NaifShell, NaifShellService } from './shell';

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
    expect(main.classList, 'the content’s look and scroll').toContain('naif-shell__main');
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
    shell.measureTier(900);
    render();
    const toggle = q<HTMLButtonElement>('.naif-header__toggle');
    expect(toggle.getAttribute('aria-label')).toBe('Toggle navigation');
    toggle.click();
    render();
    expect(shell.drawerOpen()).toBe(true);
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
    expect(q('.naif-header__actions #create')).not.toBeNull();
    expect(q('.naif-header__more')).toBeNull();
  });

  it('the rail: current line, badge and dot, the foot, disabled, select', () => {
    const { el, q, render, host } = setup();
    const items = () => [...el.querySelectorAll<HTMLElement>('.naif-rail__item')];
    expect(q('.naif-rail__nav').getAttribute('aria-label')).toBe('Primary');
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
    expect(first.querySelector('naif-badge')).toBeNull();
    expect(first.querySelector('naif-status-dot')).not.toBeNull();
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
});
