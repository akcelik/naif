import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifProblem } from '@akcelik/naif/empty-state';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifShellNav, NaifShell, NaifShellMain } from '@akcelik/naif/shell';
import { NaifDropdown, NaifDropdownItem } from '@akcelik/naif/dropdown';
import { NaifTree } from './tree';
import { NaifTreeRowAction, NaifTreeRowMenu } from './tree-slots';
import { NaifTreeId, NaifTreeNodeData, defaultStateWords } from './tree-model';
import { NaifTreePanel } from './tree-panel';
import { NAIF_TREE_TEXT, NAIF_TREE_TEXT_EN, NaifTreeText, provideNaifTreeText } from './tree-text';

const N = (
  id: string,
  kind: string,
  over: Partial<NaifTreeNodeData> = {},
  children?: NaifTreeNodeData[],
): NaifTreeNodeData => ({ id, kind, label: id, ...over, ...(children ? { children } : {}) });

const TREE: NaifTreeNodeData[] = [
  N('DC1', 'datacenter', { count: 573 }, [N('DC1.Prd.CL.01', 'cluster')]),
  N('DC2', 'datacenter', {}, [
    N('DC2.Prd.CL.01', 'cluster', { status: 'warning', statusText: 'Memory 74%', count: 231 }, [
      N('HV-DC2-A01', 'host'),
    ]),
    N('DC2.TnD.CL.01', 'cluster', { status: 'critical', statusText: 'Degraded' }, [
      N('Nodes', 'group', { count: 3 }, [
        N('HV-DC2-N02', 'host', { count: 1039 }, [
          N('CBS-APP-02', 'vm'),
          N('BATCH-NGT-07', 'vm', { power: 'off' }),
        ]),
        N('HV-DC2-N03', 'host', { count: 1 }, [N('SQL-PRD-01', 'vm', { status: 'warning' })]),
        N('HV-DC2-N05', 'host', { status: 'unknown' }),
      ]),
      N('Storage', 'group', {}, [
        N('DC2.TnD.VG.01', 'vg', {}, [N('DC2.CSV.Prd.Int.T01.L001', 'csv')]),
      ]),
      N('Networks', 'group', {}, [N('VS-Prod', 'vswitch', { meta: 'VLAN 210' })]),
    ]),
  ]),
];

@Component({
  imports: [NaifTree],
  template: `<naif-tree
    ariaLabel="Hosts and clusters"
    [nodes]="nodes()"
    [(expandedIds)]="expanded"
    [(selectedId)]="selected"
    [(filter)]="filter"
    [rowState]="rowState()"
    [problem]="problem()"
    (retry)="retried = retried + 1"
    (loadChildren)="loads.push($event.id!)"
    (nodeActivate)="chosen.push($event.id!)"
  />`,
})
class Host {
  nodes = signal<readonly NaifTreeNodeData[]>(TREE);
  expanded = signal<string[] | null>(['DC2', 'DC2.TnD.CL.01']);
  selected = signal<NaifTreeId | null>(null);
  filter = signal('');
  rowState = signal<((n: NaifTreeNodeData) => string | null) | null>(null);
  problem = signal<NaifProblem | null>(null);
  retried = 0;
  loads: NaifTreeId[] = [];
  chosen: string[] = [];
  readonly tree = viewChild.required(NaifTree);
}

/** A tree whose read fails, on a page that never listens to (retry) (K-73). */
@Component({
  imports: [NaifTree],
  template: `<naif-tree ariaLabel="Hosts and clusters" [nodes]="nodes()" [problem]="problem()" />`,
})
class Unheard {
  nodes = signal<readonly NaifTreeNodeData[]>([]);
  problem = signal<NaifProblem | null>({ kind: 'error', source: 'VMM', errorKind: 'HTTP 503' });
}

function setup(init: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  fixture.detectChanges();
  TestBed.tick();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const tree = () => el.querySelector<HTMLElement>('[role="tree"]');
  const items = () => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const names = () => items().map((i) => i.querySelector('.naif-tree__name')!.textContent!.trim());
  const item = (name: string) =>
    items().find((i) => i.querySelector('.naif-tree__name')!.textContent!.trim() === name)!;
  const key = (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    tree()!.dispatchEvent(event);
    render();
    return event;
  };
  const active = () => {
    const id = tree()?.getAttribute('aria-activedescendant');
    return id
      ? el.querySelector(`#${id}`)?.querySelector('.naif-tree__name')?.textContent?.trim()
      : null;
  };
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    render,
    tree,
    items,
    names,
    item,
    key,
    active,
  };
}

/** A tree whose objects have a menu (D-5). */
@Component({
  imports: [NaifTree, NaifTreeRowAction, NaifTreeRowMenu, NaifDropdown, NaifDropdownItem],
  template: `<button id="before">Before</button>
    <naif-tree ariaLabel="Hosts and clusters" [nodes]="nodes" [(expandedIds)]="expanded">
      <ng-template naifTreeRowAction let-node>
        <naif-dropdown naifTreeRowMenu [title]="node.label">
          <button naifDropdownItem (click)="ran.push('migrate ' + node.id)">Migrate</button>
        </naif-dropdown>
      </ng-template>
    </naif-tree>`,
})
class WithMenu {
  nodes = TREE;
  expanded = signal<string[] | null>(['DC2']);
  ran: string[] = [];
}

const click = (target: Element, type: 'click' | 'dblclick' = 'click') => {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
};

describe('NaifTree', () => {
  describe('ARIA (spec §14, mandatory)', () => {
    it('is one tree of flat treeitems, named, with level, set size, position and selection', () => {
      const { tree, items, names } = setup();
      expect(tree()?.getAttribute('aria-label')).toBe('Hosts and clusters');
      expect(tree()?.tabIndex, 'the focus stays on the tree').toBe(0);
      expect(names()).toEqual([
        'DC1',
        'DC2',
        'DC2.Prd.CL.01',
        'DC2.TnD.CL.01',
        'Nodes',
        'Storage',
        'Networks',
      ]);
      const nodes = items()[4];
      expect(nodes.getAttribute('aria-level')).toBe('3');
      expect(nodes.getAttribute('aria-setsize')).toBe('3');
      expect(nodes.getAttribute('aria-posinset')).toBe('1');
      expect(nodes.getAttribute('aria-selected')).toBe('false');
      expect(nodes.getAttribute('aria-expanded')).toBe('false');
      expect(items()[1].getAttribute('aria-expanded')).toBe('true');
      expect(
        items().every((i) => !i.hasAttribute('tabindex')),
        'rows are not tab stops: the tree is, and names its row',
      ).toBe(true);
    });

    it('leaves aria-expanded off a leaf, and gives each row a stable id', () => {
      const { render, items, item, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Networks']);
      render();
      expect(item('VS-Prod').hasAttribute('aria-expanded')).toBe(false);
      const id = item('DC2').id;
      expect(id).toMatch(/^naif-tree-\d+-\d+$/);
      host.nodes.set(structuredClone(TREE));
      render();
      expect(item('DC2').id, 'new data, same object: the same id').toBe(id);
      expect(new Set(items().map((i) => i.id)).size).toBe(items().length);
    });

    it('tells the active row with aria-activedescendant once focused: the selected row, else the first', () => {
      const { tree, render, active, host } = setup((h) => h.selected.set('DC2.Prd.CL.01'));
      expect(tree()?.hasAttribute('aria-activedescendant')).toBe(false);
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      expect(active()).toBe('DC2.Prd.CL.01');
      host.selected.set(null);
      render();
      expect(active(), 'the active row stays where it is').toBe('DC2.Prd.CL.01');
    });
  });

  describe('row anatomy', () => {
    it('draws the joining lines column by column (the §14 algorithm)', () => {
      const { render, item, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Storage', 'DC2.TnD.VG.01']);
      render();
      const cols = (name: string) =>
        [...item(name).querySelectorAll('.naif-tree__guide')].map((g) =>
          [...g.classList]
            .filter((c) => c !== 'naif-tree__guide')
            .map((c) => c.slice(18))
            .join('+'),
        );
      expect(cols('DC2'), 'a root has none').toEqual([]);
      expect(cols('DC2.Prd.CL.01')).toEqual(['tee']);
      expect(cols('DC2.TnD.CL.01')).toEqual(['elbow']);
      expect(cols('Storage')).toEqual(['empty', 'tee']);
      expect(cols('DC2.TnD.VG.01')).toEqual(['empty', 'vertical', 'elbow']);
      expect(cols('DC2.CSV.Prd.Int.T01.L001'), "a leaf's turn runs past the empty arrow").toEqual([
        'empty',
        'vertical',
        'empty',
        'elbow+leaf',
      ]);
    });

    it('has an arrow on a branch and an empty arrow area on a leaf; a glyph but on a group', () => {
      const { render, item, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Networks']);
      render();
      expect(item('DC2').querySelector('.naif-tree__twist naif-icon')).not.toBeNull();
      expect(item('VS-Prod').querySelector('.naif-tree__twist')?.children.length).toBe(0);
      expect(item('VS-Prod').querySelector('.naif-tree__glyph')).not.toBeNull();
      const group = item('Networks');
      expect(group.querySelector('.naif-tree__glyph'), 'a group is a label').toBeNull();
      expect(group.classList).toContain('naif-tree__row--group');
      expect(group.querySelector('.naif-tree__name')?.getAttribute('lang')).toBe('en');
    });

    it('sets the names of the mono kinds in mono, hosts by default', () => {
      const { render, item, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Nodes']);
      render();
      expect(item('HV-DC2-N02').querySelector('.naif-tree__name--mono')).not.toBeNull();
      expect(item('Nodes').querySelector('.naif-tree__name--mono')).toBeNull();
    });
  });

  describe('signals', () => {
    it('shows an own state as a filled dot, said after the name', () => {
      const { item } = setup();
      const row = item('DC2.TnD.CL.01');
      const dot = row.querySelector('.naif-tree__dot')!;
      expect(dot.classList).toContain('naif-tree__dot--critical');
      expect(dot.classList).not.toContain('naif-tree__dot--ring');
      expect(row.querySelector('.naif-tree__sr')?.textContent).toBe(', Degraded');
    });

    it('rolls trouble up to a closed branch as a ring — and drops it once open', () => {
      const { item, render, host } = setup();
      const nodes = item('Nodes');
      const ring = nodes.querySelector('.naif-tree__dot')!;
      expect(ring.classList).toContain('naif-tree__dot--ring');
      expect(ring.classList, 'the worst below: a watch VM, an unknown host → watch').toContain(
        'naif-tree__dot--warning',
      );
      expect(
        nodes.querySelector('.naif-tree__sr')?.textContent,
        'how many inside, then its count',
      ).toBe(', 1 issue inside, watch, 3');
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Nodes']);
      render();
      expect(item('Nodes').querySelector('.naif-tree__dot'), 'open: the rows say it').toBeNull();
      expect(
        item('HV-DC2-N05').querySelector('.naif-tree__dot--unknown'),
        'unknown: dashed',
      ).not.toBeNull();
      expect(item('HV-DC2-N05').querySelector('.naif-tree__sr')?.textContent).toBe(', Unknown');
    });

    it('a closed branch keeps its own state and still says what worse is under it (D-1)', () => {
      const { item } = setup((h) =>
        h.nodes.set([
          {
            id: 'N03',
            kind: 'host',
            label: 'HV-DC2-N03',
            status: 'warning',
            statusText: 'Memory 74%',
            children: [{ id: 'SQL', kind: 'vm', label: 'SQL-PRD-01', status: 'critical' }],
          },
          {
            id: 'N04',
            kind: 'host',
            label: 'HV-DC2-N04',
            status: 'critical',
            children: [{ id: 'WEB', kind: 'vm', label: 'WEB-01', status: 'warning' }],
          },
        ]),
      );
      const host = item('HV-DC2-N03');
      const dots = [...host.querySelectorAll('.naif-tree__dot')];
      const own = (d: Element) => [...d.classList].filter((c) => c.startsWith('naif-tree__'));
      expect(dots.map((d) => own(d).join(' '))).toEqual([
        'naif-tree__dot naif-tree__dot--warning',
        'naif-tree__dot naif-tree__dot--critical naif-tree__dot--ring',
      ]);
      expect(host.querySelector('.naif-tree__sr')?.textContent).toBe(
        ', Memory 74%, 1 issue inside, critical',
      );
      expect(host.querySelector('.naif-tree__issues')?.textContent, 'beside the ring').toBe('1');
      const worse = item('HV-DC2-N04');
      expect(
        worse.querySelectorAll('.naif-tree__dot'),
        'nothing worse below: its own dot',
      ).toHaveLength(1);
      expect(worse.querySelector('.naif-tree__sr')?.textContent).toBe(', Critical');
    });

    it('a closed branch whose objects are unknown says so: a dashed ring, never healthy', () => {
      const { item } = setup((h) =>
        h.nodes.set([
          {
            id: 'CL',
            kind: 'cluster',
            label: 'CL',
            children: [
              { id: 'H1', kind: 'host', label: 'H1', status: 'unknown' },
              { id: 'H2', kind: 'host', label: 'H2', status: 'unknown' },
            ],
          },
        ]),
      );
      const dot = item('CL').querySelector('.naif-tree__dot');
      expect(dot?.classList).toContain('naif-tree__dot--unknown');
      expect(item('CL').querySelector('.naif-tree__sr')?.textContent).toBe(', 2 unknown inside');
    });

    it('says how many are in trouble, or not known, under a closed branch', () => {
      const { item } = setup((h) =>
        h.nodes.set([
          N('CL', 'cluster', {}, [
            N('H1', 'host', { status: 'warning' }),
            N('H2', 'host', {}, [
              N('VM1', 'vm', { status: 'critical' }),
              N('VM2', 'vm', { status: 'warning' }),
              N('VM3', 'vm', { status: 'unknown' }),
            ]),
          ]),
          N('ONE', 'host', {}, [N('VM4', 'vm', { status: 'unknown' })]),
          N('LAZY', 'host', { hasChildren: true, rollup: { critical: 2, warning: 1 } }),
          N('BOTH', 'host', { rollup: { warning: 2 } }, [N('VM5', 'vm', { status: 'warning' })]),
          N('BLIND', 'host', { hasChildren: true, rollup: { unknown: 4 } }),
        ]),
      );
      const said = (name: string) => item(name).querySelector('.naif-tree__sr')?.textContent;
      expect(said('CL'), 'every one below, at any depth; unknown is not trouble').toBe(
        ', 3 issues inside, the worst critical',
      );
      expect(said('ONE'), 'one').toBe(', 1 unknown inside');
      expect(said('LAZY'), 'the rollup’s numbers, watch and critical together').toBe(
        ', 3 issues inside, the worst critical',
      );
      expect(said('BOTH'), 'a rollup and the children tell of the same objects').toBe(
        ', 2 issues inside, the worst watch',
      );
      expect(said('BLIND')).toBe(', 4 unknown inside');
      // The same numbers drawn beside the ring, plain (K-72); not for unknowns.
      const drawn = (name: string) =>
        item(name).querySelector('.naif-tree__issues')?.textContent ?? null;
      expect(['CL', 'ONE', 'LAZY', 'BOTH', 'BLIND'].map(drawn)).toEqual([
        '3',
        null,
        '3',
        '2',
        null,
      ]);
      const number = item('CL').querySelector('.naif-tree__issues')!;
      expect(number.previousElementSibling?.classList, 'right after its ring').toContain(
        'naif-tree__dot--ring',
      );
      expect(
        number.closest('[aria-hidden="true"]'),
        'said once, by the words above',
      ).not.toBeNull();
    });

    it('says meta, tag and count after the states, in the order they are drawn', () => {
      const { item, render, host } = setup((h) =>
        h.nodes.set([
          N(
            'HV-01',
            'host',
            {
              status: 'warning',
              statusText: 'Memory 74%',
              meta: 'Gen 2',
              tag: { label: 'Reboot required', status: 'warning' },
              count: 1039,
            },
            [N('VM-1', 'vm', { status: 'critical' })],
          ),
        ]),
      );
      const row = () => item('HV-01');
      expect(row().querySelector('.naif-tree__signal')?.getAttribute('aria-hidden')).toBe('true');
      expect(row().querySelector('.naif-tree__sr')?.textContent).toBe(
        ', Memory 74%, 1 issue inside, critical, Gen 2, Reboot required, 1,039',
      );
      host.expanded.set(['HV-01']);
      render();
      expect(
        row().querySelector('.naif-tree__sr')?.textContent,
        'open: no count, nothing inside to say',
      ).toBe(', Memory 74%, Gen 2, Reboot required');
    });

    it('says each word once: a tag that repeats a state is not said again', () => {
      const { item } = setup((h) =>
        h.nodes.set([
          N('VM-1', 'vm', { status: 'warning', tag: { label: 'Watch', status: 'warning' } }),
          N('VM-2', 'vm', { power: 'off', meta: 'off' }),
        ]),
      );
      expect(item('VM-1').querySelector('.naif-tree__sr')?.textContent).toBe(', Watch');
      expect(item('VM-2').querySelector('.naif-tree__sr')?.textContent).toBe(', Off');
    });

    it('says the states in UIStruct’s order: reach, mode, power, then its state', () => {
      const { item } = setup((h) =>
        h.nodes.set([
          N('VM-1', 'vm', { power: 'off', reach: 'unreachable' }),
          N('HV-01', 'host', {
            health: 'warning',
            power: 'suspended',
            mode: 'maintenance',
            reach: 'stale',
          }),
        ]),
      );
      expect(item('VM-1').querySelector('.naif-tree__sr')?.textContent).toBe(
        ', Not reachable, Off',
      );
      expect(item('HV-01').querySelector('.naif-tree__sr')?.textContent).toBe(
        ', Not current, In maintenance, Suspended, Watch',
      );
    });

    it('shows the count only while the branch is closed, as a number of the locale', () => {
      const { item, render, host } = setup();
      expect(item('DC1').querySelector('.naif-tree__count')?.textContent).toBe('573');
      expect(item('DC2.Prd.CL.01').querySelector('.naif-tree__count')?.textContent).toBe('231');
      host.expanded.set(['DC1', 'DC2', 'DC2.TnD.CL.01', 'Nodes']);
      render();
      expect(item('DC1').querySelector('.naif-tree__count')).toBeNull();
      expect(item('HV-DC2-N02').querySelector('.naif-tree__count')?.textContent).toBe('1,039');
    });

    it("steps an off VM's name back and says so", () => {
      const { item, render, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Nodes', 'HV-DC2-N02']);
      render();
      const off = item('BATCH-NGT-07');
      expect(off.classList).toContain('naif-tree__row--off');
      expect(off.querySelector('.naif-tree__sr')?.textContent).toBe(', Off');
    });

    it('shows meta on the right, always, and says it', () => {
      const { item, render, host } = setup();
      host.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Networks']);
      render();
      expect(item('VS-Prod').querySelector('.naif-tree__meta')?.textContent).toBe('VLAN 210');
      expect(item('VS-Prod').querySelector('.naif-tree__sr')?.textContent).toBe(', VLAN 210');
    });
  });

  describe('pointer', () => {
    it('selects on a click, even the selected one again', () => {
      const { item, render, host } = setup();
      click(item('DC2.Prd.CL.01').querySelector('.naif-tree__name')!);
      render();
      expect(host.selected()).toBe('DC2.Prd.CL.01');
      expect(item('DC2.Prd.CL.01').getAttribute('aria-selected')).toBe('true');
      expect(item('DC2.Prd.CL.01').classList).toContain('naif-tree__row--selected');
      click(item('DC2.Prd.CL.01'));
      expect(host.chosen).toEqual(['DC2.Prd.CL.01', 'DC2.Prd.CL.01']);
    });

    it('opens and closes on the arrow without selecting; a double click toggles too', () => {
      const { item, names, render, host } = setup();
      click(item('DC1').querySelector('.naif-tree__twist')!);
      render();
      expect(host.expanded()!.includes('DC1')).toBe(true);
      expect(names()).toContain('DC1.Prd.CL.01');
      expect(host.selected()).toBeNull();
      click(item('DC2.Prd.CL.01'), 'dblclick');
      render();
      expect(host.expanded()!.includes('DC2.Prd.CL.01')).toBe(true);
    });

    it('opens a group on a click: a label is never selected', () => {
      const { item, render, host } = setup();
      click(item('Nodes'));
      render();
      expect(host.expanded()!.includes('Nodes')).toBe(true);
      expect(host.selected()).toBeNull();
      expect(host.chosen).toEqual([]);
      expect(item('Nodes').getAttribute('aria-selected')).toBe('false');
    });
  });

  describe('keyboard (spec §14)', () => {
    it('a letter goes to the next row that begins with it; quick letters spell (R-35)', () => {
      let now = 1_000_000;
      const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
      const { tree, key, active, render } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      expect(active()).toBe('DC1');
      key('n');
      expect(active()).toBe('Nodes');
      key('n');
      expect(active(), 'the same letter again goes round').toBe('Networks');
      now += 600;
      key('d');
      key('c');
      key('2');
      key('.');
      key('t');
      expect(active(), 'quick letters spell a name').toBe('DC2.TnD.CL.01');
      clock.mockRestore();
    });

    it('PageDown and PageUp move a page of rows, and stop at the ends (R-35)', () => {
      const { tree, key, active, render } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('PageDown');
      expect(active(), 'an unmeasured tree pages by ten: the last of seven').toBe('Networks');
      key('PageUp');
      expect(active()).toBe('DC1');
    });

    it('↑ ↓ move between the visible rows, Home End to the ends', () => {
      const { tree, key, active, render } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      expect(active()).toBe('DC1');
      key('ArrowDown');
      expect(active()).toBe('DC2');
      key('ArrowDown');
      key('ArrowUp');
      expect(active()).toBe('DC2');
      key('End');
      expect(active()).toBe('Networks');
      const home = key('Home');
      expect(active()).toBe('DC1');
      expect(home.defaultPrevented).toBe(true);
    });

    it('a live update that deletes the active row hands the keyboard to its nearest ancestor', () => {
      const without = (nodes: readonly NaifTreeNodeData[], id: string): NaifTreeNodeData[] =>
        nodes
          .filter((n) => n.id !== id)
          .map((n) => (n.children ? { ...n, children: without(n.children, id) } : n));
      const { tree, key, active, render, host } = setup((h) => {
        h.expanded.set(['DC2', 'DC2.TnD.CL.01', 'Nodes', 'HV-DC2-N02']);
        h.selected.set('CBS-APP-02');
      });
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      expect(active()).toBe('CBS-APP-02');
      host.nodes.set(without(TREE, 'CBS-APP-02'));
      render();
      expect(active(), 'its host, not nothing').toBe('HV-DC2-N02');
      key('ArrowDown');
      expect(active(), 'and on from there, not from the top').toBe('BATCH-NGT-07');
    });

    it('→ opens, then steps into the first child; ← closes, then steps out to the parent', () => {
      const { tree, key, active, render, host } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('ArrowRight');
      expect(host.expanded()!.includes('DC1')).toBe(true);
      expect(active()).toBe('DC1');
      key('ArrowRight');
      expect(active()).toBe('DC1.Prd.CL.01');
      key('ArrowRight');
      expect(active(), 'a leaf: nothing').toBe('DC1.Prd.CL.01');
      key('ArrowLeft');
      expect(active()).toBe('DC1');
      key('ArrowLeft');
      expect(host.expanded()!.includes('DC1')).toBe(false);
      expect(active()).toBe('DC1');
    });

    it('Enter and Space select; on a group they open and close it', () => {
      const { tree, key, render, host } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('ArrowDown');
      key('ArrowDown');
      const enter = key('Enter');
      expect(host.selected()).toBe('DC2.Prd.CL.01');
      expect(enter.defaultPrevented).toBe(true);
      key('ArrowDown');
      key('ArrowDown');
      const space = key(' ');
      expect(host.expanded()!.includes('Nodes'), 'Nodes is a group').toBe(true);
      expect(host.selected()).toBe('DC2.Prd.CL.01');
      expect(space.defaultPrevented, 'the page does not scroll').toBe(true);
      expect(host.chosen).toEqual(['DC2.Prd.CL.01']);
    });

    it('hands the active row to its parent when a branch closes over it', () => {
      const { tree, key, active, render, host } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('End');
      key('ArrowUp');
      key('ArrowUp');
      expect(active()).toBe('Nodes');
      host.expanded.set(['DC2']);
      render();
      expect(active()).toBe('DC2.TnD.CL.01');
    });

    it('leaves keys with a modifier alone', () => {
      const { tree, render } = setup();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      tree()!.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('filter', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('waits 120 ms after the last key (mandatory)', () => {
      const { names, render, host } = setup();
      host.filter.set('app');
      render();
      vi.advanceTimersByTime(119);
      render();
      expect(names()).toContain('DC1');
      vi.advanceTimersByTime(1);
      render();
      expect(names()).toEqual(['DC2', 'DC2.TnD.CL.01', 'Nodes', 'HV-DC2-N02', 'CBS-APP-02']);
    });

    it('shows matches with their ancestors held open, the match in a <mark>, as text', () => {
      const { item, items, tree, key, active, render, host } = setup();
      host.filter.set('APP');
      render();
      vi.advanceTimersByTime(120);
      render();
      const vm = item('CBS-APP-02');
      expect(
        vm.querySelector('mark')?.textContent,
        'case-insensitive; the name keeps its case',
      ).toBe('APP');
      expect(
        items()
          .slice(0, 4)
          .every((i) => i.getAttribute('aria-expanded') === 'true'),
      ).toBe(true);
      // Ancestors cannot be closed while the filter holds them open.
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      expect(active(), 'with a filter the keyboard starts at the first match').toBe('DC2');
      key('ArrowLeft');
      expect(item('DC2').getAttribute('aria-expanded')).toBe('true');
      click(item('DC2').querySelector('.naif-tree__twist')!);
      render();
      expect(item('DC2').getAttribute('aria-expanded')).toBe('true');
    });

    it('treats the query as text, never markup', () => {
      const { el, render, host } = setup((h) => h.filter.set('<b>x</b>'));
      render();
      const none = el.querySelector('.naif-tree__none')!;
      expect(none.textContent).toContain('No objects match “<b>x</b>”.');
      expect(none.querySelector('b b'), 'no element was made of it').toBeNull();
      expect(host.filter()).toBe('<b>x</b>');
    });

    it('says when nothing matches, without a tree, and clears with a quiet button', () => {
      const { el, tree, names, render, host } = setup();
      host.filter.set('zzz');
      render();
      vi.advanceTimersByTime(120);
      render();
      expect(tree(), 'no empty tree for a screen reader').toBeNull();
      const button = el.querySelector<HTMLButtonElement>('.naif-tree__none button')!;
      expect(button.textContent?.trim()).toBe('Clear filter');
      expect(button.classList).toContain('naif-button--flat');
      button.click();
      render();
      expect(host.filter(), 'the filter is emptied: filterChange').toBe('');
      expect(names()).toContain('DC1');
    });

    it('clearing the filter keeps the node it found in view and active (R-36)', () => {
      const { names, render, host, tree, key, active } = setup((h) => h.expanded.set([]));
      host.filter.set('sql');
      render();
      vi.advanceTimersByTime(120);
      render();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('End');
      key('Enter');
      expect(host.selected()).toBe('SQL-PRD-01');
      host.filter.set('');
      render();
      expect(names(), 'its way is open').toContain('SQL-PRD-01');
      expect([...host.expanded()!].sort()).toEqual(
        ['DC2', 'DC2.TnD.CL.01', 'HV-DC2-N03', 'Nodes'].sort(),
      );
      expect(active(), 'the keyboard stays on it').toBe('SQL-PRD-01');
      key('ArrowUp');
      expect(active()).toBe('HV-DC2-N03');
    });

    it('clears at once when emptied from outside (Esc in the field)', () => {
      const { names, render, host } = setup((h) => h.filter.set('zzz'));
      render();
      host.filter.set('');
      render();
      expect(names()).toContain('DC1');
    });
  });

  it('forgets the dom ids of nodes that are gone, and never gives one twice (§6)', () => {
    const { host, render, items } = setup();
    const tree = host.tree() as unknown as { keyOf: Map<string, number> };
    const before = tree.keyOf.size;
    for (let round = 0; round < 5; round++) {
      host.nodes.set(Array.from({ length: 20 }, (_, i) => N(`R${round}-${i}`, 'host')));
      render();
    }
    expect(tree.keyOf.size, 'only the nodes there now').toBeLessThanOrEqual(Math.max(before, 20));
    const ids = items().map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe('a row’s menu (D-5)', () => {
    it('Shift+F10 opens the active object’s menu; its item runs for that object; Esc comes back', () => {
      const fixture = TestBed.createComponent(WithMenu);
      fixture.detectChanges();
      TestBed.tick();
      const el = fixture.nativeElement as HTMLElement;
      const tree = el.querySelector<HTMLElement>('[role="tree"]')!;
      const press = (key: string, init: KeyboardEventInit = {}) => {
        (document.activeElement ?? tree).dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
        );
        fixture.detectChanges();
        TestBed.tick();
      };
      tree.focus();
      tree.dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      press('ArrowDown');
      const row = el.querySelector<HTMLElement>('[role="treeitem"][data-naif-id="DC2"]')!;
      expect(row.getAttribute('aria-haspopup')).toBe('menu');
      const more = row.querySelector<HTMLButtonElement>('.naif-tree__more')!;
      expect(more.tabIndex, 'the pointer’s way in, never a tab stop').toBe(-1);
      press('F10', { shiftKey: true });
      const item = el.querySelector<HTMLElement>('[naifDropdownItem]')!;
      expect(document.activeElement, 'the menu took the focus').toBe(item);
      expect(el.querySelector('.naif-dropdown__panel')?.textContent).toContain('DC2');
      press('Escape');
      expect(document.activeElement, 'back on the tree').toBe(tree);
      press('ContextMenu');
      (document.activeElement as HTMLElement).click();
      fixture.detectChanges();
      expect(fixture.componentInstance.ran).toEqual(['migrate DC2']);
    });

    it('the ⋯ of a row opens its menu, for the pointer', () => {
      const fixture = TestBed.createComponent(WithMenu);
      fixture.detectChanges();
      TestBed.tick();
      const el = fixture.nativeElement as HTMLElement;
      const row = el.querySelector<HTMLElement>('[role="treeitem"][data-naif-id="DC1"]')!;
      row.querySelector<HTMLButtonElement>('.naif-tree__more')!.click();
      fixture.detectChanges();
      TestBed.tick();
      expect(el.querySelector('.naif-dropdown__panel')?.textContent).toContain('DC1');
      expect(
        el.querySelector('[aria-activedescendant]')?.getAttribute('aria-activedescendant'),
      ).toBe(row.id);
    });

    it('the right button opens the row’s menu where the pointer pressed (K-46)', () => {
      const fixture = TestBed.createComponent(WithMenu);
      fixture.detectChanges();
      TestBed.tick();
      const el = fixture.nativeElement as HTMLElement;
      const row = el.querySelector<HTMLElement>('[role="treeitem"][data-naif-id="DC1"]')!;
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 140,
        clientY: 90,
      });
      row.dispatchEvent(event);
      fixture.detectChanges();
      TestBed.tick();
      expect(event.defaultPrevented).toBe(true);
      const menu = el.querySelector<HTMLElement>('.naif-dropdown__panel')!;
      expect(menu.textContent).toContain('DC1');
      expect(menu.style.left).toBe('146px');
      expect(menu.style.top).toBe('96px');
    });
  });

  describe('a branch whose children come later (D-5)', () => {
    const LAZY: NaifTreeNodeData[] = [
      N('DC3', 'datacenter', {}, [N('DC3.Prd.CL.01', 'cluster', { hasChildren: true })]),
    ];

    it('is a branch; opening it asks for its children once, and says Loading… in their place', () => {
      const { item, items, render, host, tree, key, active } = setup((h) => {
        h.nodes.set(LAZY);
        h.expanded.set(['DC3']);
      });
      const cluster = item('DC3.Prd.CL.01');
      expect(cluster.getAttribute('aria-expanded'), 'a branch before it has children').toBe(
        'false',
      );
      click(cluster.querySelector('.naif-tree__twist')!);
      render();
      expect(host.loads).toEqual(['DC3.Prd.CL.01']);
      expect(item('DC3.Prd.CL.01').getAttribute('aria-busy')).toBe('true');
      const waiting = items()[2];
      expect(waiting.textContent).toContain('Loading…');
      expect(waiting.getAttribute('aria-level')).toBe('3');
      tree()!.dispatchEvent(new FocusEvent('focus'));
      render();
      key('End');
      key('Enter');
      expect(host.selected(), 'the waiting line is never chosen').toBeNull();
      expect(active()).toBe('Loading…');
      render();
      expect(host.loads, 'asked once').toHaveLength(1);

      host.nodes.set([
        N('DC3', 'datacenter', {}, [
          N('DC3.Prd.CL.01', 'cluster', { hasChildren: true }, [N('HV-DC3-N01', 'host')]),
        ]),
      ]);
      render();
      expect(items().map((i) => i.textContent?.trim())).toContain('HV-DC3-N01');
      expect(item('DC3.Prd.CL.01').getAttribute('aria-busy')).toBeNull();
    });
  });

  describe('a read that failed (R-29, R-7)', () => {
    it('offers Retry only to a page that listens to (retry) (K-73)', () => {
      const fixture = TestBed.createComponent(Unheard);
      const render = () => {
        fixture.detectChanges();
        TestBed.tick();
      };
      render();
      const el = fixture.nativeElement as HTMLElement;
      const words = () =>
        [...el.querySelectorAll('naif-empty-state button')].map((b) => b.textContent?.trim());
      expect(el.querySelector('naif-empty-state')?.classList).toContain('naif-empty-state--error');
      expect(words()).toEqual(['Copy details']);
      fixture.componentInstance.nodes.set(TREE);
      render();
      expect(el.querySelector('.naif-tree__problem naif-empty-state')?.classList).toContain(
        'naif-empty-state--stale',
      );
      expect(words()).toEqual([]);
    });

    it('with no objects, the error stands in the tree’s place', () => {
      const { el, host } = setup((h) => {
        h.nodes.set([]);
        h.problem.set({ kind: 'error', source: 'VMM', errorKind: 'HTTP 503' });
      });
      const state = el.querySelector('naif-empty-state')!;
      expect(state.classList).toContain('naif-empty-state--error');
      [...state.querySelectorAll('button')].find((b) => b.textContent?.includes('Retry'))!.click();
      expect(host.retried).toBe(1);
    });

    it('a refresh that failed: the tree stays with its marks as last known, "as of" above it (K-73)', () => {
      const asOf = new Date();
      asOf.setHours(11, 46, 0, 0);
      const { el, item } = setup((h) => h.problem.set({ kind: 'error', source: 'VMM', asOf }));
      const line = el.querySelector('.naif-tree__problem naif-empty-state')!;
      expect(line.classList).toContain('naif-empty-state--stale');
      expect(line.textContent).toContain('Data as of 11:46');
      const cluster = item('DC2.TnD.CL.01');
      expect(
        cluster.querySelector('.naif-tree__dot')?.classList,
        'an alarm from then is still an alarm',
      ).toContain('naif-tree__dot--critical');
      expect(cluster.querySelector('.naif-tree__sr')?.textContent).toBe(', Degraded');
      const nodes = item('Nodes');
      expect(nodes.querySelector('.naif-tree__dot--warning.naif-tree__dot--ring')).not.toBeNull();
      expect(
        nodes.querySelector('.naif-tree__issues')?.textContent,
        'the closed branch counts what was in trouble then',
      ).toBe('1');
    });
  });

  describe('reveal, collapse all, expand all', () => {
    it('reveal() opens the way to a node and makes it the active row', () => {
      const { host, render, active, names, tree } = setup((h) => h.expanded.set([]));
      expect(host.tree().reveal('SQL-PRD-01')).toBe(true);
      render();
      expect([...host.expanded()!].sort()).toEqual(['DC2', 'DC2.TnD.CL.01', 'HV-DC2-N03', 'Nodes']);
      expect(names()).toContain('SQL-PRD-01');
      expect(active()).toBe('SQL-PRD-01');
      expect(document.activeElement, 'no focus unless asked').not.toBe(tree());
      expect(host.tree().reveal('nowhere')).toBe(false);
    });

    it('reveal() clears a filter that hides the node, and can bring the focus', () => {
      vi.useFakeTimers();
      try {
        const { host, render, active, tree } = setup((h) => h.filter.set('app'));
        render();
        host.tree().reveal('VS-Prod', { focus: true });
        render();
        expect(host.filter()).toBe('');
        expect(active()).toBe('VS-Prod');
        expect(document.activeElement).toBe(tree());
      } finally {
        vi.useRealTimers();
      }
    });

    it('collapseAll() closes every branch; expandAll() opens them', () => {
      const { host, render, names } = setup();
      host.tree().expandAll();
      render();
      expect(names().length).toBe(18);
      host.tree().collapseAll();
      render();
      expect(names()).toEqual(['DC1', 'DC2']);
      expect(host.expanded()!.length).toBe(0);
    });
  });

  it('keeps selection, open branches and the active row when the data is refreshed', () => {
    const { host, render, tree, key, active, item } = setup((h) => h.selected.set('DC2.Prd.CL.01'));
    tree()!.dispatchEvent(new FocusEvent('focus'));
    render();
    key('ArrowDown');
    const refreshed = structuredClone(TREE) as NaifTreeNodeData[];
    (refreshed[1].children![0] as { count?: number }).count = 232;
    host.nodes.set(refreshed);
    render();
    expect(active()).toBe('DC2.TnD.CL.01');
    expect(item('DC2.Prd.CL.01').getAttribute('aria-selected')).toBe('true');
    expect(item('DC2.Prd.CL.01').querySelector('.naif-tree__count')?.textContent).toBe('232');
    expect(item('DC2').getAttribute('aria-expanded')).toBe('true');
  });

  it('fixes a row look for documentation with rowState', () => {
    const { item } = setup((h) => h.rowState.set((n) => (n.id === 'DC1' ? 'hover' : null)));
    expect(item('DC1').getAttribute('data-naif-state')).toBe('hover');
    expect(item('DC2').hasAttribute('data-naif-state')).toBe(false);
  });

  it('says a cut name whole in the Naif tooltip, a name that fits says nothing', () => {
    vi.useFakeTimers();
    try {
      const { item } = setup();
      const tips = TestBed.inject(NaifTooltips);
      const cut = item('DC2.TnD.CL.01').querySelector<HTMLElement>('.naif-tree__name')!;
      Object.defineProperty(cut, 'scrollWidth', { value: 200 });
      Object.defineProperty(cut, 'clientWidth', { value: 120 });
      cut.dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(tips.isShown).toBe(true);
      expect(tips.element?.textContent).toBe('DC2.TnD.CL.01');
      cut.dispatchEvent(new Event('pointerleave'));
      const fits = item('DC1').querySelector<HTMLElement>('.naif-tree__name')!;
      fits.dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(tips.isShown).toBe(false);
      expect(item('DC1').hasAttribute('title'), 'never a native title (K-13)').toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('virtualisation (mandatory)', () => {
    /** The reference's size: 6 clusters of 8 hosts, 27 VMs each — 1,296 VMs. */
    const big = (): NaifTreeNodeData[] =>
      Array.from({ length: 6 }, (_, c) =>
        N(`CL${c}`, 'cluster', {}, [
          N(
            `CL${c}-nodes`,
            'group',
            {},
            Array.from({ length: 8 }, (_, h) =>
              N(
                `H${c}-${h}`,
                'host',
                {},
                Array.from({ length: 27 }, (_, v) => N(`VM-${c}-${h}-${v}`, 'vm')),
              ),
            ),
          ),
        ]),
      );

    it('draws only the rows in view, and the active row wherever it is', async () => {
      const rects = vi
        .spyOn(Element.prototype, 'getClientRects')
        .mockReturnValue([{} as DOMRect] as unknown as DOMRectList);
      let sizerTop = 0;
      const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element,
      ) {
        const top = this.classList.contains('naif-tree__rows') ? sizerTop : 0;
        return {
          top,
          bottom: top,
          left: 0,
          right: 0,
          width: 0,
          height: 0,
          x: 0,
          y: top,
        } as DOMRect;
      });
      try {
        const { host, render, tree, items, key, active } = setup((h) => h.nodes.set(big()));
        host.tree().expandAll();
        render();
        Object.defineProperty(tree()!, 'clientHeight', { configurable: true, value: 300 });
        // A scroll anywhere measures the window again, on the next frame.
        document.dispatchEvent(new Event('scroll'));
        await new Promise((r) => setTimeout(r, 40));
        render();
        expect(items().length, '10 rows in view + 8 below, to a step of 4').toBe(20);
        expect(tree()!.querySelector<HTMLElement>('.naif-tree__rows')?.style.height).toBe(
          `${(6 + 6 + 48 + 1296) * 30}px`,
        );
        sizerTop = -3000;
        tree()!.dispatchEvent(new Event('scroll'));
        await new Promise((r) => setTimeout(r, 40));
        render();
        expect(items()[0].style.top, '100 rows up, less the overscan').toBe(`${92 * 30}px`);
        expect(items().length).toBe(28);
        tree()!.dispatchEvent(new FocusEvent('focus'));
        render();
        key('End');
        expect(active(), 'drawn though out of view: aria-activedescendant names it').toBe(
          'VM-5-7-26',
        );
        expect(items().length).toBe(29);
      } finally {
        rects.mockRestore();
        box.mockRestore();
      }
    });
  });

  it('speaks the app’s language (provideNaifTreeText)', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifTreeText({
          lang: 'tr',
          clearFilter: 'Filtreyi temizle',
          noMatch: (q) => ({ head: '', query: `“${q}”`, tail: ' ile eşleşen nesne yok.' }),
          issueInside: ', içeride sorun var',
        }),
      ],
    });
    const rows = setup();
    expect(
      rows.item('Nodes').querySelector('.naif-tree__sr')?.textContent,
      'its own word, given before there were counted words, as before',
    ).toBe(', içeride sorun var, 3');
    const { el } = setup((h) => h.filter.set('zzz'));
    const none = el.querySelector('.naif-tree__none')!;
    expect(none.textContent).toContain('“zzz” ile eşleşen nesne yok.');
    expect(none.querySelector('button')?.textContent?.trim()).toBe('Filtreyi temizle');
    expect(none.getAttribute('lang')).toBe('tr');
  });

  it('says the counted words an app gives, over its own word', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifTreeText({
          issueInside: ', içeride sorun var',
          issueInsideCount: (_count, n) => `, içeride ${n} sorun`,
          unknownInsideCount: (_count, n) => `, içeride ${n} bilinmeyen`,
        }),
      ],
    });
    const { item } = setup((h) =>
      h.nodes.set([N('CL', 'cluster', {}, [N('H1', 'host', { status: 'unknown' })])]),
    );
    expect(item('CL').querySelector('.naif-tree__sr')?.textContent).toBe(', içeride 1 bilinmeyen');
    expect(setup().item('Nodes').querySelector('.naif-tree__sr')?.textContent).toBe(
      ', içeride 1 sorun, 3',
    );
  });

  it('says how bad the worst inside is, in the tree’s word for it, as the ring shows it (K-77)', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifTreeText({ stateWords: { ...defaultStateWords, warning: 'Warning' } }),
      ],
    });
    const { item } = setup((h) =>
      h.nodes.set([
        N('CRIT', 'cluster', {}, [
          N('H1', 'host', { status: 'critical' }),
          N('H2', 'host', { status: 'warning' }),
        ]),
        N('WARN', 'cluster', {}, [N('H3', 'host', { status: 'warning' })]),
        N('SICK', 'host', { status: 'warning' }, [N('V1', 'vm', { status: 'critical' })]),
      ]),
    );
    const said = (name: string) => item(name).querySelector('.naif-tree__sr')?.textContent;
    expect(said('CRIT'), 'the ring critical').toBe(', 2 issues inside, the worst critical');
    expect(said('WARN'), 'the ring watch, in the app’s word').toBe(', 1 issue inside, warning');
    expect(said('SICK'), 'its own state, then what is worse inside').toBe(
      ', Warning, 1 issue inside, critical',
    );
  });

  it('says the old words where the app’s own words were written in full before the counted ones', () => {
    const before: NaifTreeText = { ...NAIF_TREE_TEXT_EN };
    delete before.issueInsideCount;
    delete before.unknownInsideCount;
    TestBed.configureTestingModule({ providers: [{ provide: NAIF_TREE_TEXT, useValue: before }] });
    expect(setup().item('Nodes').querySelector('.naif-tree__sr')?.textContent).toBe(
      ', issue inside, 3',
    );
  });
});

@Component({
  imports: [NaifTree, NaifTreePanel],
  template: `<naif-tree-panel title="Hosts & clusters" summary="2 datacenters" total="1,284 VMs">
    <naif-tree
      ariaLabel="Hosts and clusters"
      [nodes]="nodes"
      [(selectedId)]="selected"
      [(expandedIds)]="expanded"
      [(filter)]="filter"
    />
  </naif-tree-panel>`,
})
class PanelHost {
  nodes = TREE;
  selected = signal<NaifTreeId | null>('SQL-PRD-01');
  expanded = signal<string[] | null>(['DC1']);
  filter = signal('');
}

describe('NaifTreePanel', () => {
  function panel() {
    const fixture = TestBed.createComponent(PanelHost);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    const button = (label: string) =>
      el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    return { fixture, el, render, host: fixture.componentInstance, button };
  }

  it('is a sheet with a band head, a filter, the tree and a footer', () => {
    const { el } = panel();
    expect(el.querySelector('.naif-tree-panel__heading')?.textContent).toBe('Hosts & clusters');
    expect(el.querySelector('.naif-tree-panel__foot')?.textContent).toContain('2 datacenters');
    expect(el.querySelector('.naif-tree-panel__total')?.textContent).toBe('1,284 VMs');
    expect(el.querySelector('input[type="search"]')?.getAttribute('placeholder')).toBe(
      'Filter by name',
    );
    expect(el.querySelector('label')?.textContent?.trim()).toBe('Filter inventory');
    expect(el.querySelector('.naif-tree-panel__body [role="tree"]')).not.toBeNull();
  });

  it('reveals the selected object and brings the focus; collapses all', () => {
    const { el, render, host, button } = panel();
    button('Reveal selected object').click();
    render();
    expect(host.expanded()!.includes('HV-DC2-N03')).toBe(true);
    expect(document.activeElement).toBe(el.querySelector('[role="tree"]'));
    button('Collapse all').click();
    render();
    expect(host.expanded()!.length).toBe(0);
  });

  it('writes the tree’s filter from its field, and ↓ goes into the tree', () => {
    const { el, render, host } = panel();
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'sql';
    input.dispatchEvent(new Event('input'));
    render();
    expect(host.filter()).toBe('sql');
    const down = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el.querySelector('[role="tree"]'));
  });
});

@Component({
  imports: [NaifTree, NaifShellNav],
  template: `<nav
    naif-shell-nav
    title="Hosts & clusters"
    [(filter)]="filter"
    (collapseAll)="collapsed = collapsed + 1"
  >
    <naif-tree
      ariaLabel="Hosts and clusters"
      [nodes]="nodes"
      [(filter)]="filter"
      [(expandedIds)]="expanded"
    />
  </nav>`,
})
class NavHost {
  nodes = TREE;
  filter = signal('');
  expanded = signal<string[] | null>(['DC2', 'DC2.TnD.CL.01']);
  collapsed = 0;
}

/** The natural writing: a tree in the navigator, nothing bound between them (R-32). */
@Component({
  imports: [NaifShell, NaifShellNav, NaifShellMain, NaifTree],
  template: `<naif-shell storageKey="">
    <nav naif-shell-nav title="Hosts & clusters">
      <naif-tree ariaLabel="Hosts and clusters" [nodes]="nodes" [(selectedId)]="selected" />
    </nav>
    <main naifShellMain id="page"><p>The page</p></main>
  </naif-shell>`,
})
class Wired {
  nodes = TREE;
  selected = signal<NaifTreeId | null>('SQL-PRD-01');
  readonly shell = viewChild.required(NaifShell);
}

describe('NaifTree in the shell navigator, nothing bound between them (R-32)', () => {
  function wired() {
    const fixture = TestBed.createComponent(Wired);
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...el.querySelectorAll('[role="treeitem"] .naif-tree__name')].map((n) =>
        n.textContent?.trim(),
      );
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    return { fixture, render, el, names, input, host: fixture.componentInstance };
  }

  it('the navigator’s filter filters its tree', () => {
    vi.useFakeTimers();
    try {
      const { render, names, input } = wired();
      input.value = 'sql';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      render();
      vi.advanceTimersByTime(120);
      render();
      expect(names()).toContain('SQL-PRD-01');
      expect(names()).not.toContain('DC1');
    } finally {
      vi.useRealTimers();
    }
  });

  it('Reveal selected opens the tree to the object and gives it the focus', () => {
    const { el, render, names } = wired();
    expect(names()).not.toContain('SQL-PRD-01');
    el.querySelector<HTMLButtonElement>('button[aria-label="Reveal selected"]')!.click();
    render();
    expect(names()).toContain('SQL-PRD-01');
    expect(document.activeElement?.getAttribute('role')).toBe('tree');
  });

  it('in the drawer, choosing an object closes it; Esc in a full filter only clears it', () => {
    const { el, render, input, host } = wired();
    const shell = host.shell();
    shell.measureTier(800);
    shell.drawerOpen.set(true);
    render();
    input.focus();
    input.value = 'dc2';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    render();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    render();
    expect(input.value, 'Esc clears the filter (§14)').toBe('');
    expect(shell.drawerOpen(), '…and leaves the drawer open').toBe(true);
    const tree = el.querySelector<HTMLElement>('[role="tree"]')!;
    tree.focus();
    tree.dispatchEvent(new FocusEvent('focus'));
    render();
    tree.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    render();
    tree.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    render();
    expect(host.selected()).toBe('DC2');
    expect(shell.drawerOpen(), 'an object chosen: the drawer gives way to it').toBe(false);
  });
});

describe('NaifTree in the shell navigator', () => {
  it('takes the focus when ↓ is pressed in the navigator’s filter', () => {
    const fixture = TestBed.createComponent(NavHost);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement?.getAttribute('role')).toBe('tree');
  });

  it('closes every branch from the navigator’s band, as the tree panel does (§14)', () => {
    const fixture = TestBed.createComponent(NavHost);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const button = el.querySelector<HTMLButtonElement>('button[aria-label="Collapse all"]')!;
    expect(button, 'beside Reveal selected').toBeTruthy();
    button.click();
    fixture.detectChanges();
    TestBed.tick();
    expect(fixture.componentInstance.expanded()!.length).toBe(0);
    expect(fixture.componentInstance.collapsed, 'and says so to any other tree').toBe(1);
  });
});

describe('NaifTree, a cut name under the keyboard', () => {
  it('shows the whole name in the tooltip when the keyboard comes to the row', () => {
    vi.useFakeTimers();
    const width = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollWidth');
    Object.defineProperty(Element.prototype, 'scrollWidth', {
      configurable: true,
      get(this: Element) {
        return this.classList.contains('naif-tree__name') ? 500 : 0;
      },
    });
    try {
      const { tree, key, active } = setup();
      const tips = TestBed.inject(NaifTooltips);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      tree()!.focus();
      tree()!.dispatchEvent(new FocusEvent('focus'));
      key('ArrowDown');
      vi.advanceTimersByTime(400);
      expect(tips.isShown, 'the active row speaks without the pointer').toBe(true);
      expect(tips.element!.textContent).toBe(active());
      tree()!.dispatchEvent(new FocusEvent('blur'));
      TestBed.tick();
      expect(tips.isShown, 'and goes when the tree lets the focus go').toBe(false);
    } finally {
      if (width) Object.defineProperty(Element.prototype, 'scrollWidth', width);
      else delete (Element.prototype as { scrollWidth?: number }).scrollWidth;
      vi.useRealTimers();
    }
  });
});

/** UIStruct's tree, written as it is: data without ids, its states, menus and drag and drop. */
const DATA: NaifTreeNodeData[] = [
  {
    label: 'DC1',
    icon: 'datacenter',
    expanded: true,
    children: [
      {
        label: 'HV-01',
        icon: 'host',
        mode: 'maintenance',
        health: 'warning',
        children: [
          { label: 'VM-A', icon: 'vm', power: 'off', data: { ref: 'a' } },
          { label: 'VM-B', icon: 'vm', reach: 'unreachable', stateLabel: 'Gone quiet' },
        ],
      },
      {
        label: 'HV-02',
        icon: 'host',
        hasChildren: true,
        rollup: { critical: 2 },
        tag: { label: 'new', status: 'accent' },
      },
    ],
  },
];

@Component({
  imports: [NaifTree],
  template: `<naif-tree
    aria-label="Estate"
    [nodes]="nodes()"
    [(expandedIds)]="ids"
    [framed]="framed()"
    [flush]="flush()"
    [maxHeight]="200"
    density="compact"
    [stale]="stale()"
    [stateWords]="{ off: 'Kapalı' }"
    [nodeMenu]="menu"
    [canDrag]="canDrag"
    [canDrop]="canDrop"
    (nodeActivated)="said.push('activated ' + $event.label)"
    (nodeActivate)="said.push('activate ' + $event.label)"
    (expandedChange)="said.push('open ' + $event.join())"
    (nodeToggled)="said.push(($event.expanded ? 'opened ' : 'closed ') + $event.node.label)"
    (nodeMenuSelect)="said.push($event.item.label + ' ' + $event.node.label)"
    (nodeDrop)="said.push('drop ' + $event.source.label + ' into ' + $event.target.label)"
    (dropRefused)="said.push('refused ' + $event.reason)"
  />`,
})
class Compat {
  nodes = signal(DATA);
  ids = signal<string[] | null>(null);
  framed = signal(false);
  flush = signal<boolean | undefined>(undefined);
  stale = signal<string | null>(null);
  said: string[] = [];
  menu = (node: NaifTreeNodeData) => [{ label: 'Open', data: node.label }];
  canDrag = (node: NaifTreeNodeData) => node.icon === 'vm';
  canDrop = (_source: NaifTreeNodeData, target: NaifTreeNodeData) =>
    target.label === 'HV-02' ? 'HV-02 is full' : target.icon === 'host';
}

describe('NaifTree, written as UIStruct', () => {
  function compat() {
    const fixture = TestBed.createComponent(Compat);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    const row = (label: string) =>
      [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
        (i) => i.querySelector('.naif-tree__name')!.textContent!.trim() === label,
      )!;
    const host = el.querySelector<HTMLElement>('naif-tree')!;
    return { fixture, el, render, row, host, page: fixture.componentInstance };
  }

  it('keys a node by its label without an id; expanded opens it; both activation events', () => {
    const { row, render, page, el } = compat();
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Estate');
    expect(row('DC1').getAttribute('aria-expanded'), 'expanded: true').toBe('true');
    expect(row('DC1').getAttribute('data-naif-id')).toBe('DC1');
    row('HV-01').click();
    render();
    expect(page.said).toEqual(['activate HV-01', 'activated HV-01']);
    expect(row('HV-01').getAttribute('aria-selected')).toBe('true');
  });

  it('keeps what opens itself until expandedIds is given; then writes it there', () => {
    const { row, render, page } = compat();
    const twist = (label: string) => {
      row(label).querySelector<HTMLElement>('.naif-tree__twist')!.click();
      render();
    };
    twist('HV-01');
    expect(page.ids(), 'unset: the tree keeps it').toBeNull();
    expect(page.said).toEqual(['open DC1,HV-01', 'opened HV-01']);
    expect(row('VM-A')).toBeTruthy();
    page.ids.set(['DC1']);
    render();
    expect(row('VM-A'), 'expandedIds holds it').toBeUndefined();
    twist('HV-01');
    expect(page.ids()).toEqual(['DC1', 'HV-01']);
  });

  it('draws and says the states: health, mode, power, reach, rollup, tag; stateLabel says all', () => {
    const { row, render, page } = compat();
    page.ids.set(['DC1', 'HV-01']);
    render();
    const host = row('HV-01');
    expect(host.querySelector('.naif-tree__dot--warning')).not.toBeNull();
    expect(host.querySelector('.naif-tree__mode')).not.toBeNull();
    expect(host.querySelector('.naif-tree__sr')!.textContent).toBe(', In maintenance, Watch');
    const off = row('VM-A');
    expect(off.classList).toContain('naif-tree__row--off');
    expect(off.querySelector('.naif-tree__sr')!.textContent, 'the tree’s words').toBe(', Kapalı');
    const quiet = row('VM-B');
    expect(quiet.classList).toContain('naif-tree__row--off');
    expect(quiet.querySelector('.naif-tree__sr')!.textContent).toBe(', Gone quiet');
    const later = row('HV-02');
    expect(later.getAttribute('aria-expanded'), 'hasChildren: a branch').toBe('false');
    expect(later.querySelector('.naif-tree__dot--critical.naif-tree__dot--ring')).not.toBeNull();
    expect(later.querySelector('naif-badge')!.textContent).toContain('new');
    expect(later.querySelector('.naif-tree__sr')!.textContent, 'the rollup counted, the tag').toBe(
      ', 2 issues inside, the worst critical, new',
    );
  });

  it('framed is flush the other way round; maxHeight, density and stale', () => {
    const { host, render, page, el, row } = compat();
    expect(host.classList).not.toContain('naif-tree--framed');
    page.framed.set(true);
    render();
    expect(host.classList).toContain('naif-tree--framed');
    page.flush.set(true);
    render();
    expect(host.classList, 'flush wins').not.toContain('naif-tree--framed');
    expect(host.style.maxHeight).toBe('200px');
    expect(host.getAttribute('data-naif-density')).toBe('compact');
    page.ids.set(['DC1', 'HV-01']);
    page.stale.set('Not current since 14:02');
    render();
    expect(el.querySelector('.naif-tree__stale')!.textContent!.trim()).toBe(
      'Not current since 14:02',
    );
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-description')).toBe(
      'Not current since 14:02',
    );
    expect(
      row('HV-01').querySelector('.naif-tree__dot--warning'),
      'the alarm from then stays (K-73)',
    ).not.toBeNull();
    expect(row('HV-01').querySelector('.naif-tree__sr')!.textContent).toBe(
      ', In maintenance, Watch',
    );
  });

  it('opens a node’s menu from data and says what was chosen', () => {
    const { row, render, page } = compat();
    row('HV-01').dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 50 }),
    );
    render();
    const entry = document.querySelector<HTMLElement>('naif-menu-panel [naifDropdownItem]')!;
    expect(entry.textContent!.trim()).toBe('Open');
    entry.click();
    render();
    expect(page.said).toEqual(['Open HV-01']);
  });

  it('drops a node on another, never on itself, and says a refusal', () => {
    const { row, render, page, el } = compat();
    page.ids.set(['DC1', 'HV-01']);
    render();
    expect(row('VM-A').getAttribute('draggable')).toBe('true');
    expect(row('HV-01').getAttribute('draggable')).toBeNull();
    const drag = (type: string, target: HTMLElement) => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: 10,
        clientY: 10,
      });
      target.dispatchEvent(event);
      render();
      return event;
    };
    drag('dragstart', row('VM-A'));
    expect(drag('dragover', row('VM-A')).defaultPrevented, 'not on itself').toBe(false);
    expect(drag('dragover', row('HV-01')).defaultPrevented).toBe(true);
    expect(row('HV-01').classList).toContain('naif-tree__row--drop');
    drag('dragover', row('HV-02'));
    expect(el.querySelector('.naif-tree__refusal')!.textContent!.trim()).toBe('HV-02 is full');
    expect(page.said).toEqual(['refused HV-02 is full']);
    drag('drop', row('HV-01'));
    expect(page.said).toEqual(['refused HV-02 is full', 'drop VM-A into HV-01']);
    expect(el.querySelector('.naif-tree__refusal')).toBeNull();
  });
});

@Component({
  imports: [NaifTree],
  template: `<naif-tree [attr.aria-label]="name()" [nodes]="nodes" />`,
})
class BoundName {
  name = signal('Estate');
  nodes: NaifTreeNodeData[] = [
    { label: 'Later', hasChildren: true, children: [] },
    { label: 'Empty', children: [] },
  ];
}

describe('NaifTree, UIStruct’s classes and hooks (K-69)', () => {
  function rows(el: HTMLElement) {
    return (label: string) =>
      [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
        (i) => i.querySelector('.naif-tree__name')!.textContent!.trim() === label,
      );
  }

  it('carries UIStruct’s classes on the same parts, drawing nothing', () => {
    const fixture = TestBed.createComponent(Compat);
    fixture.componentInstance.ids.set(['DC1', 'HV-01']);
    fixture.detectChanges();
    TestBed.tick();
    const row = rows(fixture.nativeElement);
    const hv = row('HV-01')!;
    expect(hv.classList).toContain('naif-tnode__row');
    expect(hv.getAttribute('data-node-id')).toBe(hv.getAttribute('data-naif-id'));
    expect(hv.querySelector('.naif-tnode__label')!.textContent!.trim()).toBe('HV-01');
    expect(hv.querySelector('.naif-tnode__chevron.naif-tnode__chevron--open')).not.toBeNull();
    expect(hv.querySelector('.naif-tree__mode.naif-icon__mode--maintenance')).not.toBeNull();
    expect(hv.querySelector('.naif-tree__dot.naif-icon__badge--warning')).not.toBeNull();
    expect(row('VM-A')!.querySelector('.naif-tnode__chevron'), 'a leaf').toBeNull();
    expect(row('VM-B')!.classList).toContain('naif-tnode__row--unreachable');
    expect(
      row('HV-02')!.querySelector('.naif-tree__dot--ring.naif-tnode__rollup--critical'),
    ).not.toBeNull();
  });

  it('names the tree from a bound aria-label and keeps it off the host', () => {
    const fixture = TestBed.createComponent(BoundName);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const host = el.querySelector('naif-tree')!;
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Estate');
    fixture.componentInstance.name.set('Sites');
    fixture.detectChanges();
    TestBed.tick();
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Sites');
  });

  it('keeps hasChildren a branch with children: [], as UIStruct does; without it a leaf', () => {
    const fixture = TestBed.createComponent(BoundName);
    fixture.detectChanges();
    TestBed.tick();
    const row = rows(fixture.nativeElement);
    expect(row('Later')!.getAttribute('aria-expanded')).toBe('false');
    expect(row('Empty')!.hasAttribute('aria-expanded')).toBe(false);
    const said: boolean[] = [];
    fixture.debugElement
      .query((d) => d.name === 'naif-tree')
      .componentInstance.nodeToggled.subscribe((e: { expanded: boolean }) => said.push(e.expanded));
    row('Later')!.querySelector<HTMLElement>('.naif-tnode__chevron')!.click();
    fixture.detectChanges();
    TestBed.tick();
    expect(row('Later')!.getAttribute('aria-expanded'), 'it opens, empty').toBe('true');
    expect(said).toEqual([true]);
  });

  it('acts on the row a key comes from', () => {
    const fixture = TestBed.createComponent(Compat);
    fixture.detectChanges();
    TestBed.tick();
    const row = rows(fixture.nativeElement);
    row('DC1')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    TestBed.tick();
    expect(row('DC1')!.getAttribute('aria-expanded')).toBe('false');
    expect(row('HV-01'), 'closed').toBeUndefined();
  });
});

describe('NaifTree, three ways a row steps back (K-73)', () => {
  it('cuts an unreachable glyph, dashes an orphaned one, marks off and suspended, leaves stale', () => {
    const { item } = setup((h) =>
      h.nodes.set([
        N('VM-1', 'vm', { reach: 'unreachable' }),
        N('VM-2', 'vm', { reach: 'orphaned' }),
        N('VM-3', 'vm', { power: 'off' }),
        N('VM-4', 'vm', { power: 'suspended' }),
        N('VM-5', 'vm', { reach: 'stale' }),
        N('VM-6', 'vm'),
      ]),
    );
    const glyph = (name: string) => item(name).querySelector<HTMLElement>('.naif-tree__glyph')!;
    const off = '.naif-icon__mark--bottom.naif-icon__mark--off';
    expect(glyph('VM-1').classList).toContain('naif-tree__glyph--cut');
    expect(glyph('VM-1').classList).not.toContain('naif-tree__glyph--orphaned');
    expect(glyph('VM-1').querySelector(off), 'not reached is not off').toBeNull();
    expect(glyph('VM-2').classList).toContain('naif-tree__glyph--cut');
    expect(glyph('VM-2').classList, 'a dashed cut').toContain('naif-tree__glyph--orphaned');
    for (const name of ['VM-3', 'VM-4']) {
      expect(glyph(name).querySelector(off), `${name}: the off ring`).not.toBeNull();
      expect(glyph(name).classList).not.toContain('naif-tree__glyph--cut');
    }
    expect(glyph('VM-5').classList, 'stale: the glyph as it is').not.toContain(
      'naif-tree__glyph--cut',
    );
    expect(glyph('VM-5').querySelector('.naif-icon__mark')).toBeNull();
    for (const name of ['VM-1', 'VM-2', 'VM-3', 'VM-4', 'VM-5'])
      expect(item(name).classList, `${name} recedes`).toContain('naif-tree__row--off');
    expect(glyph('VM-6').classList).not.toContain('naif-tree__glyph--cut');
    expect(glyph('VM-6').querySelector('.naif-icon__mark')).toBeNull();
    expect(
      ['VM-1', 'VM-2', 'VM-3', 'VM-4', 'VM-5'].map(
        (name) => item(name).querySelector('.naif-tree__sr')!.textContent,
      ),
      'the words as they were',
    ).toEqual([', Not reachable', ', Orphaned', ', Off', ', Suspended', ', Not current']);
  });

  it('keeps the alarms a node last knew while its reading is not current', () => {
    const { item } = setup((h) =>
      h.nodes.set([
        N('HV-1', 'host', { reach: 'stale', status: 'critical', statusText: 'Degraded' }),
        N('HV-2', 'host', { reach: 'unreachable', health: 'warning' }),
        N('HV-3', 'host', { reach: 'stale', health: 'ok' }),
        N('HV-4', 'host', { reach: 'orphaned', status: 'success' }),
        N('HV-5', 'host', { reach: 'stale' }, [N('VM-9', 'vm', { status: 'critical' })]),
      ]),
    );
    const dot = (name: string) => item(name).querySelector('.naif-tree__dot')?.classList;
    const said = (name: string) => item(name).querySelector('.naif-tree__sr')!.textContent;
    expect(dot('HV-1')).toContain('naif-tree__dot--critical');
    expect(said('HV-1')).toBe(', Not current, Degraded');
    expect(dot('HV-2')).toContain('naif-tree__dot--warning');
    expect(said('HV-2')).toBe(', Not reachable, Watch');
    expect(dot('HV-3'), 'never healthy: the unknown ring').toContain('naif-tree__dot--unknown');
    expect(said('HV-3')).toBe(', Not current, Unknown');
    expect(dot('HV-4')).toContain('naif-tree__dot--unknown');
    expect(said('HV-4')).toBe(', Orphaned, Unknown');
    expect(
      item('HV-5').querySelector('.naif-tree__dot--critical.naif-tree__dot--ring'),
    ).not.toBeNull();
    expect(item('HV-5').querySelector('.naif-tree__issues')?.textContent).toBe('1');
  });
});

/** UIStruct's data without ids: two hosts, each with a "Templates" folder. */
const SITE = (): NaifTreeNodeData[] => [
  {
    label: 'DC1',
    children: [
      {
        label: 'HV-01',
        health: 'warning',
        children: [{ label: 'Templates', children: [{ label: 'win' }] }],
      },
      {
        label: 'HV-02',
        status: 'success',
        children: [{ label: 'Templates', children: [{ label: 'linux', status: 'critical' }] }],
      },
    ],
  },
];

@Component({
  imports: [NaifTree],
  template: `<naif-tree
    aria-label="Estate"
    [nodes]="nodes()"
    [(expandedIds)]="ids"
    [(selectedId)]="selected"
    [stale]="stale()"
    [nodeMenu]="menu"
  />`,
})
class Site {
  nodes = signal(SITE());
  ids = signal<string[] | null>(['DC1']);
  selected = signal<NaifTreeId | null>(null);
  stale = signal<string | null>(null);
  /** What the user may do, arriving after a menu opened. */
  rights = signal<'none' | 'read' | 'all'>('read');
  asked: string[] = [];
  menu = (node: NaifTreeNodeData) => {
    this.asked.push(node.label);
    const rights = this.rights();
    if (rights === 'none') return [];
    return rights === 'all' ? [{ label: 'Open' }, { label: 'Delete' }] : [{ label: 'Open' }];
  };
}

describe('NaifTree, K-73', () => {
  function site() {
    const fixture = TestBed.createComponent(Site);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    const rows = (label: string) =>
      [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')].filter(
        (i) => i.querySelector('.naif-tree__name')!.textContent!.trim() === label,
      );
    const row = (label: string) => rows(label)[0];
    return { fixture, el, render, rows, row, page: fixture.componentInstance };
  }
  const S = '\u001f';

  it('keeps the last known alarms under the whole tree’s stale; a healthy state is unknown', () => {
    const { row, render, page } = site();
    page.stale.set('Not current since 14:02');
    render();
    expect(row('HV-01').querySelector('.naif-tree__dot--warning'), 'watch stays').not.toBeNull();
    const healthy = row('HV-02');
    expect(healthy.querySelector('.naif-tree__dot--unknown'), 'never healthy').not.toBeNull();
    expect(
      healthy.querySelector('.naif-tree__dot--critical.naif-tree__dot--ring'),
      'what was in trouble inside stays',
    ).not.toBeNull();
    expect(healthy.querySelector('.naif-tree__issues')?.textContent).toBe('1');
    expect(healthy.querySelector('.naif-tree__sr')!.textContent).toBe(
      ', Unknown, 1 issue inside, critical',
    );
  });

  it('draws both folders of the same name without ids, each with what is in it', () => {
    const { rows, row, render, page } = site();
    page.ids.set(['DC1', 'HV-01', 'HV-02']);
    render();
    expect(rows('Templates').length, 'neither is lost').toBe(2);
    rows('Templates')[1].querySelector<HTMLElement>('.naif-tree__twist')!.click();
    render();
    expect(page.ids()).toEqual(['DC1', 'HV-01', 'HV-02', `HV-02${S}Templates`]);
    expect(row('linux')).toBeTruthy();
    expect(row('win'), 'the other stays closed').toBeUndefined();
  });

  it('keeps an id-less node open, chosen and active across a live update', () => {
    const { rows, row, render, page, el } = site();
    page.ids.set(['DC1', 'HV-01', 'HV-02', `HV-02${S}Templates`]);
    render();
    rows('Templates')[1].click();
    render();
    expect(page.selected()).toBe(`HV-02${S}Templates`);
    page.nodes.set(SITE());
    render();
    const again = rows('Templates')[1];
    expect(again.getAttribute('aria-selected')).toBe('true');
    expect(again.getAttribute('aria-expanded')).toBe('true');
    expect(rows('Templates')[0].getAttribute('aria-selected')).toBe('false');
    expect(row('linux')).toBeTruthy();
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-activedescendant')).toBe(again.id);
  });

  it('makes the menu for the row asked, once, and follows its source while open', () => {
    const { row, render, page } = site();
    page.ids.set(['DC1', 'HV-01', 'HV-02']);
    render();
    expect(page.asked, 'nothing is made for the rows drawn').toEqual([]);
    row('HV-01').dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 50 }),
    );
    render();
    const entries = () =>
      [...document.querySelectorAll<HTMLElement>('naif-menu-panel [naifDropdownItem]')].map((e) =>
        e.textContent!.trim(),
      );
    expect(entries()).toEqual(['Open']);
    expect(page.asked).toEqual(['HV-01']);
    page.rights.set('all');
    render();
    expect(entries(), 'rights that arrived after it opened').toEqual(['Open', 'Delete']);
    expect(page.asked).toEqual(['HV-01', 'HV-01']);
    page.rights.set('none');
    render();
    expect(
      document.querySelector('naif-menu-panel'),
      'nothing left to offer: it closes',
    ).toBeNull();
  });
});
