import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifWiring, NaifWiringLink, NaifWiringNode, NaifWiringPortEvent } from './wiring';

const FABRIC: NaifWiringNode[] = [
  {
    id: 'hv1',
    label: 'HV-PRD-01',
    sublabel: 'SET switch',
    column: 0,
    ports: [
      { id: 'p1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
      { id: 'p2', label: 'SLOT 3 Port 2', meta: 'PFC 3', status: 'critical' },
    ],
  },
  {
    id: 'tora',
    label: 'tor-a',
    sublabel: 'Nexus 93180',
    column: 1,
    ports: [
      { id: 'a11', label: 'Eth1/11' },
      { id: 'a12', label: 'Eth1/12' },
    ],
  },
];

const LINKS: NaifWiringLink[] = [
  { id: 'l1', from: 'p1', to: 'a11', status: 'success' },
  { id: 'l2', from: 'p2', to: 'a12', status: 'critical', label: 'PFC 3 ≠ 4' },
];

@Component({
  imports: [NaifWiring],
  template: `<naif-wiring
    [nodes]="nodes()"
    [links]="links()"
    [columns]="columns()"
    [navigable]="navigable()"
    [isolate]="isolate()"
    [unlinkedText]="unlinkedText()"
    [emptyText]="emptyText()"
    label="LLDP, 2 min ago"
    [(selected)]="selected"
    (portActivate)="lastPort = $event"
  />`,
})
class Host {
  nodes = signal<NaifWiringNode[]>(FABRIC);
  links = signal<NaifWiringLink[]>(LINKS);
  columns = signal<string[] | null>(['Nodes', 'Switches']);
  navigable = signal(false);
  isolate = signal(true);
  unlinkedText = signal<string | undefined>(undefined);
  emptyText = signal<string | undefined>(undefined);
  selected = signal<string | null>(null);
  lastPort: NaifWiringPortEvent | null = null;
}

function setup(patch: (h: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  patch(fixture.componentInstance);
  fixture.detectChanges();
  document.body.append(fixture.nativeElement);
  const el = (fixture.nativeElement as HTMLElement).querySelector('naif-wiring') as HTMLElement;
  const port = (id: string) =>
    [...el.querySelectorAll<HTMLElement>('[data-wiring-port]')].find(
      (n) => n.getAttribute('data-wiring-port') === id,
    )!;
  const key = (id: string, k: string) => {
    port(id).dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  };
  return { fixture, el, vm: fixture.componentInstance, port, key };
}

describe('NaifWiring', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('draws a card per device and a row per port, in column order', () => {
    const { el } = setup();
    const cols = el.querySelectorAll('.naif-wiring__col');
    expect(cols.length).toBe(2);
    expect(cols[0].getAttribute('aria-label')).toBe('Nodes');
    expect(cols[0].querySelector('.naif-wiring__nodelabel')?.textContent).toBe('HV-PRD-01');
    expect(cols[1].querySelectorAll('.naif-wiring__port').length).toBe(2);
    expect(el.querySelector('.naif-wiring__portmeta')?.textContent).toBe('25G · RDMA');
  });

  it('takes the columns from the cabling when no device declares one', () => {
    const { el } = setup((h) => {
      h.nodes.set([
        { id: 'spine', label: 'spine', ports: [{ id: 's1', label: 'Eth1' }] },
        { id: 'host', label: 'host', ports: [{ id: 'h1', label: 'NIC1' }] },
        {
          id: 'leaf',
          label: 'leaf',
          ports: [
            { id: 'f1', label: 'Eth1' },
            { id: 'f2', label: 'Eth49' },
          ],
        },
      ]);
      h.links.set([
        { id: 'a', from: 'h1', to: 'f1' },
        { id: 'b', from: 'f2', to: 's1' },
      ]);
      h.columns.set(null);
    });
    const labels = [...el.querySelectorAll('.naif-wiring__col')].map(
      (c) => c.querySelector('.naif-wiring__nodelabel')?.textContent,
    );
    expect(labels).toEqual(['host', 'leaf', 'spine']);
  });

  it('tells each port where its cable lands and how it is, or that it has none', () => {
    const { port, fixture, vm } = setup();
    expect(port('p2').querySelector('.naif-wiring__sr')?.textContent).toBe(
      '→ tor-a Eth1/12, critical — PFC 3 ≠ 4',
    );
    expect(port('p1').querySelector('.naif-wiring__sr')?.textContent).toBe('→ tor-a Eth1/11, ok');
    vm.links.set([LINKS[0]]);
    fixture.detectChanges();
    expect(port('a12').querySelector('.naif-wiring__sr')?.textContent).toBe('not wired');
    vm.unlinkedText.set('nothing heard from a switch');
    fixture.detectChanges();
    expect(port('a12').querySelector('.naif-wiring__sr')?.textContent).toBe(
      'nothing heard from a switch',
    );
  });

  it('an empty unlinkedText says nothing; unset keeps the words (K-73)', () => {
    const { port, fixture, vm } = setup((h) => h.links.set([LINKS[0]]));
    vm.unlinkedText.set('');
    fixture.detectChanges();
    expect(port('a12').querySelector('.naif-wiring__sr')?.textContent).toBe('');
    vm.unlinkedText.set(undefined);
    fixture.detectChanges();
    expect(port('a12').querySelector('.naif-wiring__sr')?.textContent).toBe('not wired');
  });

  it('an empty emptyText draws no empty state; unset says the words (K-73)', () => {
    const { el, fixture, vm } = setup((h) => h.nodes.set([]));
    expect(el.querySelector('naif-empty-state')?.textContent).toContain('No wiring to show.');
    vm.emptyText.set('');
    fixture.detectChanges();
    expect(el.querySelector('naif-empty-state')).toBeNull();
    expect(el.textContent?.trim()).toBe('');
  });

  it('neither draws nor announces a cable whose far end is not on the map', () => {
    const { port } = setup((h) => h.links.set([...LINKS, { id: 'x', from: 'a11', to: 'gone' }]));
    expect(port('a11').querySelector('.naif-wiring__sr')?.textContent).toBe(
      '→ HV-PRD-01 SLOT 3 Port 1, ok',
    );
  });

  it('is a group named by its shape and its words; the cables are hidden from assistive tech', () => {
    const { el } = setup();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe(
      'Wiring map: 2 devices, 4 ports, 2 links — LLDP, 2 min ago',
    );
    expect(el.querySelector('.naif-wiring__links')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('[title]')).toBeNull();
  });

  it('says so in the state’s place when there is nothing to draw', () => {
    const { el } = setup((h) => h.nodes.set([]));
    expect(el.querySelector('naif-empty-state')?.textContent).toContain('No wiring to show.');
  });

  it('keeps no tab stop unless navigable; then one, on the first port', () => {
    const read = setup();
    expect(read.el.querySelector('button')).toBeNull();
    document.body.replaceChildren();
    const { el, port } = setup((h) => h.navigable.set(true));
    const stops = [...el.querySelectorAll('[tabindex="0"]')];
    expect(stops).toEqual([port('p1')]);
    expect(port('p1').tagName).toBe('BUTTON');
  });

  it('a port with one cable picks it, and reports the port with it', () => {
    const { port, fixture, vm, el } = setup((h) => h.navigable.set(true));
    port('p2').click();
    fixture.detectChanges();
    expect(vm.selected()).toBe('l2');
    expect(vm.lastPort?.port.id).toBe('p2');
    expect(vm.lastPort?.links.map((l) => l.id)).toEqual(['l2']);
    expect(port('p2').classList).toContain('naif-wiring__port--on-end');
    expect(port('a12').classList).toContain('naif-wiring__port--on-start');
    expect(el.classList).toContain('naif-wiring--isolated');
    expect(el.getAttribute('data-on')).toBe('critical');
  });

  it('does not guess which cable a port with more than one is', () => {
    const { port, fixture, vm } = setup((h) => {
      h.navigable.set(true);
      h.links.set([...LINKS, { id: 'l3', from: 'p1', to: 'a12' }]);
    });
    port('p1').click();
    fixture.detectChanges();
    expect(vm.selected()).toBeNull();
    expect(vm.lastPort?.links.length).toBe(2);
  });

  it('isolates only while something drawn is picked, and only when asked', () => {
    const { el, fixture, vm } = setup();
    expect(el.classList).not.toContain('naif-wiring--isolated');
    vm.selected.set('nope');
    fixture.detectChanges();
    expect(el.classList).not.toContain('naif-wiring--isolated');
    vm.selected.set('l1');
    vm.isolate.set(false);
    fixture.detectChanges();
    expect(el.classList).not.toContain('naif-wiring--isolated');
  });

  it('→ follows the cable, ↓ walks the column, Home and End jump to its ends', () => {
    const { port, key } = setup((h) => h.navigable.set(true));
    port('p1').focus();
    key('p1', 'ArrowRight');
    expect(document.activeElement).toBe(port('a11'));
    key('a11', 'ArrowDown');
    expect(document.activeElement).toBe(port('a12'));
    key('a12', 'ArrowLeft');
    expect(document.activeElement).toBe(port('p2'));
    key('p2', 'Home');
    expect(document.activeElement).toBe(port('p1'));
    key('p1', 'End');
    expect(document.activeElement).toBe(port('p2'));
  });

  it('opens a port’s card on focus at once and on hover after a rest; Esc closes it', () => {
    vi.useFakeTimers();
    const detail = {
      rows: [{ label: 'MAC', value: '00:15:5d:01:02:03', mono: true }],
      note: 'LLDP',
    };
    const { el, port, fixture } = setup((h) => {
      h.navigable.set(true);
      h.nodes.set([
        { ...FABRIC[0], ports: [{ ...FABRIC[0].ports[0], detail }, FABRIC[0].ports[1]] },
        FABRIC[1],
      ]);
    });
    const card = () => el.querySelector('.naif-wiring__card') as HTMLElement;
    expect(port('p1').getAttribute('aria-describedby')).toBeTruthy();
    expect(el.querySelector(`#${port('p1').getAttribute('aria-describedby')}`)?.textContent).toBe(
      'MAC: 00:15:5d:01:02:03. LLDP',
    );
    expect(card().querySelector('.naif-wiring__cardhead')).toBeNull();
    port('p1').dispatchEvent(new Event('pointerenter'));
    fixture.detectChanges();
    expect(card().querySelector('.naif-wiring__cardhead')).toBeNull();
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(card().querySelector('.naif-wiring__cardhead')?.textContent).toBe('SLOT 3 Port 1');
    expect(card().querySelector('.naif-wiring__cardvalue--mono')).not.toBeNull();
    expect(card().getAttribute('aria-hidden')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(card().querySelector('.naif-wiring__cardhead')).toBeNull();
    port('p1').focus();
    fixture.detectChanges();
    expect(card().querySelector('.naif-wiring__cardhead')?.textContent).toBe('SLOT 3 Port 1');
  });
});
