import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NaifMenuLink, NaifMenuSection, NaifSectionMenu } from './section-menu';

const sections: NaifMenuSection[] = [
  {
    label: 'Compute',
    icon: 'cpu',
    items: [
      { id: 'hosts', label: 'Hosts', icon: 'host' },
      { id: 'vms', label: 'Virtual machines', icon: 'vm' },
    ],
  },
  { label: 'Storage', expanded: false, items: [{ id: 'vol', label: 'Volumes' }] },
];

function make(extra: Record<string, unknown> = {}, list: NaifMenuSection[] = sections) {
  const f = TestBed.createComponent(NaifSectionMenu);
  f.componentRef.setInput('sections', list);
  for (const [k, v] of Object.entries(extra)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f;
}
const lines = (el: HTMLElement) => [
  ...el.querySelectorAll<HTMLElement>('.naif-section-menu__item'),
];

describe('NaifSectionMenu', () => {
  it('is a named nav landmark, the name on the nav and not on the host', () => {
    const el = make().nativeElement as HTMLElement;
    const nav = el.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Sections');
    expect(el.hasAttribute('aria-label')).toBe(false);
    const named = make({ 'aria-label': 'Settings' }).nativeElement as HTMLElement;
    expect(named.querySelector('nav')!.getAttribute('aria-label')).toBe('Settings');
    const both = make({ 'aria-label': 'Settings', ariaLabel: 'VM settings' })
      .nativeElement as HTMLElement;
    expect(both.querySelector('nav')!.getAttribute('aria-label'), 'ariaLabel wins').toBe(
      'VM settings',
    );
  });

  it('says a disabled line’s reason only while it is disabled (K-64)', () => {
    const list: NaifMenuSection[] = [
      {
        label: 'Compute',
        items: [
          { id: 'a', label: 'Hosts', disabled: true, disabledReason: 'Read-only role' },
          { id: 'b', label: 'Clusters', disabledReason: 'Read-only role' },
        ],
      },
    ];
    const f = make({}, list);
    const [off, on] = lines(f.nativeElement as HTMLElement);
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(on.hasAttribute('aria-disabled'), 'a reason alone never disables').toBe(false);
    let picked = 0;
    f.componentInstance.select.subscribe(() => picked++);
    on.click();
    off.click();
    expect(picked).toBe(1);
  });

  it('draws the categories and only the lines of open ones; a chevron folds them', () => {
    const f = make();
    const el = f.nativeElement as HTMLElement;
    const cats = el.querySelectorAll<HTMLButtonElement>('.naif-section-menu__cat');
    expect(cats.length).toBe(2);
    expect(cats[0].getAttribute('aria-expanded')).toBe('true');
    expect(cats[1].getAttribute('aria-expanded')).toBe('false');
    expect(lines(el).length).toBe(2);
    cats[1].click();
    f.detectChanges();
    expect(cats[1].getAttribute('aria-expanded')).toBe('true');
    expect(lines(el).length).toBe(3);
    cats[0].click();
    f.detectChanges();
    expect(lines(el).map((l) => l.textContent?.trim())).toEqual(['Volumes']);
    expect(el.querySelector('[role="group"]')).toBeTruthy();
  });

  it('stands the categories as LABELs, every line shown, when not collapsible', () => {
    const el = make({ collapsible: false }).nativeElement as HTMLElement;
    expect(el.querySelectorAll('.naif-section-menu__cat').length).toBe(0);
    const heads = el.querySelectorAll('.naif-section-menu__heading');
    expect(heads.length).toBe(2);
    expect(heads[0].getAttribute('lang'), 'the upper case needs its language').toBe('en');
    expect(lines(el).length).toBe(3);
  });

  it('hides every icon with showIcons false', () => {
    const el = make({ showIcons: false }).nativeElement as HTMLElement;
    expect(el.querySelector('.naif-section-menu__icon')).toBeNull();
    expect(make().nativeElement.querySelectorAll('.naif-section-menu__icon').length).toBe(3);
  });

  it('marks the current line, and a press makes it current and says select', () => {
    const f = make({ activeId: 'vms' });
    const el = f.nativeElement as HTMLElement;
    const current = el.querySelectorAll('[aria-current="page"]');
    expect(current.length).toBe(1);
    expect(current[0].classList).toContain('naif-section-menu__item--active');
    expect(current[0].textContent).toContain('Virtual machines');
    expect(
      lines(el).every((l) => l.classList.contains('naif-sm__item')),
      'UIStruct’s class on every line, a hook (K-69)',
    ).toBe(true);
    expect(el.querySelectorAll('.naif-sm__item--active')).toEqual(current);
    let picked: NaifMenuLink | undefined;
    f.componentInstance.select.subscribe((i) => (picked = i));
    lines(el)[0].click();
    f.detectChanges();
    expect(picked?.id).toBe('hosts');
    expect(f.componentInstance.activeId()).toBe('hosts');
    expect(lines(el)[0].getAttribute('aria-current')).toBe('page');
  });

  it('keeps a line that cannot be opened, says why, and never opens it', () => {
    const f = make({}, [
      {
        label: 'Hardware',
        items: [
          {
            id: 'cpu',
            label: 'Processor',
            disabled: true,
            disabledReason: 'Turn the VM off to change it',
          },
        ],
      },
    ]);
    const el = f.nativeElement as HTMLElement;
    const off = lines(el)[0];
    expect(off.tagName).toBe('BUTTON');
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.hasAttribute('disabled'), 'a disabled button would kill the tooltip').toBe(false);
    expect(off.hasAttribute('title')).toBe(false);
    let picked = 0;
    f.componentInstance.select.subscribe(() => picked++);
    off.click();
    expect(picked).toBe(0);
    expect(f.componentInstance.activeId()).toBeNull();
  });

  it('draws the value, then the trailing icon, then a count or a dot', () => {
    const el = make({}, [
      {
        label: 'Settings',
        items: [
          { id: 'cpu', label: 'Processor', value: '8 vCPU', trailingIcon: 'lock', badge: 2 },
          { id: 'mem', label: 'Memory', value: '64 GB static', dot: true, dotStatus: 'warning' },
          { id: 'net', label: 'Network', badge: 3, badgeStatus: 'critical' },
          { id: 'plain', label: 'Plain', badge: '' },
        ],
      },
    ]).nativeElement as HTMLElement;
    const [cpu, mem, net, plain] = lines(el);
    const part = (c: Element) =>
      ['label', 'value', 'trailing', 'badge'].find((p) =>
        c.classList.contains(`naif-section-menu__${p}`),
      );
    expect([...cpu.children].map(part)).toEqual(['label', 'value', 'trailing', 'badge']);
    expect(cpu.hasAttribute('aria-label'), 'named by what it shows').toBe(false);
    expect(cpu.textContent!.replace(/\s+/g, ' ').trim(), 'its words read apart').toBe(
      'Processor 8 vCPU 2',
    );
    expect(mem.querySelector('.naif-section-menu__dot')!.classList).toContain(
      'naif-section-menu--warning',
    );
    expect(net.hasAttribute('aria-label'), 'no value: its own name').toBe(false);
    expect(net.querySelector('.naif-section-menu__badge')!.classList).toContain(
      'naif-section-menu--critical',
    );
    expect(plain.querySelector('.naif-section-menu__badge')).toBeNull();
  });

  it('takes its own density over the page’s, and none by default', () => {
    expect(make().nativeElement.hasAttribute('data-naif-density')).toBe(false);
    expect(make({ density: 'compact' }).nativeElement.getAttribute('data-naif-density')).toBe(
      'compact',
    );
  });

  it('makes an href line a link', () => {
    const el = make({ activeId: 'docs' }, [
      { label: 'Help', items: [{ id: 'docs', label: 'Docs', href: 'https://example.com/docs' }] },
    ]).nativeElement as HTMLElement;
    const a = lines(el)[0];
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('https://example.com/docs');
    expect(a.getAttribute('aria-current')).toBe('page');
  });
});

describe('NaifSectionMenu with the router', () => {
  const nested: NaifMenuSection[] = [
    {
      label: 'Backup',
      items: [
        { id: 'backup', label: 'Protection overview', routerLink: '/backup' },
        { id: 'backup-vms', label: 'Protected VMs', routerLink: '/backup/vms' },
        { id: 'backup-pol', label: 'Policies', routerLink: '/backup/policies?view=all' },
      ],
    },
  ];

  async function build(activeId: string | null, url: string) {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    const fixture = make({ activeId }, nested);
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const current = () =>
      lines(el)
        .filter((a) => a.getAttribute('aria-current') === 'page')
        .map((a) => a.textContent?.trim());
    return { fixture, el, router, current };
  }

  it('makes a router line a real link, its query kept apart from its path', async () => {
    const { el } = await build(null, '/');
    const links = lines(el);
    expect(links.map((a) => a.tagName)).toEqual(['A', 'A', 'A']);
    expect(links[2].getAttribute('href')).toBe('/backup/policies?view=all');
  });

  it('marks exactly the line activeId names, under a deeper URL', async () => {
    const { current } = await build('backup-vms', '/backup/vms/vm-1');
    expect(current()).toEqual(['Protected VMs']);
  });

  it('leaves it to the router when there is no activeId, and follows it', async () => {
    const { current, router, fixture } = await build(null, '/backup/policies?view=all');
    expect(current()).toContain('Policies');
    expect(current()).not.toContain('Protected VMs');
    await router.navigateByUrl('/backup/vms');
    fixture.detectChanges();
    expect(current()).toContain('Protected VMs');
    expect(current()).not.toContain('Policies');
  });

  it('leaves a middle click or a ⌘ click to the browser', async () => {
    const { el, fixture } = await build(null, '/');
    let picked = 0;
    fixture.componentInstance.select.subscribe(() => picked++);
    const a = lines(el)[1];
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }));
    expect(picked).toBe(0);
    expect(fixture.componentInstance.activeId()).toBeNull();
  });
});
