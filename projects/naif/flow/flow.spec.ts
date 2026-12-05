import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifFlow, NaifFlowEdge, NaifFlowNode, NaifFlowNodeTemplate } from './flow';

const pair: NaifFlowNode[] = [
  { id: 'a', label: 'node01', role: 'ACTIVE', status: 'success' },
  { id: 'b', label: 'node02', role: 'STANDBY' },
];

function chain(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(NaifFlow);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('NaifFlow — a chain', () => {
  it('draws a box per end and a connector between each two', () => {
    const { el } = chain({ nodes: [...pair, { id: 'c', label: 'node03' }] });
    expect(el.querySelectorAll('.naif-flow__node').length).toBe(3);
    expect(el.querySelectorAll('.naif-flow__conn').length).toBe(2);
    expect(el.querySelector('.naif-flow__node')?.getAttribute('data-status')).toBe('success');
  });

  it('is an image named by its path, live or not, and its words', () => {
    const { el } = chain({ nodes: pair, live: true, label: 'replication · 0 lag' });
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('Flow node01 → node02, live (replication · 0 lag)');
    expect(el.querySelector('.naif-flow__caption')?.textContent).toBe('replication · 0 lag');
  });

  it('runs the stroke along the connector only when live and connected', () => {
    expect(chain({ nodes: pair }).el.querySelector('.naif-flow__beat')).toBeNull();
    const live = chain({ nodes: pair, live: true }).el;
    expect(live.querySelector('.naif-flow__beat')).not.toBeNull();
    expect(live.classList).toContain('naif-flow--live');
  });

  it('a lone end has no connection, and says so', () => {
    const { el } = chain({ nodes: [pair[0]], live: true });
    expect(el.querySelector('.naif-flow__conn')).toBeNull();
    expect(el.querySelector('.naif-flow__beat')).toBeNull();
    expect(el.querySelector('.naif-flow__caption')?.textContent).toBe('No connection');
    expect(el.getAttribute('aria-label')).toBe('node01, no connection');
  });

  it('points the way the traffic goes', () => {
    const fwd = chain({ nodes: pair }).el;
    expect(fwd.querySelectorAll('.naif-flow__arrow--fwd').length).toBe(1);
    expect(fwd.querySelector('.naif-flow__arrow--rev')).toBeNull();
    const both = chain({ nodes: pair, direction: 'both' }).el;
    expect(both.querySelectorAll('.naif-flow__arrow').length).toBe(2);
    expect(both.getAttribute('aria-label')).toBe('Flow node01 ↔ node02');
    const status = chain({ nodes: pair, status: 'critical' }).el;
    expect(status.getAttribute('data-status')).toBe('critical');
  });
});

@Component({
  imports: [NaifFlow, NaifFlowNodeTemplate],
  template: `<naif-flow
    layout="fan-out"
    [nodes]="nodes()"
    [edges]="edges()"
    [columns]="columns()"
    [navigable]="navigable()"
    [(selected)]="selected"
    (nodeActivate)="activated.push($event.id)"
  >
    @if (template()) {
      <ng-template naifFlowNode let-node>
        <b class="own">{{ node.label }} · {{ node.data }}</b>
      </ng-template>
    }
  </naif-flow>`,
})
class Fan {
  nodes = signal<NaifFlowNode[]>([
    { id: 'p1', label: 'Port profile A', column: 0, icon: 'tag', data: 4 },
    { id: 'p2', label: 'Port profile B', column: 0 },
    { id: 'sw', label: 'mvs-01', column: 1, status: 'success', sublabel: '2 uplinks' },
    { id: 'u1', label: 'uplink-1', column: 2 },
    { id: 'u2', label: 'uplink-2', column: 2 },
  ]);
  edges = signal<NaifFlowEdge[]>([
    { from: 'p1', to: 'sw' },
    { from: 'p2', to: 'sw' },
    { from: 'sw', to: 'u1', label: 'LACP · 25G' },
    { from: 'sw', to: 'u2', label: 'LACP · 25G', status: 'warning' },
  ]);
  columns = signal<(string | { heading: string; emptyText?: string })[]>([
    'Port profiles',
    'Switch',
    'Uplinks',
  ]);
  navigable = signal(true);
  template = signal(false);
  selected = signal<string | null>(null);
  activated: string[] = [];
}

function fan(patch: (h: Fan) => void = () => undefined) {
  const fixture = TestBed.createComponent(Fan);
  patch(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.append(el);
  const box = (id: string) =>
    [...el.querySelectorAll<HTMLElement>('[data-flow-node]')].find(
      (n) => n.getAttribute('data-flow-node') === id,
    )!;
  const key = (id: string, k: string) => {
    box(id).dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  };
  const flow = el.querySelector('naif-flow') as HTMLElement;
  return { fixture, el, flow, host: fixture.componentInstance, box, key };
}

describe('NaifFlow — a fan-out', () => {
  afterEach(() => document.body.replaceChildren());

  it('lays the nodes out in named columns, each a list', () => {
    const { el } = fan();
    const cols = el.querySelectorAll('.naif-flow__col');
    expect(cols.length).toBe(3);
    expect(cols[0].getAttribute('role')).toBe('group');
    expect(cols[0].getAttribute('aria-label')).toBe('Port profiles');
    expect(cols[2].querySelectorAll('li').length).toBe(2);
    expect(el.querySelector('.naif-flow__edges')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('naif-flow')?.getAttribute('role')).toBeNull();
  });

  it('draws each node from the template, with its data', () => {
    const { el } = fan((h) => h.template.set(true));
    expect(el.querySelector('.own')?.textContent).toBe('Port profile A · 4');
  });

  it('a tree takes its columns from the depth', () => {
    const flow = TestBed.createComponent(NaifFlow);
    flow.componentRef.setInput('layout', 'tree');
    flow.componentRef.setInput('nodes', [
      { id: 'r', label: 'root' },
      { id: 'c1', label: 'child 1' },
      { id: 'g', label: 'grandchild' },
      { id: 'c2', label: 'child 2' },
    ]);
    flow.componentRef.setInput('edges', [
      { from: 'r', to: 'c1' },
      { from: 'r', to: 'c2' },
      { from: 'c1', to: 'g' },
    ]);
    flow.detectChanges();
    const cols = (flow.nativeElement as HTMLElement).querySelectorAll('.naif-flow__col');
    expect(cols.length).toBe(3);
    expect(cols[1].textContent).toContain('child 1');
    expect(cols[1].textContent).toContain('child 2');
    expect(cols[2].textContent).toContain('grandchild');
  });

  it('draws a declared column with its note when nothing lands in it', () => {
    const { el } = fan((h) => {
      h.nodes.set([{ id: 'a', label: 'hv-01', column: 0 }]);
      h.edges.set([]);
      h.columns.set(['Host', { heading: 'Lands on', emptyText: 'No other member' }]);
    });
    const cols = el.querySelectorAll('.naif-flow__col');
    expect(cols.length).toBe(2);
    expect(cols[1].querySelector('.naif-flow__colempty')?.textContent).toBe('No other member');
  });

  it('a node that is the finding fills its box; its state is a dot', () => {
    const { box, host, fixture } = fan();
    expect(box('sw').getAttribute('data-status')).toBe('success');
    expect(box('sw').querySelector('.naif-flow__dot')).not.toBeNull();
    expect(box('p2').querySelector('.naif-flow__dot')).toBeNull();
    host.nodes.update((n) => n.map((x) => (x.id === 'sw' ? { ...x, emphasis: 'surface' } : x)));
    fixture.detectChanges();
    expect(box('sw').classList).toContain('naif-flow__box--surface');
  });

  it('says where each node leads, with the words on its lines', () => {
    const { box } = fan();
    const said = box('sw').querySelector('.naif-flow__sr')!.textContent;
    expect(said).toBe('→ uplink-1 (LACP · 25G), uplink-2 (LACP · 25G)');
    expect(box('p1').querySelector('.naif-flow__sr')!.textContent).toBe('→ mvs-01');
  });
});

describe('NaifFlow — a navigable topology', () => {
  afterEach(() => document.body.replaceChildren());

  it('is one tab stop of native buttons', () => {
    const { el, box } = fan();
    const stops = [...el.querySelectorAll('[data-flow-node]')].filter(
      (n) => n.getAttribute('tabindex') === '0',
    );
    expect(stops).toEqual([box('p1')]);
    expect(box('p1').tagName).toBe('BUTTON');
    expect(box('sw').getAttribute('tabindex')).toBe('-1');
  });

  it('the arrows follow the edges and move within a column', () => {
    const { box, key } = fan();
    box('p1').focus();
    key('p1', 'ArrowRight');
    expect(document.activeElement).toBe(box('sw'));
    key('sw', 'ArrowRight');
    expect(document.activeElement).toBe(box('u1'));
    key('u1', 'ArrowDown');
    expect(document.activeElement).toBe(box('u2'));
    key('u2', 'Home');
    expect(document.activeElement).toBe(box('u1'));
    key('u1', 'ArrowLeft');
    expect(document.activeElement).toBe(box('sw'));
    expect(box('sw').getAttribute('tabindex')).toBe('0');
    expect(box('p1').getAttribute('tabindex')).toBe('-1');
  });

  it('picking a node isolates its path; picking it again gives the whole back', () => {
    const { flow, box, host, fixture } = fan();
    box('sw').click();
    fixture.detectChanges();
    expect(host.selected()).toBe('sw');
    expect(host.activated).toEqual(['sw']);
    expect(box('sw').getAttribute('aria-pressed')).toBe('true');
    expect(box('sw').classList).toContain('naif-flow__box--picked');
    expect(box('u1').classList).toContain('naif-flow__box--on');
    expect(box('p1').classList).toContain('naif-flow__box--on');
    expect(flow.classList).toContain('naif-flow--isolated');
    box('sw').click();
    fixture.detectChanges();
    expect(host.selected()).toBeNull();
    expect(flow.classList).not.toContain('naif-flow--isolated');
  });

  it('a selection can come from outside', () => {
    const { box, host, fixture } = fan();
    host.selected.set('u2');
    fixture.detectChanges();
    expect(box('u2').classList).toContain('naif-flow__box--picked');
    expect(box('sw').classList).toContain('naif-flow__box--on');
    expect(box('p1').classList).not.toContain('naif-flow__box--on');
  });

  it('read-only: no buttons, no tab stop, nothing picked', () => {
    const { el, box, host, fixture } = fan((h) => h.navigable.set(false));
    expect(el.querySelector('button')).toBeNull();
    expect(box('p1').hasAttribute('tabindex')).toBe(false);
    box('p1').click();
    fixture.detectChanges();
    expect(host.selected()).toBeNull();
  });
});

describe('NaifFlow — the measured lines', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('routes each edge square, from the facing sides, with ticks where a side is shared', async () => {
    const at: Record<string, [number, number, number, number]> = {
      p1: [0, 0, 120, 40],
      p2: [0, 60, 120, 40],
      sw: [200, 30, 120, 40],
      u1: [400, 0, 120, 40],
      u2: [400, 60, 120, 40],
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const id = this.getAttribute('data-flow-node');
      const [x, y, w, h] = id && at[id] ? at[id] : [0, 0, 520, 100];
      return { x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h } as DOMRect;
    });
    const { el, fixture } = fan((h) => {
      h.columns.set([]);
      h.edges.update((e) => e.map((x) => ({ ...x, label: undefined })));
    });
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 30));
    fixture.detectChanges();
    const paths = [...el.querySelectorAll('.naif-flow__edge')].map((p) => p.getAttribute('d')!);
    expect(paths.length).toBe(4);
    for (const d of paths) expect(d, 'square turns, no curve').not.toMatch(/[QC]/);
    expect(paths[0].startsWith('M 120 20')).toBe(true);
    expect(paths[2]).toMatch(/L 400 20$/);
    expect(el.querySelector('.naif-flow__edge--warning')).not.toBeNull();
    expect(el.querySelectorAll('.naif-flow__anchor').length).toBe(4);
  });
});
