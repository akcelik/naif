import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifCascadeOption, NaifCascadeSelect } from './cascade-select';

const SWITCHES: NaifCascadeOption[] = [
  {
    label: 'VS-Prod',
    children: [
      { label: 'PG-App-210', value: 'pg-210' },
      { label: 'PG-DB-220', value: 'pg-220' },
    ],
  },
  {
    label: 'VS-Mgmt',
    children: [
      { label: 'Uplinks', children: [{ label: 'PG-OOB-10', value: 'pg-10' }] },
      { label: 'PG-Mgmt-20', value: 'pg-20' },
    ],
  },
  { label: 'PG-Isolated', value: 'pg-0' },
];

@Component({
  imports: [NaifField, NaifCascadeSelect, ReactiveFormsModule],
  template: `<naif-field label="Port group">
    <naif-cascade-select [options]="options" [formControl]="group" />
  </naif-field>`,
})
class Host {
  options = SWITCHES;
  group = new FormControl<unknown>('pg-220');
  readonly select = viewChild.required(NaifCascadeSelect);
}

/** A cascade the user may not change, and why (review R-37). */
@Component({
  imports: [NaifField, NaifCascadeSelect],
  template: `<naif-field label="Port group">
    <naif-cascade-select
      [options]="options"
      [disabled]="disabled()"
      disabledReason="Requires Network Admin role"
    />
  </naif-field>`,
})
class Reasoned {
  options = SWITCHES;
  disabled = signal(true);
  readonly select = viewChild.required(NaifCascadeSelect);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = async () => {
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  };
  const trigger = el.querySelector('.naif-cascade-select__trigger') as HTMLButtonElement;
  const columns = () => [...el.querySelectorAll<HTMLElement>('.naif-cascade-select__column')];
  const items = (level: number) => [
    ...(columns()[level]?.querySelectorAll<HTMLButtonElement>('.naif-cascade-select__item') ?? []),
  ];
  const labels = (level: number) => items(level).map((i) => i.textContent?.trim());
  const key = async (k: string, target: Element = document.activeElement!) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await render();
    return event;
  };
  return {
    fixture,
    el,
    host: fixture.componentInstance,
    render,
    trigger,
    columns,
    items,
    labels,
    key,
  };
}

describe('NaifCascadeSelect', () => {
  it('a combobox named by the field, showing the chosen leaf', () => {
    const { el, trigger } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(trigger.id);
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent?.trim()).toBe('PG-DB-220');
  });

  it('opens a menu of groups and leaves, the focus on the first row', async () => {
    const { render, trigger, columns, items, labels, key } = setup();
    await key('ArrowDown', trigger);
    await render();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(columns().length).toBe(1);
    expect(columns()[0].getAttribute('role')).toBe('menu');
    expect(trigger.getAttribute('aria-controls')).toBe(columns()[0].id);
    expect(labels(0)).toEqual(['VS-Prod', 'VS-Mgmt', 'PG-Isolated']);
    const [group, , leaf] = items(0);
    expect(group.getAttribute('role')).toBe('menuitem');
    expect(group.getAttribute('aria-haspopup')).toBe('menu');
    expect(group.getAttribute('aria-expanded')).toBe('false');
    expect(leaf.getAttribute('role')).toBe('menuitemradio');
    expect(leaf.getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).toBe(group);
    expect(items(0).map((i) => i.tabIndex)).toEqual([0, -1, -1]);
  });

  it('↑ ↓ go round a column', async () => {
    const { render, trigger, items, key } = setup();
    trigger.click();
    await render();
    await key('ArrowUp');
    expect(document.activeElement).toBe(items(0)[2]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(items(0)[0]);
  });

  it('→ opens a group and goes in, Enter opens the next, ← comes back', async () => {
    const { render, trigger, columns, items, labels, key } = setup();
    trigger.click();
    await render();
    await key('ArrowDown');
    expect(document.activeElement).toBe(items(0)[1]);
    await key('ArrowRight');
    expect(columns().length).toBe(2);
    expect(items(0)[1].getAttribute('aria-expanded')).toBe('true');
    expect(columns()[1].getAttribute('aria-labelledby')).toBe(items(0)[1].id);
    expect(labels(1)).toEqual(['Uplinks', 'PG-Mgmt-20']);
    expect(document.activeElement).toBe(items(1)[0]);
    await key('Enter');
    expect(columns().length).toBe(3);
    expect(document.activeElement).toBe(items(2)[0]);
    await key('ArrowLeft');
    expect(columns().length).toBe(2);
    expect(document.activeElement).toBe(items(1)[0]);
  });

  it('Enter on a leaf chooses it, closes and gives the focus back', async () => {
    const { host, render, trigger, items, key } = setup();
    trigger.click();
    await render();
    await key('ArrowRight');
    await render();
    await key('ArrowDown');
    expect(items(1)[1].getAttribute('aria-checked'), 'the chosen leaf is checked').toBe('true');
    await key('ArrowUp');
    await key('Enter');
    await render();
    expect(host.group.value).toBe('pg-210');
    expect(host.select().open()).toBe(false);
    expect(trigger.textContent?.trim()).toBe('PG-App-210');
    expect(document.activeElement).toBe(trigger);
  });

  it('the pointer: a group opens its column as it comes on; a press on a leaf chooses', async () => {
    const { host, render, trigger, columns, items } = setup();
    trigger.click();
    await render();
    items(0)[0].dispatchEvent(new MouseEvent('mouseenter'));
    await render();
    expect(columns().length).toBe(2);
    items(0)[2].dispatchEvent(new MouseEvent('mouseenter'));
    await render();
    expect(columns().length, 'a leaf puts deeper columns away').toBe(1);
    items(0)[2].click();
    await render();
    expect(host.group.value).toBe('pg-0');
  });

  it('Esc closes, gives the focus back and stops there', async () => {
    const { host, render, trigger, key } = setup();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    trigger.click();
    await render();
    await key('Escape');
    document.removeEventListener('keydown', outer);
    expect(host.select().open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(outer).not.toHaveBeenCalled();
  });

  it('a form turns it off', async () => {
    const { host, render, trigger } = setup();
    host.group.disable();
    await render();
    expect(trigger.disabled).toBe(true);
    expect(
      trigger.getAttribute('aria-disabled'),
      'no reason: the native attribute alone',
    ).toBeNull();
    host.select().toggle();
    expect(host.select().open()).toBe(false);
  });
});

describe('NaifCascadeSelect with a reason (R-37)', () => {
  it('keeps the trigger focusable, says why and does not open', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector('.naif-cascade-select__trigger') as HTMLButtonElement;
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
});
