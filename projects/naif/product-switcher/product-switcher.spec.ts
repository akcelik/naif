import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NaifProductItem, NaifProductSwitcher } from './product-switcher';

const PRODUCTS: NaifProductItem[] = [
  {
    id: 'compute',
    name: 'Compute',
    icon: 'vm',
    description: 'All hosts healthy',
    status: 'success',
    routerLink: '/compute?view=hosts',
  },
  {
    id: 'recovery',
    name: 'Site Recovery',
    shortLabel: 'Recovery',
    icon: 'replicate',
    description: '2 VMs past RPO',
    status: 'warning',
    href: '/recovery',
  },
  {
    id: 'backup',
    name: 'Backup',
    icon: 'backup',
    disabled: true,
    disabledReason: 'No licence',
  },
];
const ADMIN: NaifProductItem = { id: 'admin', name: 'Administration', icon: 'settings' };

@Component({
  imports: [NaifProductSwitcher],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-product-switcher
    [items]="items()"
    [footerItems]="footer()"
    [(current)]="current"
    [shortLabelWidth]="width()"
    (opened)="opens = opens + 1"
    (select)="picks.push($event.id)"
  />`,
})
class Host {
  items = signal<NaifProductItem[]>(PRODUCTS);
  footer = signal<NaifProductItem[]>([ADMIN]);
  current = signal<string | null>('recovery');
  width = signal(600);
  opens = 0;
  picks: string[] = [];
}

function setup(before?: (h: Host) => void) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  before?.(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const chip = () => el.querySelector<HTMLElement>('.naif-product-switcher__chip')!;
  const menu = () => el.querySelector<HTMLElement>('.naif-dropdown__panel')!;
  const line = (id: string) => menu().querySelector<HTMLElement>(`[data-item="${id}"]`)!;
  const settle = () => fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, el, chip, menu, line, settle };
}

describe('NaifProductSwitcher', () => {
  afterEach(() => document.body.replaceChildren());

  it('says where you are on a chip named for what it does', () => {
    const { chip } = setup();
    expect(chip().tagName).toBe('BUTTON');
    expect(chip().textContent).toContain('Site Recovery');
    expect(chip().getAttribute('aria-label')).toBe('Site Recovery — switch product');
    expect(chip().getAttribute('aria-haspopup')).toBe('menu');
    expect(chip().getAttribute('aria-expanded')).toBe('false');
  });

  it('opens a menu of products, the one you are in checked, and says opened', () => {
    const { chip, menu, line, settle, host } = setup();
    chip().click();
    settle();
    expect(chip().getAttribute('aria-expanded')).toBe('true');
    expect(host.opens).toBe(1);
    const radios = [...menu().querySelectorAll('[role="menuitemradio"]')];
    expect(radios.length).toBe(4);
    expect(line('recovery').getAttribute('aria-checked')).toBe('true');
    expect(line('compute').getAttribute('aria-checked')).toBe('false');
    expect(line('recovery').querySelector('.naif-dropdown-item__check')).toBeTruthy();
    expect(menu().querySelector('naif-dropdown-divider'), 'the platform after a line').toBeTruthy();
    expect(document.activeElement, 'focus on the first line').toBe(line('compute'));
  });

  it('gives each line its health under the name, with its state', () => {
    const { line } = setup();
    const health = line('recovery').querySelector('.naif-dropdown-item__description')!;
    expect(health.textContent).toContain('2 VMs past RPO');
    // The state's dot before the words, as UIStruct draws it (K-69).
    expect(health.querySelector('naif-status-dot')!.classList).toContain(
      'naif-status-dot--warning',
    );
    expect(line('admin').querySelector('naif-status-dot'), 'no state, no dot').toBeNull();
    expect(line('recovery').querySelector('.naif-dropdown-item__label')!.textContent!.trim()).toBe(
      'Site Recovery',
    );
  });

  it('makes a line with an address a link: router or plain', () => {
    const { line } = setup();
    expect(line('compute').tagName).toBe('A');
    expect(line('compute').getAttribute('href')).toBe('/compute?view=hosts');
    expect(line('recovery').tagName).toBe('A');
    expect(line('recovery').getAttribute('href')).toBe('/recovery');
    expect(line('admin').tagName).toBe('BUTTON');
  });

  it('switches on a plain press, and leaves a modified click to the browser', () => {
    const { line, host, chip, settle } = setup();
    chip().click();
    settle();
    line('admin').click();
    settle();
    expect(host.current()).toBe('admin');
    expect(host.picks).toEqual(['admin']);
    expect(chip().getAttribute('aria-expanded'), 'the menu closed').toBe('false');
    line('recovery').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
    );
    expect(host.current()).toBe('admin');
  });

  it('keeps a product that cannot be opened, says why, and never switches to it', () => {
    const { line, host } = setup();
    const off = line('backup');
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.textContent).toContain('No licence');
    off.click();
    expect(host.current()).toBe('recovery');
    expect(host.picks).toEqual([]);
  });

  it('draws a plain chip, not a menu of one, for a single product', () => {
    const { chip, el } = setup((h) => {
      h.items.set([PRODUCTS[0]]);
      h.footer.set([]);
      h.current.set(null);
    });
    expect(chip().tagName).toBe('SPAN');
    expect(chip().classList).toContain('naif-product-switcher__chip--plain');
    expect(chip().classList).toContain('naif-ps__chip--plain');
    expect(chip().textContent).toContain('Compute');
    expect(el.querySelector('[aria-haspopup]')).toBeNull();
  });

  it('carries UIStruct’s classes and accent on the same parts, drawing nothing (K-69)', () => {
    const { chip, el, line, host, settle } = setup();
    expect(el.querySelector('naif-product-switcher')!.classList).toContain('naif-ps');
    expect(chip().classList).toContain('naif-ps__chip');
    expect(chip().querySelector('.naif-ps__icon')).toBe(
      chip().querySelector('.naif-product-switcher__icon'),
    );
    expect(chip().querySelector('.naif-ps__label')!.textContent!.trim()).toBe('Site Recovery');
    host.items.set([{ ...PRODUCTS[0], accent: 'compute' }, PRODUCTS[1]]);
    settle();
    expect(line('compute').getAttribute('data-accent')).toBe('compute');
    expect(line('recovery').hasAttribute('data-accent')).toBe(false);
  });

  it('shows the short label on a narrow screen', () => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({
        matches: query === '(max-width: 2000px)',
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList) as typeof window.matchMedia;
    try {
      const { chip } = setup((h) => h.width.set(2000));
      expect(chip().textContent).toContain('Recovery');
      expect(chip().textContent).not.toContain('Site Recovery');
      expect(chip().getAttribute('aria-label'), 'the full name stays').toContain('Site Recovery');
    } finally {
      window.matchMedia = real;
    }
  });
});
