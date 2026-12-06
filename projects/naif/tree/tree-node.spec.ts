import { Component, Type, signal, viewChild, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifTree, NaifTreeNode } from './tree';
import { NaifTreeMenuEvent, NaifTreeNodeData } from './tree-model';

/** The tree of the content host below, as data. */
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
        expanded: true,
        children: [
          { label: 'VM-A', icon: 'vm', power: 'off' },
          { label: 'VM-B', icon: 'vm', reach: 'unreachable', stateLabel: 'Gone quiet' },
          { label: 'VM-C', icon: 'vm', status: 'critical' },
        ],
      },
      {
        label: 'HV-02',
        icon: 'host',
        rollup: { critical: 2 },
        children: [{ label: 'VM-D', icon: 'vm' }],
      },
      { label: 'HV-03', icon: 'host', badge: 'paused', status: 'unknown' },
    ],
  },
  { label: 'DC2', icon: 'datacenter' },
];

@Component({
  imports: [NaifTree],
  template: `<naif-tree ariaLabel="Estate" [nodes]="nodes" />`,
})
class FromData {
  nodes = DATA;
}

@Component({
  imports: [NaifTree, NaifTreeNode, NaifBadge],
  template: `<naif-tree
    ariaLabel="Estate"
    [nodeMenu]="menu()"
    (nodeToggled)="said.push(($event.expanded ? 'opened ' : 'closed ') + $event.node.label)"
    (nodeMenuSelect)="said.push('tree ' + $event.item.label + ' ' + $event.node.label)"
  >
    <naif-tree-node #dc label="DC1" icon="datacenter" [(expanded)]="dcOpen">
      <naif-tree-node
        label="HV-01"
        icon="host"
        mode="maintenance"
        health="warning"
        [(expanded)]="hostOpen"
        (activated)="said.push('activated HV-01')"
      >
        <naif-tree-node label="VM-A" icon="vm" power="off" />
        <naif-tree-node label="VM-B" icon="vm" reach="unreachable" stateLabel="Gone quiet" />
        <naif-tree-node label="VM-C" icon="vm" status="critical" />
      </naif-tree-node>
      <naif-tree-node
        label="HV-02"
        icon="host"
        [rollup]="{ critical: 2 }"
        [active]="hv2Active()"
        [nodeMenu]="ownMenu"
        (nodeMenuSelect)="said.push('node ' + $event.item.label + ' ' + $event.node.label)"
      >
        <naif-tree-node label="VM-D" icon="vm" />
      </naif-tree-node>
      <naif-tree-node label="HV-03" icon="host" badge="paused" status="unknown">
        <naif-badge naifTreeTrailing status="accent">new</naif-badge>
      </naif-tree-node>
    </naif-tree-node>
    <naif-tree-node label="DC2" icon="datacenter" />
  </naif-tree>`,
})
class Written {
  dcOpen = signal(true);
  hostOpen = signal(true);
  hv2Active = signal(false);
  menu = signal<((n: NaifTreeNodeData) => { label: string }[]) | null>(null);
  ownMenu = () => [{ label: 'Own' }];
  said: string[] = [];
  readonly tree = viewChild.required(NaifTree);
  readonly nodes = viewChildren(NaifTreeNode);
}

function mount<T>(type: Type<T>) {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  TestBed.tick();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const tree = () => el.querySelector<HTMLElement>('[role="tree"]')!;
  const items = () => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const name = (i: HTMLElement) => i.querySelector('.naif-tree__name')!.textContent!.trim();
  const names = () => items().map(name);
  const row = (label: string) => items().find((i) => name(i) === label)!;
  const key = (k: string, init: KeyboardEventInit = {}) => {
    tree().dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
    );
    render();
  };
  const active = () => {
    const id = tree().getAttribute('aria-activedescendant');
    return id ? name(el.querySelector<HTMLElement>(`#${id}`)!) : null;
  };
  const focus = () => {
    tree().dispatchEvent(new FocusEvent('focus'));
    render();
  };
  return {
    fixture,
    page: fixture.componentInstance,
    el,
    render,
    tree,
    items,
    names,
    row,
    key,
    active,
    focus,
  };
}

/**
 * A row as a screen reader and the eye meet it, without the ids the tree
 * gives it — and without the menu and the trailing words, which the written
 * tree gives HV-02 and HV-03 on purpose.
 */
function look(item: HTMLElement): string {
  const copy = item.cloneNode(true) as HTMLElement;
  copy.removeAttribute('id');
  copy.removeAttribute('data-naif-id');
  copy.removeAttribute('data-node-id');
  copy.removeAttribute('aria-haspopup');
  copy.querySelector('.naif-tree__more')?.remove();
  copy.querySelector('.naif-tree__trailing')?.remove();
  return copy.outerHTML.replace(/<!--[^>]*-->/g, '');
}

describe('NaifTreeNode — the tree written as content (UIStruct content mode)', () => {
  it('draws the same tree the nodes input would: rows, glyphs, marks, receded rows, rollups', () => {
    const data = mount(FromData);
    const written = mount(Written);
    expect(written.names()).toEqual([
      'DC1',
      'HV-01',
      'VM-A',
      'VM-B',
      'VM-C',
      'HV-02',
      'HV-03',
      'DC2',
    ]);
    expect(written.items().map(look)).toEqual(data.items().map(look));
    expect(
      written.row('HV-02').querySelector('.naif-tree__dot--critical.naif-tree__dot--ring'),
      'a closed branch carries its rollup as a ring',
    ).not.toBeNull();
    expect(written.row('VM-A').classList).toContain('naif-tree__row--off');
    expect(written.row('HV-01').querySelector('.naif-tree__sr')!.textContent).toBe(
      ', In maintenance, Watch',
    );
  });

  it('counts level, set size and position as written, nested nodes apart (ARIA)', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Counted">
        <naif-tree-node label="One" [expanded]="true">
          <naif-tree-node label="Nested" />
        </naif-tree-node>
        <naif-tree-node label="Two" />
      </naif-tree>`,
    })
    class Counted {}
    const { items, tree } = mount(Counted);
    expect(tree().getAttribute('aria-label')).toBe('Counted');
    expect(items().map((r) => r.getAttribute('aria-level'))).toEqual(['1', '2', '1']);
    expect(items().map((r) => r.getAttribute('aria-setsize'))).toEqual(['2', '1', '2']);
    expect(items().map((r) => r.getAttribute('aria-posinset'))).toEqual(['1', '1', '2']);
    expect(items().map((r) => r.getAttribute('aria-expanded'))).toEqual(['true', null, null]);
    expect(items().map((r) => r.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
      'false',
    ]);
    expect(
      items().every((r) => !r.hasAttribute('tabindex')),
      'the tree is the one tab stop, as with data',
    ).toBe(true);
  });

  it('moves with the data tree’s keyboard; → and ← write the node’s expanded back', () => {
    const { page, focus, key, active, names } = mount(Written);
    focus();
    expect(active()).toBe('DC1');
    key('ArrowDown');
    expect(active()).toBe('HV-01');
    key('ArrowLeft');
    expect(page.hostOpen(), '← closes and writes [(expanded)]').toBe(false);
    expect(names()).not.toContain('VM-A');
    key('ArrowRight');
    expect(page.hostOpen()).toBe(true);
    key('ArrowRight');
    expect(active(), '→ on an open node steps in').toBe('VM-A');
    key('End');
    expect(active()).toBe('DC2');
    key('Home');
    expect(active()).toBe('DC1');
    key('v');
    expect(active(), 'typeahead').toBe('VM-A');
    key('v');
    expect(active(), 'the same letter goes round').toBe('VM-B');
    expect(page.said).toEqual(['closed HV-01', 'opened HV-01']);
  });

  it('opens and closes as its [(expanded)] says, from outside too', () => {
    const { page, render, names, row } = mount(Written);
    page.dcOpen.set(false);
    render();
    expect(names()).toEqual(['DC1', 'DC2']);
    page.dcOpen.set(true);
    render();
    expect(names()).toContain('HV-02');
    row('HV-02').querySelector<HTMLElement>('.naif-tree__twist')!.click();
    render();
    expect(names()).toContain('VM-D');
    expect(row('HV-02').getAttribute('aria-expanded')).toBe('true');
  });

  it('selects on a click and tells the node that was chosen; active selects', () => {
    const { page, render, row } = mount(Written);
    row('HV-01').click();
    render();
    expect(row('HV-01').getAttribute('aria-selected')).toBe('true');
    expect(page.said).toEqual(['activated HV-01']);
    page.hv2Active.set(true);
    render();
    expect(row('HV-02').getAttribute('aria-selected'), '[active] chooses it').toBe('true');
    expect(row('HV-01').getAttribute('aria-selected')).toBe('false');
  });

  it('gives a node its own menu, else the tree’s; both hear the choice', () => {
    const { page, render, row } = mount(Written);
    const menuOf = (label: string) => {
      row(label).dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }),
      );
      render();
      return document.querySelector<HTMLElement>('naif-menu-panel [naifDropdownItem]');
    };
    expect(row('HV-01').getAttribute('aria-haspopup'), 'no menu given').toBeNull();
    expect(row('HV-02').getAttribute('aria-haspopup'), 'its own').toBe('menu');
    const own = menuOf('HV-02')!;
    expect(own.textContent!.trim()).toBe('Own');
    own.click();
    render();
    expect(page.said).toEqual(['node Own HV-02', 'tree Own HV-02']);
    page.menu.set(() => [{ label: 'Open' }]);
    render();
    expect(row('HV-01').getAttribute('aria-haspopup')).toBe('menu');
    const tree = menuOf('HV-01')!;
    expect(tree.textContent!.trim()).toBe('Open');
    tree.click();
    render();
    expect(page.said.at(-1)).toBe('tree Open HV-01');
  });

  it('sets [naifTreeTrailing] at the end of its row, inside the treeitem', () => {
    const { row } = mount(Written);
    const end = row('HV-03').querySelector('.naif-tree__trailing')!;
    expect(end.querySelector('naif-badge')!.textContent).toContain('new');
    expect(end.closest('[role="treeitem"]')).toBe(row('HV-03'));
    const none = row('HV-01').querySelector('.naif-tree__trailing');
    expect(none?.matches(':empty') ?? true, 'nothing written: an empty holder, not shown').toBe(
      true,
    );
  });

  it('has UIStruct’s public members: parent, level, children, typeahead label, row, open, toggle', () => {
    const { page, render, row, names } = mount(Written);
    const [dc, hv1, vmA] = page.nodes();
    expect(dc.parent).toBeNull();
    expect(hv1.parent).toBe(dc);
    expect([dc.level, hv1.level, vmA.level]).toEqual([1, 2, 3]);
    expect(dc.contentChildNodes().map((n) => n.typeaheadLabel())).toEqual([
      'HV-01',
      'HV-02',
      'HV-03',
    ]);
    expect(dc.hasChildren()).toBe(true);
    expect(vmA.hasChildren()).toBe(false);
    expect(hv1.rowEl()).toBe(row('HV-01'));
    expect(hv1.isOpen()).toBe(true);
    hv1.toggle();
    render();
    expect(hv1.isOpen()).toBe(false);
    expect(page.hostOpen()).toBe(false);
    expect(names()).not.toContain('VM-A');
    expect(page.nodes()[2].rowEl(), 'closed away: no row').toBeNull();
  });

  it('a node given [node] draws that data and says each of its rows chosen', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Mixed" (nodeActivated)="said.push('tree ' + $event.label)">
        <naif-tree-node
          [node]="data"
          (nodeActivate)="said.push('activate ' + $event.label)"
          (nodeActivated)="said.push('activated ' + $event.label)"
        >
          <naif-tree-node label="Never drawn" />
        </naif-tree-node>
        <naif-tree-node label="Written" />
      </naif-tree>`,
    })
    class Mixed {
      data: NaifTreeNodeData = {
        id: 'h1',
        label: 'HV-01',
        icon: 'host',
        expanded: true,
        children: [{ id: 'v1', label: 'VM-A', icon: 'vm' }],
      };
      said: string[] = [];
    }
    const { names, row, render, page } = mount(Mixed);
    expect(names()).toEqual(['HV-01', 'VM-A', 'Written']);
    expect(row('HV-01').getAttribute('data-naif-id'), 'its own key').toBe('h1');
    row('VM-A').click();
    render();
    expect(page.said).toEqual(['activate VM-A', 'activated VM-A', 'tree VM-A']);
  });

  it('follows nodes written in @for and @if, and through a wrapper', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Hosts">
        <naif-tree-node label="DC1" [expanded]="true">
          @for (h of hosts(); track h) {
            <naif-tree-node [label]="h" />
          }
          @if (more()) {
            <ng-container><naif-tree-node label="HV-09" /></ng-container>
          }
        </naif-tree-node>
      </naif-tree>`,
    })
    class Live {
      hosts = signal(['HV-01', 'HV-02']);
      more = signal(false);
    }
    const { page, render, names, items } = mount(Live);
    expect(names()).toEqual(['DC1', 'HV-01', 'HV-02']);
    page.hosts.set(['HV-02', 'HV-03', 'HV-01']);
    page.more.set(true);
    render();
    expect(names()).toEqual(['DC1', 'HV-02', 'HV-03', 'HV-01', 'HV-09']);
    expect(items().at(-1)!.getAttribute('aria-setsize')).toBe('4');
    expect(items().at(-1)!.getAttribute('aria-level')).toBe('2');
  });

  it('a node drawn anew under the same id keeps its row open and active; without one it closes', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Hosts">
        @for (h of hosts(); track h) {
          <naif-tree-node [id]="keyed() ? h.id : undefined" [label]="h.name">
            <naif-tree-node [label]="h.name + '-VM'" />
          </naif-tree-node>
        }
      </naif-tree>`,
    })
    class Polled {
      keyed = signal(true);
      hosts = signal([
        { id: 'h1', name: 'HV-01' },
        { id: 'h2', name: 'HV-02' },
      ]);
      /** A poll: the same hosts as new objects, so every node is made anew. */
      poll() {
        this.hosts.set(this.hosts().map((h) => ({ ...h })));
      }
    }
    const { page, render, names, focus, key, active, el } = mount(Polled);
    focus();
    key('ArrowRight');
    expect(names()).toEqual(['HV-01', 'HV-01-VM', 'HV-02']);
    key('ArrowDown');
    key('ArrowDown');
    expect(active()).toBe('HV-02');
    page.poll();
    render();
    expect(names(), 'still open').toEqual(['HV-01', 'HV-01-VM', 'HV-02']);
    expect(active(), 'still the active row').toBe('HV-02');
    expect(el.querySelector('naif-tree-node[id]'), 'the id is not set on the element').toBeNull();

    page.keyed.set(false);
    render();
    key('Home');
    key('ArrowRight');
    expect(names()).toEqual(['HV-01', 'HV-01-VM', 'HV-02']);
    page.poll();
    render();
    expect(names(), 'one of its own dies with its component').toEqual(['HV-01', 'HV-02']);
  });

  it('status is the canonical name; health, UIStruct’s, counts only without it (K-62)', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="States">
        <naif-tree-node label="Both" status="critical" health="warning" />
        <naif-tree-node label="Health" health="warning" />
        <naif-tree-node label="Fine" health="ok" />
      </naif-tree>`,
    })
    class States {}
    const { row } = mount(States);
    expect(row('Both').querySelector('.naif-tree__dot--critical')).not.toBeNull();
    expect(row('Health').querySelector('.naif-tree__dot--warning')).not.toBeNull();
    expect(row('Fine').querySelector('.naif-tree__dot'), 'ok draws nothing').toBeNull();
  });

  it('nodes, when given, wins over what is written', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Both" [nodes]="data">
        <naif-tree-node label="Written" />
      </naif-tree>`,
    })
    class Both {
      data: NaifTreeNodeData[] = [{ label: 'From data' }];
    }
    expect(mount(Both).names()).toEqual(['From data']);
  });

  it('a node standing alone draws itself in a tree of its own; active="false" is false', () => {
    @Component({
      imports: [NaifTreeNode],
      template: `<naif-tree-node label="X" active="false" (activated)="said.push('X')">
          <naif-tree-node label="Y" />
        </naif-tree-node>
        <naif-tree-node label="Z" active />`,
    })
    class Alone {
      said: string[] = [];
    }
    const { el, names, row, render, page } = mount(Alone);
    expect(el.querySelector('naif-tree-node')!.classList).toContain('naif-tree-node');
    expect(el.querySelectorAll('[role="tree"]').length, 'one tree each').toBe(2);
    expect(names()).toEqual(['X', 'Z']);
    expect(row('X').getAttribute('aria-selected')).toBe('false');
    expect(row('Z').getAttribute('aria-selected')).toBe('true');
    row('X').querySelector<HTMLElement>('.naif-tree__twist')!.click();
    render();
    expect(names()).toEqual(['X', 'Y', 'Z']);
    row('X').click();
    render();
    expect(page.said).toEqual(['X']);
  });

  it('a menu chosen tells only the node that wrote the row (NaifTreeMenuEvent)', () => {
    @Component({
      imports: [NaifTree, NaifTreeNode],
      template: `<naif-tree ariaLabel="Menus">
        <naif-tree-node
          label="Outer"
          [expanded]="true"
          [nodeMenu]="menu"
          (nodeMenuSelect)="outer.push($event)"
        >
          <naif-tree-node label="Inner" [nodeMenu]="menu" (nodeMenuSelect)="inner.push($event)" />
        </naif-tree-node>
      </naif-tree>`,
    })
    class Menus {
      menu = () => [{ label: 'Open' }];
      outer: NaifTreeMenuEvent[] = [];
      inner: NaifTreeMenuEvent[] = [];
    }
    const { row, render, page } = mount(Menus);
    row('Inner').dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }),
    );
    render();
    document.querySelector<HTMLElement>('naif-menu-panel [naifDropdownItem]')!.click();
    render();
    expect(page.inner.map((e) => e.node.label)).toEqual(['Inner']);
    expect(page.outer).toEqual([]);
  });
});
