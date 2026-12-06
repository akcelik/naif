import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  NaifDesc,
  NaifDescriptionList,
  type NaifDescAlign,
  type NaifDescItem,
} from './description-list';

@Component({
  imports: [NaifDescriptionList, NaifDesc],
  template: `
    <naif-description-list
      class="list"
      [items]="items"
      [inline]="inline()"
      [align]="align()"
      [labelWidth]="labelWidth()"
    >
      <div naifDesc class="ipv4" label="IPv4" mono>172.16.75.100/24</div>
      <div
        naifDesc
        class="agent"
        label="Agent"
        status="success"
        statusLabel="Connected"
        icon="host"
        description="last seen 12 s ago"
      >
        connected
      </div>
      <div naifDesc class="old" label="Previous" muted note="kept for 30 days">1.4.1</div>
      <div naifDesc class="plain" label="Model">R750</div>
    </naif-description-list>
    <naif-desc class="alone" label="Uptime">12 d</naif-desc>
  `,
})
class Host {
  items: NaifDescItem[] = [
    { label: 'Gateway', value: '172.16.75.2', mono: true },
    { label: 'VLAN', value: 1200, muted: true },
    { label: 'Empty' },
  ];
  inline = signal(false);
  align = signal<NaifDescAlign>('between');
  labelWidth = signal<string | null>(null);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const list = el.querySelector('naif-description-list') as HTMLElement;
  const row = (name: string) => el.querySelector(`.naif-desc.${name}`) as HTMLElement;
  return { fixture, el, list, row };
}

describe('NaifDescriptionList', () => {
  it('renders rows from items, before the written ones', () => {
    const { list } = setup();
    const labels = Array.from(list.querySelectorAll('dt .naif-desc__label-text')).map((t) =>
      t.textContent?.trim(),
    );
    expect(labels).toEqual(['Gateway', 'VLAN', 'Empty', 'IPv4', 'Agent', 'Previous', 'Model']);
  });

  it('is a real dl: only divs in it, each a dt / dd pair', () => {
    const { list } = setup();
    const dl = list.querySelector('dl') as HTMLElement;
    for (const child of Array.from(dl.children)) {
      expect(child.tagName, 'only divs in the dl').toBe('DIV');
      expect(child.firstElementChild?.tagName).toBe('DT');
      expect(child.querySelector(':scope > dd')).not.toBeNull();
    }
  });

  it('marks mono and muted item rows, and writes a number for the locale', () => {
    const { list } = setup();
    const rows = list.querySelectorAll('dl > .naif-desc');
    expect(rows[0].classList).toContain('naif-desc--mono');
    expect(rows[1].classList).toContain('naif-desc--muted');
    expect(rows[1].querySelector('dd')?.textContent?.trim()).toBe('1,200');
  });

  it('an item with no value leaves its value empty, so it takes no room', () => {
    const { list } = setup();
    const dd = list.querySelectorAll('dl > .naif-desc')[2].querySelector('dd') as HTMLElement;
    expect(dd.children.length).toBe(0);
    expect(dd.textContent?.trim()).toBe('');
  });

  it('lays out stacked, at the start, on a grid or inline', () => {
    const { fixture, list } = setup();
    expect(list.className).not.toMatch(/--(inline|start|grid)/);
    fixture.componentInstance.align.set('start');
    fixture.detectChanges();
    expect(list.classList).toContain('naif-description-list--start');
    fixture.componentInstance.align.set('grid');
    fixture.componentInstance.labelWidth.set('160px');
    fixture.detectChanges();
    expect(list.classList).toContain('naif-description-list--grid');
    expect(list.style.getPropertyValue('--naif-description-list-label-w')).toBe('160px');
    fixture.componentInstance.inline.set(true);
    fixture.detectChanges();
    expect(list.classList).toContain('naif-description-list--inline');
    expect(list.classList, 'inline wins over the stacked alignments').not.toContain(
      'naif-description-list--grid',
    );
  });
});

describe('NaifDesc', () => {
  it('puts the label in the dt and the value in the dd', () => {
    const { row } = setup();
    expect(row('ipv4').querySelector('dt')?.textContent?.trim()).toBe('IPv4');
    expect(row('ipv4').querySelector('dd')?.textContent?.trim()).toBe('172.16.75.100/24');
    expect(row('ipv4').classList).toContain('naif-desc--mono');
    expect(row('old').classList).toContain('naif-desc--muted');
  });

  it('reads whole with a space between the term and its value (K-69)', () => {
    const { row } = setup();
    expect(row('ipv4').textContent?.replace(/\s+/g, ' ').trim()).toBe('IPv4 172.16.75.100/24');
  });

  it('draws the state as a dot before the label, with its word', () => {
    const { row } = setup();
    const dot = row('agent').querySelector('dt naif-status-dot') as HTMLElement;
    expect(dot.classList).toContain('naif-status-dot--success');
    expect(dot.textContent?.trim()).toBe('Connected');
    expect(row('agent').querySelector('dt naif-icon')).not.toBeNull();
    expect(row('agent').classList, 'success does not trouble the value').not.toContain(
      'naif-desc--warning',
    );
  });

  it('says a quiet line under the value: description, or UIStruct’s note', () => {
    const { row } = setup();
    expect(row('agent').querySelector('.naif-desc__description')?.textContent?.trim()).toBe(
      'last seen 12 s ago',
    );
    expect(row('old').querySelector('.naif-desc__description')?.textContent?.trim()).toBe(
      'kept for 30 days',
    );
  });

  it('is a plain row without them', () => {
    const { row } = setup();
    const plain = row('plain');
    expect(plain.querySelector('naif-status-dot, naif-icon, .naif-desc__description')).toBeNull();
    expect(plain.querySelector('a')).toBeNull();
  });

  it('stands on its own as <naif-desc>', () => {
    const { el } = setup();
    const alone = el.querySelector('naif-desc') as HTMLElement;
    expect(alone.classList).toContain('naif-desc');
    expect(alone.querySelector('dt')?.textContent?.trim()).toBe('Uptime');
  });
});

describe('NaifDesc — a value that is a link', () => {
  @Component({
    imports: [NaifDesc],
    template: `
      <naif-desc label="Now" [href]="href()" [target]="target()">1.4.2</naif-desc>
      <naif-desc label="Plain">1.4.1</naif-desc>
    `,
  })
  class Links {
    href = signal('/updates/1.4.2');
    target = signal('');
  }

  const build = () => {
    const fixture = TestBed.createComponent(Links);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  };

  it('wraps the whole value, and leaves a plain value alone', () => {
    const { el } = build();
    const link = el.querySelector<HTMLAnchorElement>('dd a.naif-desc__link')!;
    expect(link.getAttribute('href')).toBe('/updates/1.4.2');
    expect(link.textContent!.trim()).toBe('1.4.2');
    const plain = el.querySelectorAll('naif-desc')[1];
    expect(plain.querySelector('a')).toBeNull();
  });

  it('a new tab gets no handle on the opener', () => {
    const { fixture, el } = build();
    fixture.componentInstance.target.set('_blank');
    fixture.detectChanges();
    const link = el.querySelector('a.naif-desc__link')!;
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('takes query parameters and a fragment beside the routerLink, and routes', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(NaifDesc);
    fixture.componentRef.setInput('label', 'Guest agent');
    fixture.componentRef.setInput('routerLink', '/vms/vm-1');
    fixture.componentRef.setInput('queryParams', { action: 'updates' });
    fixture.componentRef.setInput('fragment', 'now');
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a.naif-desc__link')!;
    expect(link.getAttribute('href')).toBe('/vms/vm-1?action=updates#now');
    const router = TestBed.inject(Router);
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    await fixture.whenStable();
    expect(router.url).toBe('/vms/vm-1?action=updates#now');
  });

  it('takes a UrlTree as its routerLink', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(NaifDesc);
    fixture.componentRef.setInput('label', 'Host');
    fixture.componentRef.setInput(
      'routerLink',
      router.parseUrl('/objects/host-3?tab=configure#nic'),
    );
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a.naif-desc__link')!;
    expect(link.getAttribute('href')).toBe('/objects/host-3?tab=configure#nic');
  });
});

describe('NaifDesc — editing in a description list', () => {
  @Component({
    imports: [NaifDescriptionList, NaifDesc],
    template: `
      <naif-description-list>
        <div naifDesc class="a" label="Name" editable [value]="'DC2'">DC2</div>
        <div naifDesc class="b" label="Owner" editable [value]="'ops'">ops</div>
      </naif-description-list>
    `,
  })
  class Editing {}

  it('one row edits at a time: the other waits and says why', async () => {
    const fixture = TestBed.createComponent(Editing);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.a .naif-desc__aside button') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('.a')?.classList).toContain('naif-desc--editing');
    const other = el.querySelector('.b .naif-desc__aside button') as HTMLElement;
    expect(other.getAttribute('aria-disabled')).toBe('true');
  });
});
