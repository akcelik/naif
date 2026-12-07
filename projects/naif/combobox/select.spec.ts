import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifField } from '@akcelik/naif/field';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifSelect } from './select';
import type { NaifOption } from './option';

const NODES = [
  'TND-HV-01',
  'TND-HV-02',
  'TND-HV-03',
  'TND-HV-04',
  'TND-HV-05',
  'TND-HV-06',
  'TND-HV-07',
  'TND-HV-08',
  'TND-HV-09',
  'TND-HV-10',
  'DC3-HV-01',
  'DC3-HV-02',
];

@Component({
  imports: [NaifField, NaifSelect, ReactiveFormsModule],
  template: `
    <naif-field class="policy" label="On owner failure" [hint]="hint()" [error]="error()">
      <naif-select [options]="policies" [(value)]="policy" placeholder="Choose a policy" />
    </naif-field>
    <naif-field class="node" label="Preferred node">
      <naif-select [options]="nodes" [formControl]="node" />
    </naif-field>
    <button class="outside" type="button">Elsewhere</button>
  `,
})
class Host {
  hint = signal('Where the role goes when its owner fails.');
  error = signal('');
  policy = signal<string | null>('least');
  policies: NaifOption<string>[] = [
    { value: 'preferred', label: 'Move to preferred owner' },
    { value: 'least', label: 'Least-loaded node' },
    { value: 'domain', label: 'Same fault domain' },
    { value: 'none', label: 'Do not move', disabled: true, disabledReason: 'locked by policy' },
  ];
  nodes: NaifOption<string>[] = NODES.map((n) => ({
    value: n,
    label: n,
    disabled: n === 'TND-HV-03',
  }));
  node = new FormControl<string | null>('TND-HV-02');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const field = (name: string) => el.querySelector(`naif-field.${name}`) as HTMLElement;
  const trigger = (name: string) =>
    field(name).querySelector('button[role="combobox"]') as HTMLButtonElement;
  const panel = (name: string) => field(name).querySelector('.naif-select__panel') as HTMLElement;
  const list = (name: string) => field(name).querySelector('[role="listbox"]') as HTMLElement;
  const options = (name: string) =>
    Array.from(field(name).querySelectorAll<HTMLElement>('[role="option"]'));
  const filter = (name: string) =>
    field(name).querySelector('.naif-select__filter-input') as HTMLInputElement | null;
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
  const click = (target: Element) => {
    (target as HTMLElement).click();
    fixture.detectChanges();
  };
  const active = (name: string) => {
    const id = trigger(name).getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)?.textContent?.trim() : null;
  };
  const shown = (name: string) =>
    options(name).map((o) => o.querySelector('.naif-listbox__label')?.textContent?.trim());
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    field,
    trigger,
    panel,
    list,
    options,
    filter,
    key,
    click,
    active,
    shown,
  };
}

/** A select the user may not change, and options with their reasons (review R-37, K-64). */
@Component({
  imports: [NaifField, NaifSelect],
  template: `
    <naif-field label="Storage policy">
      <naif-select
        [(value)]="policy"
        [disabled]="disabled()"
        disabledReason="Requires Storage Admin role"
        placeholder="Choose a policy"
        [options]="[{ value: 'gold', label: 'Gold' }]"
      />
    </naif-field>
    <naif-field label="Node">
      <naif-select [(value)]="node" [options]="nodes" />
    </naif-field>
  `,
})
class Reasoned {
  policy = signal<string | null>('gold');
  node = signal<string | null>('n01');
  disabled = signal(true);
  nodes: NaifOption<string>[] = [
    { value: 'n01', label: 'HV-DC2-N01' },
    { value: 'n04', label: 'HV-DC2-N04', disabled: true, disabledReason: 'In maintenance' },
    { value: 'n05', label: 'HV-DC2-N05', disabledReason: 'Draining' },
  ];
}

describe('NaifSelect and the page’s scroll (§6)', () => {
  it('gives the focus without scrolling the page', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.componentInstance.policy.set(null);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelectorAll<HTMLButtonElement>('button[role="combobox"]')[1];
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    trigger.click();
    fixture.detectChanges();
    expect(focus.mock.calls.length).toBeGreaterThan(0);
    expect(focus.mock.calls.every((c) => (c[0] as FocusOptions | undefined)?.preventScroll)).toBe(
      true,
    );
    focus.mockRestore();
  });
});

describe('NaifSelect with reasons (R-37)', () => {
  it('a reason keeps the trigger focusable, says why and does not open', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    expect(trigger.disabled, 'never natively disabled: it keeps the focus and the tooltip').toBe(
      false,
    );
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    const tip = TestBed.inject(NaifTooltips).id;
    expect(trigger.getAttribute('aria-describedby')?.split(' ')).toContain(tip);
    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
    expect(trigger.getAttribute('aria-describedby') ?? '').not.toContain(tip);
  });

  it('a disabled option is unavailable and says why; a reason alone never disables', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const option = el.querySelectorAll<HTMLElement>('[role="option"]')[2];
    expect(option.getAttribute('aria-disabled')).toBe('true');
    expect(option.querySelector('.naif-listbox__reason')?.textContent).toBe('In maintenance');
    option.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.node()).toBe('n01');
    const alone = el.querySelectorAll<HTMLElement>('[role="option"]')[3];
    expect(alone.getAttribute('aria-disabled')).toBeNull();
    expect(alone.querySelector('.naif-listbox__reason')).toBeNull();
  });
});

describe('NaifSelect', () => {
  it('is wired by its field: the label is for the trigger, the hint and error describe it', () => {
    const { fixture, host, field, trigger } = setup();
    const button = trigger('policy');
    const label = field('policy').querySelector('label') as HTMLLabelElement;
    const combobox = field('policy').querySelector('naif-select') as HTMLElement;
    expect(button.id, 'the field gives the trigger an id').toMatch(/^naif-field-\d+-control$/);
    expect(label.htmlFor).toBe(button.id);
    expect(button.labels?.[0], 'the browser sees the label').toBe(label);
    const hint = field('policy').querySelector('.naif-field__hint') as HTMLElement;
    expect(button.getAttribute('aria-describedby')).toBe(hint.id);
    expect(button.getAttribute('aria-invalid')).toBeNull();
    expect(combobox.hasAttribute('id'), 'the host keeps no id').toBe(false);
    expect(combobox.hasAttribute('aria-describedby'), 'nor a describedby').toBe(false);

    host.error.set('Choose where the role goes.');
    fixture.detectChanges();
    const error = field('policy').querySelector('.naif-field__error') as HTMLElement;
    expect(button.getAttribute('aria-describedby')?.split(' ')).toEqual([hint.id, error.id]);
    expect(button.getAttribute('aria-invalid')).toBe('true');
    expect(combobox.hasAttribute('aria-invalid'), 'on the trigger only').toBe(false);
    expect(field('policy').classList).toContain('naif-field--error');
  });

  it('is a select-only combobox over a listbox of options', () => {
    const { field, trigger, list, options } = setup();
    const button = trigger('policy');
    expect(button.tagName, 'a native button').toBe('BUTTON');
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-haspopup')).toBe('listbox');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-controls')).toBe(list('policy').id);
    expect(button.getAttribute('aria-activedescendant'), 'closed: none').toBeNull();
    expect(list('policy').getAttribute('aria-label'), 'named by the field').toBe(
      'On owner failure',
    );
    const opts = options('policy');
    expect(opts.map((o) => o.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(new Set(opts.map((o) => o.id)).size, 'unique option ids').toBe(4);
    expect(opts[3].getAttribute('aria-disabled')).toBe('true');
    expect(opts[3].querySelector('.naif-listbox__reason')?.textContent?.trim()).toBe(
      'locked by policy',
    );
    expect(opts[1].classList).toContain('naif-listbox__option--selected');
    expect(opts[1].querySelector('naif-icon.naif-listbox__check'), 'the check').toBeTruthy();
    expect(opts[0].querySelector('.naif-listbox__check'), 'only on the chosen').toBeNull();
    expect(button.textContent?.trim(), 'the trigger shows the choice').toBe('Least-loaded node');
    const chevron = button.querySelector('naif-icon.naif-select__chevron') as HTMLElement;
    expect(chevron.style.getPropertyValue('--naif-icon-size')).toBe('12px');
    expect(
      field('policy').querySelector('.naif-field__chevron'),
      'the field draws no chevron of its own',
    ).toBeNull();
  });

  it('shows the placeholder while nothing is chosen', () => {
    const { fixture, host, trigger } = setup();
    host.policy.set(null);
    fixture.detectChanges();
    const value = trigger('policy').querySelector('.naif-select__value') as HTMLElement;
    expect(value.textContent?.trim()).toBe('Choose a policy');
    expect(value.classList).toContain('naif-select__value--placeholder');
  });

  it('a click opens the panel on the chosen option, another closes it', () => {
    const { trigger, panel, click, active, field } = setup();
    expect(panel('policy').hidden, 'closed: no Popover API in jsdom, the hidden attribute').toBe(
      true,
    );
    click(trigger('policy'));
    expect(panel('policy').hidden, 'open').toBe(false);
    expect(trigger('policy').getAttribute('aria-expanded')).toBe('true');
    expect(field('policy').querySelector('naif-select')?.classList).toContain('naif-select--open');
    expect(active('policy'), 'on the chosen option').toBe('Least-loaded node');
    expect(document.activeElement, 'focus stays on the trigger').toBe(trigger('policy'));
    click(trigger('policy'));
    expect(panel('policy').hidden, 'closed again').toBe(true);
    expect(trigger('policy').getAttribute('aria-expanded')).toBe('false');
    expect(trigger('policy').getAttribute('aria-activedescendant')).toBeNull();
  });

  it('the keys open it; ↑ ↓ move, reach a disabled option and stop at the ends', () => {
    const { host, trigger, panel, key, active } = setup();
    const button = trigger('policy');
    button.focus();
    key(button, 'ArrowDown');
    expect(panel('policy').hidden, '↓ opens').toBe(false);
    expect(active('policy')).toBe('Least-loaded node');
    key(button, 'ArrowDown');
    expect(active('policy')).toBe('Same fault domain');
    key(button, 'ArrowDown');
    expect(
      active('policy'),
      'the disabled option is reached, so its reason is read (an unauthorised action is never hidden)',
    ).toBe('Do not movelocked by policy');
    key(button, 'ArrowDown');
    expect(active('policy'), 'stops at the bottom: no wrap').toBe('Do not movelocked by policy');
    key(button, 'Enter');
    expect(host.policy(), 'Enter does not choose a disabled option').toBe('least');
    expect(panel('policy').hidden, 'and the list stays open on it').toBe(false);
    key(button, ' ');
    expect(host.policy(), 'nor does Space').toBe('least');
    key(button, 'Home');
    expect(active('policy')).toBe('Move to preferred owner');
    key(button, 'ArrowUp');
    expect(active('policy'), 'stops at the top').toBe('Move to preferred owner');
    key(button, 'End');
    expect(active('policy'), 'End: the last option, disabled or not').toBe(
      'Do not movelocked by policy',
    );

    key(button, 'Escape');
    expect(panel('policy').hidden).toBe(true);
    for (const k of ['Enter', ' ']) {
      key(button, k);
      expect(panel('policy').hidden, `${JSON.stringify(k)} opens`).toBe(false);
      key(button, 'Escape');
    }
    key(button, 'ArrowDown', { altKey: true });
    expect(panel('policy').hidden, 'Alt+↓ opens').toBe(false);
  });

  it('↑ on a closed list with nothing chosen opens on the last option', () => {
    const { fixture, host, trigger, key, active } = setup();
    host.policy.set(null);
    fixture.detectChanges();
    key(trigger('policy'), 'ArrowUp');
    expect(active('policy')).toBe('Do not movelocked by policy');
  });

  it('Enter chooses the active option, closes and keeps focus on the trigger', () => {
    const { host, trigger, panel, key, options } = setup();
    const button = trigger('policy');
    button.focus();
    key(button, 'ArrowDown');
    key(button, 'ArrowDown');
    key(button, 'Enter');
    expect(host.policy()).toBe('domain');
    expect(panel('policy').hidden).toBe(true);
    expect(document.activeElement).toBe(button);
    expect(button.textContent?.trim()).toBe('Same fault domain');
    expect(options('policy')[2].getAttribute('aria-selected')).toBe('true');
  });

  it('a press on an option chooses it', () => {
    const { host, trigger, panel, click, options } = setup();
    click(trigger('policy'));
    click(options('policy')[0]);
    expect(host.policy()).toBe('preferred');
    expect(panel('policy').hidden).toBe(true);
    expect(document.activeElement).toBe(trigger('policy'));
  });

  it("the pointer's press chooses, as UIStruct's select; the click after it changes nothing", () => {
    const { fixture, host, trigger, panel, click, options } = setup();
    click(trigger('policy'));
    const option = options('policy')[2];
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    option.dispatchEvent(press);
    fixture.detectChanges();
    expect(press.defaultPrevented, 'the focus stays on the trigger').toBe(true);
    expect(host.policy()).toBe('domain');
    expect(panel('policy').hidden).toBe(true);
    host.policy.set('least');
    fixture.detectChanges();
    click(option);
    expect(host.policy(), 'the click on the closed list chose nothing').toBe('least');
    const right = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 });
    click(trigger('policy'));
    options('policy')[0].dispatchEvent(right);
    fixture.detectChanges();
    expect(host.policy(), 'a secondary press chooses nothing').toBe('least');
  });

  it('a disabled option is not chosen by a press', () => {
    const { host, trigger, panel, click, options } = setup();
    click(trigger('policy'));
    click(options('policy')[3]);
    expect(host.policy(), 'unchanged').toBe('least');
    expect(panel('policy').hidden, 'still open').toBe(false);
  });

  it('Esc closes without a change and gives focus back to the trigger', () => {
    const { host, trigger, panel, key } = setup();
    const button = trigger('policy');
    button.focus();
    key(button, 'ArrowDown');
    key(button, 'ArrowUp');
    const esc = key(button, 'Escape');
    expect(esc.defaultPrevented, 'the Esc was used').toBe(true);
    expect(host.policy(), 'the old value stays').toBe('least');
    expect(panel('policy').hidden).toBe(true);
    expect(document.activeElement).toBe(button);
    const again = key(button, 'Escape');
    expect(again.defaultPrevented, 'closed: Esc goes on to whatever listens above').toBe(false);
  });

  it('Tab closes without choosing', () => {
    const { host, trigger, panel, key } = setup();
    const button = trigger('policy');
    button.focus();
    key(button, 'ArrowDown');
    key(button, 'ArrowDown');
    const tab = key(button, 'Tab');
    expect(tab.defaultPrevented, 'focus moves on').toBe(false);
    expect(panel('policy').hidden).toBe(true);
    expect(host.policy()).toBe('least');
  });

  it('a letter jumps to the first option it starts (type-ahead)', () => {
    // The clock stands still between the two keys, however busy the machine.
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const { trigger, key, active } = setup();
      const button = trigger('policy');
      key(button, 's');
      expect(active('policy'), 'opens on the match').toBe('Same fault domain');
      key(button, 'm');
      expect(active('policy'), '"sm" matches nothing: stays').toBe('Same fault domain');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a press outside closes it', () => {
    const { el, trigger, panel, click, host } = setup();
    click(trigger('policy'));
    expect(panel('policy').hidden).toBe(false);
    const label = el.querySelector('naif-field.policy label') as HTMLElement;
    label.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(panel('policy').hidden, 'the label presses the trigger: not outside').toBe(false);
    const hold = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    label.dispatchEvent(hold);
    expect(hold.defaultPrevented, 'and keeps focus on it while open').toBe(true);
    const outside = el.querySelector('.outside') as HTMLElement;
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(panel('policy').hidden).toBe(true);
    expect(host.policy()).toBe('least');
    const free = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    label.dispatchEvent(free);
    expect(free.defaultPrevented, 'closed: the label is the page’s again').toBe(false);
  });

  it('more than eight options: a filter at the top, focus in it, typing narrows the list', () => {
    const { fixture, trigger, filter, click, shown, options, el } = setup();
    expect(filter('policy'), 'four options: no filter').toBeNull();
    const input = filter('node') as HTMLInputElement;
    expect(input, 'twelve options: a filter').toBeTruthy();
    click(trigger('node'));
    expect(document.activeElement, 'focus goes into the filter').toBe(input);
    const list = el.querySelector('naif-field.node [role="listbox"]') as HTMLElement;
    expect(input.getAttribute('aria-controls')).toBe(list.id);
    expect(input.getAttribute('aria-label')).toBe('Filter');
    const activeOf = () => document.getElementById(input.getAttribute('aria-activedescendant')!);
    expect(activeOf()?.textContent?.trim(), 'on the chosen option').toBe('TND-HV-02');
    expect(
      trigger('node').getAttribute('aria-activedescendant'),
      'the filter holds focus, and the active option',
    ).toBeNull();

    input.value = 'dc3';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(shown('node')).toEqual(['DC3-HV-01', 'DC3-HV-02']);
    expect(activeOf()?.textContent?.trim(), 'the first match').toBe('DC3-HV-01');
    expect(options('node').length, 'the others are not drawn').toBe(2);

    input.value = 'xyz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(shown('node')).toEqual([]);
    expect(
      el.querySelector('naif-field.node .naif-listbox__empty')?.textContent?.trim(),
      'a quiet line says so',
    ).toBe('No match');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
  });

  it('from the filter: ↓ moves, Enter chooses, Esc closes back to the trigger', () => {
    const { fixture, host, trigger, filter, panel, click, key } = setup();
    click(trigger('node'));
    const input = filter('node') as HTMLInputElement;
    input.value = 'tnd';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const activeText = () =>
      document.getElementById(input.getAttribute('aria-activedescendant')!)?.textContent?.trim();
    key(input, 'ArrowDown');
    key(input, 'ArrowDown');
    expect(activeText(), 'TND-HV-03 is disabled, and reached').toBe('TND-HV-03');
    key(input, 'Enter');
    expect(host.node.value, 'but not chosen').toBe('TND-HV-02');
    expect(panel('node').hidden, 'the list stays open').toBe(false);
    key(input, 'ArrowDown');
    expect(activeText()).toBe('TND-HV-04');
    key(input, 'Enter');
    expect(host.node.value).toBe('TND-HV-04');
    expect(panel('node').hidden).toBe(true);
    expect(document.activeElement).toBe(trigger('node'));
    expect(input.value, 'the filter is cleared for next time').toBe('');

    click(trigger('node'));
    key(input, 'Escape');
    expect(panel('node').hidden).toBe(true);
    expect(host.node.value).toBe('TND-HV-04');
    expect(document.activeElement).toBe(trigger('node'));
  });

  it('a letter on the closed trigger of a long list opens it with the letter in the filter', () => {
    const { trigger, filter, key, shown } = setup();
    key(trigger('node'), 'c');
    expect(filter('node')?.value).toBe('c');
    expect(document.activeElement).toBe(filter('node'));
    expect(shown('node')).toEqual(['DC3-HV-01', 'DC3-HV-02']);
  });

  it('works with forms: the value in and out, touched, disabled', () => {
    const { fixture, host, trigger, field, click, options, el } = setup();
    const button = trigger('node');
    expect(button.textContent?.trim(), 'the form value is shown').toBe('TND-HV-02');

    host.node.setValue('DC3-HV-01');
    fixture.detectChanges();
    expect(button.textContent?.trim()).toBe('DC3-HV-01');

    click(button);
    click(options('node')[4]);
    expect(host.node.value, 'a choice reaches the form').toBe('TND-HV-05');
    expect(host.node.dirty).toBe(true);
    expect(host.node.touched, 'a choice touches the control').toBe(true);

    host.node.markAsUntouched();
    button.focus();
    (el.querySelector('.outside') as HTMLElement).focus();
    fixture.detectChanges();
    expect(host.node.touched, 'leaving the control touches it').toBe(true);

    host.node.disable();
    fixture.detectChanges();
    expect(button.disabled, 'the native attribute').toBe(true);
    const plate = field('node').querySelector('.naif-field__plate') as HTMLElement;
    expect(plate.matches(':has(> * > :disabled)'), 'the plate selector sees it').toBe(true);
    click(button);
    expect(field('node').querySelector('.naif-select__panel')?.hasAttribute('hidden')).toBe(true);

    const policyPlate = field('policy').querySelector('.naif-field__plate') as HTMLElement;
    expect(
      policyPlate.matches(":has(> :disabled, > [aria-disabled='true'], > * > :disabled)"),
      'a disabled option deep in the panel does not disable the plate',
    ).toBe(false);
  });

  it('a press on the panel does not move focus to the trigger through the plate', () => {
    const { trigger, filter, click } = setup();
    click(trigger('node'));
    const input = filter('node') as HTMLInputElement;
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    input.dispatchEvent(press);
    expect(press.defaultPrevented, 'the filter takes the press').toBe(false);
    expect(document.activeElement).toBe(input);
  });
});

@Component({
  imports: [NaifField, NaifSelect],
  template: `
    <naif-field label="On owner failure">
      <naif-select
        inline
        value="least"
        [options]="[
          { value: 'preferred', label: 'Move to preferred owner' },
          { value: 'least', label: 'Least-loaded node' },
        ]"
      />
    </naif-field>
  `,
})
class InlineHost {}

describe('NaifSelect inline', () => {
  it('draws the panel open in place, with no layer', () => {
    const fixture = TestBed.createComponent(InlineHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const panel = el.querySelector('.naif-select__panel') as HTMLElement;
    const button = el.querySelector('button[role="combobox"]') as HTMLButtonElement;
    expect(panel.hidden).toBe(false);
    expect(panel.classList).toContain('naif-layer--inline');
    expect(panel.hasAttribute('popover')).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const key = (k: string) => {
      button.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      fixture.detectChanges();
    };
    const active = () =>
      document.getElementById(button.getAttribute('aria-activedescendant')!)?.textContent?.trim();
    key('ArrowUp');
    expect(active(), 'the first key starts on the chosen option').toBe('Least-loaded node');
    key('ArrowUp');
    expect(active()).toBe('Move to preferred owner');
    key('Enter');
    expect(button.textContent?.trim()).toBe('Move to preferred owner');
    expect(panel.hidden, 'stays open').toBe(false);
  });
});

/** A "None" option whose value is null, as a UIStruct application writes it (K-73). */
@Component({
  imports: [NaifField, NaifSelect, ReactiveFormsModule],
  template: `
    <naif-field label="Proxy">
      <naif-select
        [options]="proxies"
        [(value)]="proxy"
        [compareWith]="byId"
        placeholder="Choose a proxy"
      />
    </naif-field>
    <naif-field label="Mode">
      <naif-select [options]="modes" [formControl]="mode" placeholder="Choose a mode" />
    </naif-field>
    <naif-field label="Zone">
      <naif-select [options]="zones" [(value)]="zone" placeholder="Choose a zone" />
    </naif-field>
  `,
})
class NoneHost {
  proxy = signal<{ id: string } | null>(null);
  proxies: NaifOption<{ id: string } | null>[] = [
    { value: null, label: 'None' },
    { value: { id: 'p1' }, label: 'Proxy one' },
  ];
  // Written for objects: never handed a null.
  byId = (a: { id: string } | null, b: { id: string } | null) => a!.id === b!.id;
  mode = new FormControl<string | null>(null);
  modes: NaifOption<string | null>[] = [
    { value: null, label: 'Inherit' },
    { value: '', label: 'Empty' },
    { value: 'on', label: 'On' },
  ];
  zone = signal<string | null>(null);
  zones: NaifOption<string>[] = [{ value: 'a', label: 'Zone A' }];
}

describe('NaifSelect: an option whose value is null', () => {
  function none() {
    const fixture = TestBed.createComponent(NoneHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const triggers = el.querySelectorAll<HTMLButtonElement>('button[role="combobox"]');
    const value = (i: number) => triggers[i].querySelector('.naif-select__value') as HTMLElement;
    const press = (option: Element) => {
      option.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }),
      );
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, el, value, press };
  }

  it('is chosen while the value is null: its words show, not the placeholder', () => {
    const { el, value } = none();
    expect(value(0).textContent?.trim()).toBe('None');
    expect(value(0).classList).not.toContain('naif-select__value--placeholder');
    const first = el.querySelectorAll('[role="listbox"]')[0].querySelector('[role="option"]')!;
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(value(1).textContent?.trim(), 'through a form too').toBe('Inherit');
  });

  it('the placeholder shows only where no option holds the value', () => {
    const { value } = none();
    expect(value(2).textContent?.trim()).toBe('Choose a zone');
    expect(value(2).classList).toContain('naif-select__value--placeholder');
  });

  it('an empty string is a value of its own; an object still matches by compareWith', () => {
    const { fixture, host, value } = none();
    host.mode.setValue('');
    host.proxy.set({ id: 'p1' });
    fixture.detectChanges();
    expect(value(1).textContent?.trim()).toBe('Empty');
    expect(value(0).textContent?.trim()).toBe('Proxy one');
    host.proxy.set(null);
    fixture.detectChanges();
    expect(value(0).textContent?.trim()).toBe('None');
  });

  it('choosing None sets null; choosing it again changes nothing', () => {
    const { fixture, host, el, press } = none();
    host.mode.setValue('on');
    fixture.detectChanges();
    let changes = 0;
    host.mode.valueChanges.subscribe(() => changes++);
    const inherit = el.querySelectorAll('[role="listbox"]')[1].querySelector('[role="option"]')!;
    press(inherit);
    expect(host.mode.value).toBeNull();
    expect(changes).toBe(1);
    press(inherit);
    expect(changes, 'the chosen None is not chosen again').toBe(1);
  });
});

describe('NaifSelect: an empty string says nothing (K-73)', () => {
  it('an empty placeholder and emptyText draw no words; unset keeps the words', () => {
    const fixture = TestBed.createComponent(NaifSelect<string>);
    fixture.componentRef.setInput('options', []);
    fixture.componentRef.setInput('ariaLabel', 'Zone');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const value = () => el.querySelector('.naif-select__value')!.textContent!.trim();
    const empty = () => el.querySelector('.naif-listbox__empty')!.textContent!.trim();
    expect(value()).toBe('Select…');
    expect(empty()).toBe('No options');
    fixture.componentRef.setInput('placeholder', '');
    fixture.componentRef.setInput('emptyText', '');
    fixture.detectChanges();
    expect(value()).toBe('');
    expect(empty()).toBe('');
  });
});
