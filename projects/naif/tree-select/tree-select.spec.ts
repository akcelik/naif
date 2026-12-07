import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifTreeId, NaifTreeNodeData } from '@akcelik/naif/tree';
import { NaifTreeSelect } from './tree-select';

const N = (id: string, kind: string, children?: NaifTreeNodeData[]): NaifTreeNodeData => ({
  id,
  kind,
  label: id,
  ...(children ? { children } : {}),
});

const INVENTORY: NaifTreeNodeData[] = [
  N('DC1', 'datacenter', [N('CL-01', 'cluster')]),
  N('DC2', 'datacenter', [
    N('CL-02', 'cluster', [N('Nodes', 'group', [N('HV-N02', 'host'), N('HV-N03', 'host')])]),
  ]),
];

@Component({
  imports: [NaifField, NaifTreeSelect, ReactiveFormsModule],
  template: `<naif-field label="Place in" hint="The VM moves there.">
    <naif-tree-select [nodes]="nodes" [formControl]="place" clearable />
  </naif-field>`,
})
class Host {
  nodes = INVENTORY;
  place = new FormControl<NaifTreeId | null>('HV-N02');
  readonly select = viewChild.required(NaifTreeSelect);
}

/** A tree select the user may not change, and why (review R-37). */
@Component({
  imports: [NaifField, NaifTreeSelect],
  template: `<naif-field label="Place in">
    <naif-tree-select
      [nodes]="nodes"
      [disabled]="disabled()"
      disabledReason="Requires Compute Operator role"
      clearable
    />
  </naif-field>`,
})
class Reasoned {
  nodes = INVENTORY;
  disabled = signal(true);
  readonly select = viewChild.required(NaifTreeSelect);
}

function setup(init: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = async () => {
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  };
  const trigger = el.querySelector('.naif-tree-select__trigger') as HTMLButtonElement;
  const panel = el.querySelector('.naif-tree-select__panel') as HTMLElement;
  const tree = () => panel.querySelector<HTMLElement>('[role="tree"]');
  const item = (name: string) =>
    [...panel.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
      (i) => i.querySelector('.naif-tree__name')?.textContent?.trim() === name,
    );
  const click = (target: Element) =>
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const key = (target: Element, k: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', {
      key: k,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return {
    fixture,
    el,
    host: fixture.componentInstance,
    render,
    trigger,
    panel,
    tree,
    item,
    click,
    key,
  };
}

@Component({
  imports: [NaifField, NaifTreeSelect, NaifControlSizeDirective],
  template: `<naif-field label="One"><naif-tree-select size="sm" /></naif-field>
    <naif-field label="Two" size="lg"><naif-tree-select /></naif-field>
    <div naifControlSize="lg">
      <naif-field label="Three"><naif-tree-select /></naif-field>
    </div>`,
})
class SizedTree {}

describe('NaifTreeSelect', () => {
  it('a combobox named by the field whose popup is a tree; the value is the path', () => {
    const { el, trigger, panel } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(trigger.id);
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('aria-haspopup')).toBe('tree');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    expect(trigger.getAttribute('aria-describedby')).toBeTruthy();
    expect(trigger.textContent?.trim()).toBe('DC2 / CL-02 / Nodes / HV-N02');
  });

  it('opens with the chosen branch open and the focus on the chosen row', async () => {
    const { host, render, trigger, tree, item, key } = setup();
    key(trigger, 'ArrowDown');
    await render();
    expect(host.select().open()).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(tree()?.getAttribute('aria-label')).toBe('Place in');
    expect(item('HV-N02')?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tree());
    expect(tree()?.getAttribute('aria-activedescendant')).toBe(item('HV-N02')?.id);
  });

  it('a scroll its tree does not take goes on to the page, which closes it', async () => {
    const { host, render, trigger, panel } = setup();
    trigger.click();
    await render();
    const scroller = panel.querySelector<HTMLElement>('.naif-tree__scroll')!;
    expect(
      getComputedStyle(scroller).getPropertyValue('overscroll-behavior'),
      'not kept in the panel, as a tree on a page keeps it',
    ).toBe('auto');
    document.dispatchEvent(new Event('scroll'));
    await render();
    expect(host.select().open(), 'the page scrolled: put away, as a select is').toBe(false);
  });

  it('a press on an object chooses it and closes; a group only opens', async () => {
    const { host, render, trigger, item, click } = setup();
    trigger.click();
    await render();
    click(item('HV-N03')!.querySelector('.naif-tree__name')!);
    await render();
    expect(host.place.value).toBe('HV-N03');
    expect(host.select().open()).toBe(false);
    expect(trigger.textContent?.trim()).toBe('DC2 / CL-02 / Nodes / HV-N03');
    expect(document.activeElement).toBe(trigger);

    trigger.click();
    await render();
    click(item('Nodes')!.querySelector('.naif-tree__name')!);
    await render();
    expect(host.place.value, 'a group is not chosen').toBe('HV-N03');
    expect(host.select().open()).toBe(true);
  });

  it('Esc closes, gives the focus back and stops there', async () => {
    const { host, render, trigger, panel, key } = setup();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    trigger.click();
    await render();
    key(panel.querySelector('[role="tree"]')!, 'Escape');
    await render();
    document.removeEventListener('keydown', outer);
    expect(host.select().open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(outer).not.toHaveBeenCalled();
  });

  it('the × empties the value and is gone with it', async () => {
    const { el, host, render, trigger } = setup();
    const clear = el.querySelector('.naif-tree-select__clear') as HTMLButtonElement;
    expect(clear.getAttribute('aria-label')).toBe('Clear selection');
    clear.click();
    await render();
    expect(host.place.value).toBeNull();
    expect(trigger.textContent?.trim()).toBe('Select…');
    expect(el.querySelector('.naif-tree-select__clear')).toBeNull();
  });

  it('a form turns it off: the trigger is disabled and does not open', async () => {
    const { el, host, render, trigger } = setup();
    host.place.disable();
    await render();
    expect(trigger.disabled).toBe(true);
    expect(
      trigger.getAttribute('aria-disabled'),
      'no reason: the native attribute alone',
    ).toBeNull();
    expect(el.querySelector('.naif-tree-select__clear')).toBeNull();
    host.select().toggle();
    expect(host.select().open()).toBe(false);
  });

  it('with no nodes the panel says so', async () => {
    const { el, render } = setup((h) => (h.nodes = []));
    await render();
    expect(el.querySelector('.naif-tree-select__empty')?.textContent?.trim()).toBe('No items');
  });

  it('an empty placeholder and emptyText say nothing, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifTreeSelect);
    fixture.componentRef.setInput('nodes', []);
    fixture.componentRef.setInput('inline', true);
    fixture.componentRef.setInput('placeholder', '');
    fixture.componentRef.setInput('emptyText', '');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.naif-tree-select__value')?.textContent?.trim()).toBe('');
    expect(el.querySelector('.naif-tree-select__empty')).toBeNull();
  });
});

describe('NaifTreeSelect with a reason (R-37)', () => {
  it('keeps the trigger focusable, says why and does not open', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector('.naif-tree-select__trigger') as HTMLButtonElement;
    expect(trigger.disabled, 'never natively disabled: it keeps the focus and the tooltip').toBe(
      false,
    );
    trigger.focus();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    const tip = TestBed.inject(NaifTooltips).id;
    expect(trigger.getAttribute('aria-describedby')?.split(' ')).toContain(tip);
    expect(el.querySelector('.naif-field__plate')?.getAttribute('aria-disabled')).toBe('true');
    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.select().open()).toBe(false);
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
    expect(trigger.getAttribute('aria-describedby') ?? '').not.toContain(tip);
  });

  it('takes UIStruct’s size: its own wins, else the field’s, else one round it', () => {
    const fixture = TestBed.createComponent(SizedTree);
    fixture.detectChanges();
    const fields = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-field');
    expect([...fields].map((f) => f.getAttribute('data-naif-size'))).toEqual(['sm', 'lg', 'lg']);
  });

  it('opens and closes from outside, by UIStruct’s openPanel and closePanel', async () => {
    const { host, render, trigger, tree } = setup();
    host.select().openPanel();
    await render();
    expect(host.select().open()).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(tree());
    host.select().openPanel();
    expect(host.select().open(), 'a second call leaves it open').toBe(true);
    host.select().closePanel();
    await render();
    expect(host.select().open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  describe('two folders of the same name without ids (K-73)', () => {
    const SITE: NaifTreeNodeData[] = [
      {
        label: 'DC1',
        children: [
          { label: 'HV-01', children: [{ label: 'Templates' }] },
          { label: 'HV-02', children: [{ label: 'Templates' }] },
        ],
      },
    ];
    const KEY = 'HV-02\u001fTemplates';

    it('chooses one by its path', async () => {
      const { host, render, trigger, item, click } = setup((h) => {
        h.nodes = SITE;
        h.place.setValue(null);
      });
      trigger.click();
      await render();
      click(item('DC1')!.querySelector('.naif-tree__twist')!);
      await render();
      click(item('HV-02')!.querySelector('.naif-tree__twist')!);
      await render();
      click(item('Templates')!.querySelector('.naif-tree__name')!);
      await render();
      expect(host.place.value).toBe(KEY);
      expect(trigger.textContent?.trim()).toBe('DC1 / HV-02 / Templates');
    });

    it('opens the way to the one chosen, and only it is chosen', async () => {
      const { render, trigger, panel } = setup((h) => {
        h.nodes = SITE;
        h.place.setValue(KEY);
      });
      expect(trigger.textContent?.trim()).toBe('DC1 / HV-02 / Templates');
      trigger.click();
      await render();
      const chosen = [...panel.querySelectorAll<HTMLElement>('[role="treeitem"]')].filter(
        (i) => i.getAttribute('aria-selected') === 'true',
      );
      expect(chosen.length).toBe(1);
      expect(chosen[0].getAttribute('aria-level')).toBe('3');
      expect(chosen[0].getAttribute('aria-posinset'), 'under HV-02, the second host').toBe('1');
      const hosts = [...panel.querySelectorAll<HTMLElement>('[aria-level="2"]')];
      expect(hosts.map((h) => h.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    });
  });
});
