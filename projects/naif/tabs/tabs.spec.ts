import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifTab, NaifTabItem, NaifTabPanel, NaifTabs } from './tabs';

const SECTIONS: NaifTabItem[] = [
  { id: 'overview', label: 'Overview', link: '/vg/01' },
  { id: 'config', label: 'Configuration', href: '/vg/01/config' },
  { id: 'csvs', label: 'CSVs', count: 4 },
  {
    id: 'recs',
    label: 'Recommendations',
    count: 1,
    countStatus: 'warning',
    countLabel: '1 open',
  },
  {
    id: 'perm',
    label: 'Permissions',
    disabled: true,
    disabledReason: 'Requires Storage Admin role',
  },
  { id: 'activity', label: 'Activity History', count: 1284, countStatus: 'critical' },
];

@Component({
  imports: [NaifTabs, NaifTabPanel],
  template: `
    <naif-tabs
      #bar
      aria-label="Volume group sections"
      [items]="tabs()"
      [mode]="mode()"
      [(activeId)]="active"
    />
    @if (mode() === 'tablist' && active() === 'overview') {
      <section naifTabPanel="overview" [naifTabPanelOf]="bar">Overview</section>
    }
  `,
})
class Host {
  tabs = signal<NaifTabItem[]>(SECTIONS);
  mode = signal<'links' | 'tablist'>('links');
  active = signal<string | null>('overview');
}

function setup(mode: 'links' | 'tablist' = 'links') {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.mode.set(mode);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const el = root.querySelector('naif-tabs') as HTMLElement;
  const tabs = () => Array.from(el.querySelectorAll('.naif-tab')) as HTMLElement[];
  return { fixture, host: fixture.componentInstance, el, root, tabs };
}

@Component({
  imports: [NaifTabs],
  template: `<naif-tabs aria-label="Host" [items]="tabs" [(activeId)]="active" />`,
})
class Guarded {
  tabs: NaifTabItem[] = [
    { id: 'summary', label: 'Summary', link: '/summary' },
    { id: 'settings', label: 'Settings', link: '/settings' },
  ];
  active = signal<string | null>('summary');
}

describe('NaifTabs — a navigation the router refuses', () => {
  it('gives the mark back to the tab the page is still on (UIStruct BUG-58-06)', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'summary', children: [] },
          { path: 'settings', canActivate: [() => false], children: [] },
        ]),
      ],
    });
    await TestBed.inject(Router).navigateByUrl('/summary');
    const fixture = TestBed.createComponent(Guarded);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const settings = el.querySelector<HTMLElement>('[data-naif-tab="settings"]')!;
    settings.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/summary');
    expect(fixture.componentInstance.active()).toBe('summary');
    expect(el.querySelector('[aria-current="page"]')?.textContent).toContain('Summary');
  });
});

function key(target: HTMLElement, k: string) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
}

describe('NaifTabs — links', () => {
  it('is a nav of links, named, with the open one aria-current="page"', () => {
    const { el, tabs } = setup();
    const nav = el.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Volume group sections');
    expect(tabs().length).toBe(6);
    const current = el.querySelectorAll('[aria-current="page"]');
    expect(current.length, 'one current').toBe(1);
    expect(current[0].textContent).toContain('Overview');
    expect(current[0].classList).toContain('naif-tab--active');
    expect(el.querySelector('[role="tablist"]'), 'no tablist in a nav').toBeNull();
  });

  it('a router link, a plain href, and an in-place button', () => {
    const { tabs } = setup();
    const [overview, config, csvs] = tabs();
    expect(overview.tagName).toBe('A');
    expect(overview.getAttribute('href'), 'routerLink writes the href').toBe('/vg/01');
    expect(config.tagName).toBe('A');
    expect(config.getAttribute('href')).toBe('/vg/01/config');
    expect(csvs.tagName, 'no place: a button that switches in place').toBe('BUTTON');
    expect(csvs.getAttribute('type')).toBe('button');
  });

  it('a link keeps its query and fragment; a UrlTree and queryParams work too (R-34)', () => {
    const { fixture, host, tabs } = setup();
    const router = TestBed.inject(Router);
    host.tabs.set([
      { id: 'configure', label: 'Configure', link: '/objects/host-3?tab=configure#disks' },
      { id: 'monitor', label: 'Monitor', link: router.parseUrl('/objects/host-3?tab=monitor') },
      {
        id: 'perms',
        label: 'Permissions',
        link: ['/objects', 'host-3'],
        queryParams: { tab: 'perms' },
      },
      { id: 'here', label: 'Here', link: 'events?since=1h' },
    ]);
    fixture.detectChanges();
    expect(tabs().map((t) => t.getAttribute('href'))).toEqual([
      '/objects/host-3?tab=configure#disks',
      '/objects/host-3?tab=monitor',
      '/objects/host-3?tab=perms',
      '/events?since=1h',
    ]);
  });

  it('a click opens the tab: activeId follows, two-way', () => {
    const { fixture, host, tabs } = setup();
    tabs()[2].click();
    fixture.detectChanges();
    expect(host.active()).toBe('csvs');
    expect(tabs()[2].getAttribute('aria-current')).toBe('page');
    expect(tabs()[0].hasAttribute('aria-current')).toBe(false);
  });

  it('a modified click leaves the page where it is', () => {
    const { fixture, host, tabs } = setup();
    // The browser would open it elsewhere; jsdom cannot navigate.
    tabs()[1].addEventListener('click', (e) => e.preventDefault());
    tabs()[1].dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
    );
    fixture.detectChanges();
    expect(host.active()).toBe('overview');
  });

  it('counts: mono after the word, formatted, quiet or in a state’s colour', () => {
    const { tabs } = setup();
    const csvs = tabs()[2].querySelector('.naif-tab__count')!;
    expect(csvs.textContent).toBe('4');
    expect(csvs.className, 'neutral').toBe('naif-tab__count');
    const recs = tabs()[3].querySelector('.naif-tab__count')!;
    expect(recs.classList).toContain('naif-tab__count--warning');
    const activity = tabs()[5].querySelector('.naif-tab__count')!;
    expect(activity.textContent, 'Intl.NumberFormat').toBe('1,284');
    expect(activity.classList).toContain('naif-tab__count--critical');
    expect(tabs()[0].querySelector('.naif-tab__count'), 'no count, no span').toBeNull();
  });

  it('a count’s state is said in words, not by colour alone', () => {
    const { tabs } = setup();
    const recs = tabs()[3];
    expect(recs.querySelector('.naif-tab__count')!.getAttribute('aria-hidden')).toBe('true');
    expect(recs.querySelector('.naif-tab__sr')!.textContent).toBe(', 1 open');
  });

  it('each word keeps the room its 500 needs, so opening a tab moves nothing', () => {
    const { tabs } = setup();
    for (const tab of tabs()) {
      const label = tab.querySelector('.naif-tab__label')!;
      expect(label.getAttribute('data-label')).toBe(label.textContent);
    }
  });

  it('where nothing can measure the bar, it scrolls rather than spill', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(typeof ResizeObserver, 'jsdom has none').toBe('undefined');
    expect(el.classList).toContain('naif-tabs--scroll');
  });

  it('a tab not open to the user stays, says why, and does not open', () => {
    const { fixture, host, tabs } = setup();
    const perm = tabs()[4];
    expect(perm.tagName).toBe('BUTTON');
    expect(perm.getAttribute('aria-disabled')).toBe('true');
    expect(perm.hasAttribute('disabled'), 'never the disabled attribute').toBe(false);
    expect(perm.classList).toContain('naif-tab--off');
    perm.click();
    fixture.detectChanges();
    expect(host.active()).toBe('overview');
  });

  it('disabled decides and the reason only explains (K-64)', () => {
    vi.useFakeTimers();
    const { fixture, host, tabs } = setup();
    const tips = TestBed.inject(NaifTooltips);
    // A reason alone does not lock the tab: it opens, and nothing is said.
    host.tabs.set(SECTIONS.map((t) => (t.id === 'perm' ? { ...t, disabled: false } : t)));
    fixture.detectChanges();
    let perm = tabs()[4];
    expect(perm.getAttribute('aria-disabled')).toBeNull();
    expect(perm.classList).not.toContain('naif-tab--off');
    perm.dispatchEvent(new MouseEvent('pointerenter'));
    vi.advanceTimersByTime(400);
    const shown = tips.element && !tips.element.hidden ? tips.element.textContent : '';
    expect(shown, 'no reason while it is open').not.toContain('Requires Storage Admin role');
    perm.dispatchEvent(new MouseEvent('pointerleave', { relatedTarget: document.body }));
    perm.click();
    fixture.detectChanges();
    expect(host.active()).toBe('perm');
    // Disabled with no reason: locked all the same, with nothing to say.
    host.active.set('overview');
    host.tabs.set(
      SECTIONS.map((t) =>
        t.id === 'perm' ? { id: 'perm', label: 'Permissions', disabled: true } : t,
      ),
    );
    fixture.detectChanges();
    perm = tabs()[4];
    expect(perm.getAttribute('aria-disabled')).toBe('true');
    perm.click();
    fixture.detectChanges();
    expect(host.active()).toBe('overview');
    vi.useRealTimers();
  });
});

describe('NaifTabs — tablist', () => {
  it('is a tablist of tabs, the open one selected', () => {
    const { el, tabs } = setup('tablist');
    const list = el.querySelector('[role="tablist"]')!;
    expect(list.getAttribute('aria-label')).toBe('Volume group sections');
    expect(el.querySelector('nav'), 'no nav').toBeNull();
    for (const tab of tabs()) {
      expect(tab.getAttribute('role')).toBe('tab');
      expect(tab.tagName).toBe('BUTTON');
    }
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
      'false',
    ]);
    expect(el.querySelector('[aria-current]'), 'selection, not current').toBeNull();
  });

  it('one tab stop: the open tab', () => {
    const { tabs } = setup('tablist');
    expect(tabs().map((t) => t.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
      '-1',
      '-1',
      '-1',
    ]);
  });

  it('→ and ← move and open, round the ends; Home and End', () => {
    const { fixture, host, tabs } = setup('tablist');
    tabs()[0].focus();
    key(tabs()[0], 'ArrowRight');
    fixture.detectChanges();
    expect(host.active()).toBe('config');
    expect(document.activeElement).toBe(tabs()[1]);
    expect(tabs()[1].getAttribute('tabindex')).toBe('0');
    expect(tabs()[0].getAttribute('tabindex')).toBe('-1');
    key(tabs()[1], 'ArrowLeft');
    key(tabs()[0], 'ArrowLeft');
    fixture.detectChanges();
    expect(host.active(), 'round to the end').toBe('activity');
    key(tabs()[5], 'Home');
    fixture.detectChanges();
    expect(host.active()).toBe('overview');
    key(tabs()[0], 'End');
    fixture.detectChanges();
    expect(host.active()).toBe('activity');
    expect(document.activeElement).toBe(tabs()[5]);
  });

  it('a tab not open to the user is visited by the arrows, not opened', () => {
    const { fixture, host, tabs } = setup('tablist');
    host.active.set('recs');
    fixture.detectChanges();
    tabs()[3].focus();
    key(tabs()[3], 'ArrowRight');
    fixture.detectChanges();
    expect(document.activeElement, 'focus on it').toBe(tabs()[4]);
    expect(host.active(), 'still the last open one').toBe('recs');
  });

  it('a panel names its tab, and the tab controls it while it is there', () => {
    const { fixture, host, root, tabs } = setup('tablist');
    const panel = root.querySelector('[naifTabPanel]') as HTMLElement;
    expect(panel.getAttribute('role')).toBe('tabpanel');
    expect(panel.getAttribute('tabindex')).toBe('0');
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs()[0].id);
    expect(tabs()[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(tabs()[1].hasAttribute('aria-controls'), 'no panel, no aria-controls').toBe(false);
    host.active.set('config');
    fixture.detectChanges();
    expect(root.querySelector('[naifTabPanel]')).toBeNull();
    expect(tabs()[0].hasAttribute('aria-controls'), 'its panel is gone').toBe(false);
  });
});

describe('NaifTabs — written in place (UIStruct’s tabs)', () => {
  @Component({
    imports: [NaifTabs, NaifTab],
    template: `
      <naif-tabs aria-label="VLAN 1200" [(selectedIndex)]="open" [keepAlive]="keep()">
        <naif-tab label="Summary"><p class="summary">Eight hosts</p></naif-tab>
        <naif-tab label="Addresses"><input class="filter" aria-label="Filter" /></naif-tab>
        <naif-tab label="Audit" disabled disabledReason="Needs the auditor role">
          <p class="audit">Changes</p>
        </naif-tab>
        <naif-tab label="Hosts"><p class="hosts">HV-DC2-N03</p></naif-tab>
      </naif-tabs>
    `,
  })
  class Written {
    open = signal(0);
    keep = signal(false);
  }

  function build() {
    const fixture = TestBed.createComponent(Written);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = () => Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
    const panels = () => Array.from(el.querySelectorAll<HTMLElement>('naif-tab'));
    return { fixture, el, host: fixture.componentInstance, buttons, panels };
  }

  it('draws a tablist of its tabs’ labels, each button controlling its panel', () => {
    const { el, buttons, panels } = build();
    const bar = el.querySelector('[role="tablist"]')!;
    expect(bar.getAttribute('aria-label')).toBe('VLAN 1200');
    expect(buttons().map((b) => b.textContent?.trim())).toEqual([
      'Summary',
      'Addresses',
      'Audit',
      'Hosts',
    ]);
    buttons().forEach((b, i) => {
      expect(b.getAttribute('aria-controls')).toBe(panels()[i].id);
      expect(panels()[i].getAttribute('aria-labelledby')).toBe(b.id);
      expect(panels()[i].getAttribute('role')).toBe('tabpanel');
    });
  });

  it('opens the selected index: its panel shown and drawn, the others hidden and empty', () => {
    const { buttons, panels } = build();
    expect(buttons()[0].getAttribute('aria-selected')).toBe('true');
    expect(buttons()[0].getAttribute('tabindex')).toBe('0');
    expect(buttons()[1].getAttribute('tabindex')).toBe('-1');
    expect(panels()[0].hidden).toBe(false);
    expect(panels()[0].querySelector('.summary')).not.toBeNull();
    expect(panels()[1].hidden).toBe(true);
    expect(panels()[1].querySelector('.filter')).toBeNull();
  });

  it('a click opens a tab, two-way', () => {
    const { fixture, host, buttons, panels } = build();
    buttons()[3].click();
    fixture.detectChanges();
    expect(host.open()).toBe(3);
    expect(panels()[3].hidden).toBe(false);
    expect(panels()[0].hidden).toBe(true);
    host.open.set(1);
    fixture.detectChanges();
    expect(buttons()[1].getAttribute('aria-selected')).toBe('true');
  });

  it('a disabled tab says so, gives its reason, and does not open', () => {
    const { fixture, host, buttons } = build();
    const audit = buttons()[2];
    expect(audit.hasAttribute('disabled'), 'stays reachable for its reason').toBe(false);
    expect(audit.getAttribute('aria-disabled')).toBe('true');
    expect(audit.classList).toContain('naif-tab--off');
    audit.click();
    fixture.detectChanges();
    expect(host.open()).toBe(0);
  });

  it('select(index) is public and skips a disabled tab', () => {
    const { fixture, host } = build();
    const bar = fixture.debugElement.query((d) => d.name === 'naif-tabs').injector.get(NaifTabs);
    bar.select(2);
    expect(host.open()).toBe(0);
    bar.select(1);
    expect(host.open()).toBe(1);
  });

  it('← → move and open, a disabled tab only visited; Home and End go to the ends', () => {
    const { fixture, host, buttons } = build();
    key(buttons()[0], 'ArrowRight');
    fixture.detectChanges();
    expect(host.open()).toBe(1);
    expect(document.activeElement).toBe(buttons()[1]);
    key(buttons()[1], 'ArrowRight');
    fixture.detectChanges();
    expect(host.open(), 'the disabled tab is not opened').toBe(1);
    expect(buttons()[2].getAttribute('tabindex')).toBe('0');
    key(buttons()[2], 'End');
    fixture.detectChanges();
    expect(host.open()).toBe(3);
    key(buttons()[3], 'Home');
    fixture.detectChanges();
    expect(host.open()).toBe(0);
  });

  it('keepAlive keeps a closed tab’s content, and what was typed in it', () => {
    const { fixture, host, panels } = build();
    host.keep.set(true);
    host.open.set(1);
    fixture.detectChanges();
    const filter = panels()[1].querySelector<HTMLInputElement>('.filter')!;
    filter.value = '172.16';
    host.open.set(0);
    fixture.detectChanges();
    expect(panels()[1].hidden).toBe(true);
    expect(panels()[1].querySelector('.filter')).toBe(filter);
    expect(filter.value).toBe('172.16');
  });
});
