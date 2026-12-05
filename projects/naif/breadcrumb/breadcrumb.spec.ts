import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NaifBreadcrumb, NaifBreadcrumbItem, NaifCrumb } from './breadcrumb';

@Component({
  imports: [NaifBreadcrumb],
  template: `<naif-breadcrumb [items]="items()" [current]="current()" [max]="max()" />`,
})
class Host {
  items = signal<NaifCrumb[]>([
    { label: 'DC2', link: '/dc/dc2' },
    { label: 'Storage', href: '/dc/dc2/storage' },
    { label: 'Volume groups' },
  ]);
  current = signal('DC2.TnD.VG.01');
  max = signal(5);
}

const LONG: NaifCrumb[] = [
  { label: 'DC2', link: '/dc/dc2' },
  { label: 'DC2.TnD.CL.01', link: '/cl/01' },
  { label: 'Storage', link: '/cl/01/storage' },
  { label: 'Volume groups' },
  { label: 'DC2.TnD.VG.01', link: '/vg/01' },
  { label: 'Volume1', link: '/csv/volume1' },
];

function setup() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = (fixture.nativeElement as HTMLElement).querySelector('naif-breadcrumb') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el };
}

const items = (el: HTMLElement) => Array.from(el.querySelectorAll('li')) as HTMLElement[];

describe('NaifBreadcrumb', () => {
  it('is a nav named Breadcrumb round an ordered list', () => {
    const { el } = setup();
    const nav = el.querySelector('nav')!;
    expect(nav.getAttribute('aria-label'), 'the landmark’s name').toBe('Breadcrumb');
    expect(nav.querySelector('ol'), 'an ordered list').toBeTruthy();
    expect(items(el).length, 'three levels and the page').toBe(4);
  });

  it('hides the slashes from assistive technology, one between each pair', () => {
    const { el } = setup();
    const seps = Array.from(el.querySelectorAll('.naif-breadcrumb__sep'));
    expect(seps.length).toBe(3);
    for (const sep of seps) {
      expect(sep.getAttribute('aria-hidden')).toBe('true');
      expect(sep.textContent).toBe('/');
    }
    expect(items(el)[0].querySelector('.naif-breadcrumb__sep'), 'none before the first').toBeNull();
  });

  it('a router link, a plain href, and a name with no page', () => {
    const { el } = setup();
    const [dc, storage, groups] = items(el);
    expect(dc.querySelector('a')!.getAttribute('href'), 'routerLink writes the href').toBe(
      '/dc/dc2',
    );
    expect(storage.querySelector('a')!.getAttribute('href')).toBe('/dc/dc2/storage');
    expect(groups.querySelector('a'), 'no link without a place').toBeNull();
    expect(groups.querySelector('.naif-breadcrumb__text')!.textContent).toBe('Volume groups');
  });

  it('ends with the page itself: words, not a link, aria-current="page"', () => {
    const { el } = setup();
    const last = items(el).at(-1)!;
    const here = last.querySelector('[aria-current]')!;
    expect(here.getAttribute('aria-current')).toBe('page');
    expect(here.tagName, 'not a link').toBe('SPAN');
    expect(here.textContent).toBe('DC2.TnD.VG.01');
    expect(el.querySelectorAll('[aria-current]').length, 'only the page is current').toBe(1);
  });

  it('without a current page the trail ends at the parent, with nothing current', () => {
    const { fixture, host, el } = setup();
    host.current.set('');
    fixture.detectChanges();
    expect(items(el).length).toBe(3);
    expect(el.querySelector('[aria-current]')).toBeNull();
  });

  it('a long trail folds its middle into a menu: first, …, the last ones, the page', () => {
    const { fixture, host, el } = setup();
    host.items.set(LONG);
    fixture.detectChanges();
    const li = items(el);
    expect(li.length, 'five slots, as max says').toBe(5);
    expect(li[0].textContent).toContain('DC2');
    const fold = li[1].querySelector('button.naif-breadcrumb__fold') as HTMLButtonElement;
    expect(fold, 'the fold').toBeTruthy();
    expect(fold.getAttribute('aria-label')).toBe('More levels');
    expect(fold.getAttribute('aria-haspopup'), 'it opens a menu').toBe('menu');
    expect(li[2].textContent).toContain('DC2.TnD.VG.01');
    expect(li[3].textContent).toContain('Volume1');
    const menu = li[1].querySelector('.naif-dropdown__panel')!;
    const folded = Array.from(menu.querySelectorAll('[naifDropdownItem]')).map((b) =>
      b.textContent!.trim(),
    );
    expect(folded, 'the folded levels, in order').toEqual([
      'DC2.TnD.CL.01',
      'Storage',
      'Volume groups',
    ]);
    const noPlace = menu.querySelectorAll('[naifDropdownItem]')[2];
    expect(noPlace.getAttribute('aria-disabled'), 'a level with no page cannot be followed').toBe(
      'true',
    );
  });

  it('a folded level goes where its crumb would, through the router', () => {
    const { fixture, host, el } = setup();
    host.items.set(LONG);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const item = el.querySelector('.naif-dropdown__panel [naifDropdownItem]') as HTMLButtonElement;
    item.click();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(router.serializeUrl(navigate.mock.calls[0][0] as never)).toBe('/cl/01');
  });

  it('a link keeps its query and fragment, drawn and folded (R-34)', () => {
    const { fixture, host, el } = setup();
    host.items.set([
      { label: 'DC2', link: '/dc/dc2?view=map#rack-4' },
      ...LONG.slice(1, 4),
      { label: 'DC2.TnD.VG.01', link: ['/vg', '01'], queryParams: { tab: 'csvs' } },
      { label: 'Volume1', link: '/csv/volume1?tab=io' },
    ]);
    fixture.detectChanges();
    const hrefs = [...el.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/dc/dc2?view=map#rack-4');
    expect(hrefs).toContain('/csv/volume1?tab=io');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    host.items.set([
      { label: 'DC2', link: '/dc/dc2' },
      { label: 'DC2.TnD.CL.01', link: '/cl/01?tab=hosts#n04' },
      ...LONG.slice(2),
    ]);
    fixture.detectChanges();
    (el.querySelector('.naif-dropdown__panel [naifDropdownItem]') as HTMLButtonElement).click();
    expect(router.serializeUrl(navigate.mock.calls[0][0] as never)).toBe('/cl/01?tab=hosts#n04');
  });

  it('max 0 never folds; one more slot folds less', () => {
    const { fixture, host, el } = setup();
    host.items.set(LONG);
    host.max.set(0);
    fixture.detectChanges();
    expect(el.querySelector('.naif-breadcrumb__fold'), 'max 0').toBeNull();
    expect(items(el).length).toBe(7);
    host.max.set(6);
    fixture.detectChanges();
    const menu = el.querySelector('.naif-dropdown__panel')!;
    expect(menu.querySelectorAll('[naifDropdownItem]').length, 'two levels folded').toBe(2);
    expect(items(el).length).toBe(6);
  });
});

describe('NaifBreadcrumb — written in place (UIStruct’s breadcrumb)', () => {
  @Component({
    imports: [NaifBreadcrumb, NaifBreadcrumbItem],
    template: `
      <naif-breadcrumb regionLabel="Folders">
        <naif-breadcrumb-item class="root"><a href="#dc2">DC2</a></naif-breadcrumb-item>
        <naif-breadcrumb-item class="act" interactive (activated)="opened = opened + 1">
          Volumes
        </naif-breadcrumb-item>
        <naif-breadcrumb-item class="here" current>CSV-DC2-03</naif-breadcrumb-item>
      </naif-breadcrumb>
      <naif-breadcrumb class="both" aria-label="Path" regionLabel="ignored" />
    `,
  })
  class Written {
    opened = 0;
  }

  function build() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Written);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, host: fixture.componentInstance };
  }

  it('takes UIStruct’s regionLabel for its name; aria-label goes first', () => {
    const { root } = build();
    expect(root.querySelector('naif-breadcrumb nav')?.getAttribute('aria-label')).toBe('Folders');
    expect(root.querySelector('.both nav')?.getAttribute('aria-label')).toBe('Path');
  });

  it('holds its items in the ordered list, each one a list item', () => {
    const { root } = build();
    const list = root.querySelector('naif-breadcrumb ol')!;
    const levels = Array.from(list.querySelectorAll('naif-breadcrumb-item'));
    expect(levels.length).toBe(3);
    expect(levels.every((l) => l.getAttribute('role') === 'listitem')).toBe(true);
    expect(list.querySelector('.root a')?.getAttribute('href')).toBe('#dc2');
  });

  it('current is the page itself, as words', () => {
    const { root } = build();
    const here = root.querySelector('.here') as HTMLElement;
    expect(here.getAttribute('aria-current')).toBe('page');
    expect(here.querySelector('.naif-breadcrumb__current')?.textContent?.trim()).toBe('CSV-DC2-03');
    expect(root.querySelector('.root')?.hasAttribute('aria-current')).toBe(false);
  });

  it('interactive: a native button that emits activated', () => {
    const { fixture, root, host } = build();
    const button = root.querySelector('.act button') as HTMLButtonElement;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.textContent?.trim()).toBe('Volumes');
    button.click();
    fixture.detectChanges();
    expect(host.opened).toBe(1);
    expect(root.querySelector('.root button'), 'not interactive: no button').toBeNull();
  });
});
