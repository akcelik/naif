import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifCombobox } from './combobox';
import { NaifOption } from './option';

const OPTIONS: NaifOption<string>[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'g', label: 'Gamma' },
];

function make<T>(options: readonly NaifOption<T>[], inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifCombobox<T>);
  fixture.componentRef.setInput('options', options);
  fixture.componentRef.setInput('ariaLabel', 'Letters');
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const cmp = fixture.componentInstance;
  const el = fixture.nativeElement as HTMLElement;
  const typed = (value: string) => cmp.onType({ target: { value } } as unknown as Event);
  const key = (name: string) => cmp.onKeydown(new KeyboardEvent('keydown', { key: name }));
  const options$ = () => [...el.querySelectorAll<HTMLElement>('.naif-listbox__option')];
  return { fixture, cmp, el, typed, key, options: options$ };
}

describe('NaifCombobox', () => {
  it('filters the options by the words typed', () => {
    const { fixture, cmp, typed, options } = make(OPTIONS);
    cmp.openList();
    typed('be');
    fixture.detectChanges();
    expect(options().map((o) => o.textContent!.trim())).toEqual(['Beta']);
  });

  it('chooses with the keyboard: ArrowDown, then Enter', () => {
    const { cmp, key } = make(OPTIONS);
    let emitted: unknown;
    cmp.registerOnChange((v) => (emitted = v));
    cmp.openList();
    key('ArrowDown');
    key('Enter');
    expect(emitted).toBe('b');
    expect(cmp.open()).toBe(false);
    expect(cmp.query()).toBe('Beta');
  });

  it('the input is a combobox naming its listbox, and the active row', () => {
    const { fixture, cmp, el } = make(OPTIONS);
    const input = el.querySelector<HTMLInputElement>('.naif-combobox__input')!;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-label')).toBe('Letters');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    const list = el.querySelector('[role="listbox"]')!;
    expect(input.getAttribute('aria-controls')).toBe(list.id);
    cmp.openList();
    fixture.detectChanges();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBe(`${list.id}-0`);
  });
});

describe('NaifCombobox: groups, marks and keys', () => {
  const RICH: NaifOption<string>[] = [
    { value: 'a', label: 'Alpha', group: 'Greek' },
    { value: 'b', label: 'Beta', group: 'Greek' },
    { value: 'g', label: 'Gamma', group: 'Greek', disabled: true },
    { value: 'x', label: 'Xray', group: 'NATO' },
    { value: 'z', label: 'Zulu', group: 'NATO' },
  ];

  it('draws the group headers among their options', () => {
    const { fixture, cmp, el } = make(RICH);
    cmp.openList();
    fixture.detectChanges();
    const rows = [...el.querySelectorAll('.naif-listbox__group, .naif-listbox__option')].map((r) =>
      r.classList.contains('naif-listbox__group')
        ? `#${r.textContent!.trim()}`
        : r.textContent!.trim(),
    );
    expect(rows).toEqual(['#Greek', 'Alpha', 'Beta', 'Gamma', '#NATO', 'Xray', 'Zulu']);
  });

  it('marks the chosen option with a check', () => {
    const { fixture, cmp, options } = make(RICH);
    cmp.writeValue('b');
    cmp.openList();
    fixture.detectChanges();
    const [alpha, beta] = options();
    expect(beta.getAttribute('aria-selected')).toBe('true');
    expect(beta.querySelector('.naif-listbox__check')).toBeTruthy();
    expect(alpha.getAttribute('aria-selected')).toBe('false');
    expect(alpha.querySelector('.naif-listbox__check')).toBeNull();
  });

  it('opening puts the keys on the chosen option', () => {
    const { fixture, cmp, el } = make(RICH);
    cmp.writeValue('x');
    cmp.openList();
    fixture.detectChanges();
    expect(el.querySelector('.naif-listbox__option--active')?.textContent).toContain('Xray');
  });

  it('sets the words typed in their weight inside the labels', () => {
    const { fixture, cmp, typed, options } = make(RICH);
    cmp.openList();
    typed('am');
    fixture.detectChanges();
    expect(options()[0].querySelector('.naif-listbox__match')?.textContent).toBe('am');
  });

  it('arrows pass the unavailable, Enter on one does nothing, Home and End jump', () => {
    const { cmp, key } = make(RICH);
    let emitted: unknown = 'none';
    cmp.registerOnChange((v) => (emitted = v));
    cmp.openList();
    key('ArrowDown');
    key('ArrowDown');
    expect(cmp.activeIndex(), 'Gamma is passed').toBe(3);
    key('Home');
    expect(cmp.activeIndex()).toBe(0);
    key('End');
    expect(cmp.activeIndex()).toBe(4);
    key('ArrowDown');
    expect(cmp.activeIndex(), 'round at the end').toBe(0);
    cmp.activeIndex.set(2);
    key('Enter');
    expect(emitted).toBe('none');
    expect(cmp.open()).toBe(true);
  });

  it('clearable: the × empties the choice and goes with it', () => {
    const { fixture, cmp, el } = make(RICH, { clearable: true });
    let emitted: unknown = 'none';
    cmp.registerOnChange((v) => (emitted = v));
    cmp.writeValue('a');
    fixture.detectChanges();
    const x = el.querySelector<HTMLButtonElement>('.naif-combobox__clear')!;
    expect(x.getAttribute('aria-label')).toBe('Clear selection');
    x.click();
    fixture.detectChanges();
    expect(emitted).toBeNull();
    expect(cmp.query()).toBe('');
    expect(el.querySelector('.naif-combobox__clear')).toBeNull();
  });

  it('multiple: a pick toggles, the list stays open, the picks are chips', () => {
    const { fixture, cmp, el, key } = make(RICH, { multiple: true });
    let emitted: unknown;
    cmp.registerOnChange((v) => (emitted = v));
    cmp.openList();
    key('Enter');
    expect(emitted).toEqual(['a']);
    expect(cmp.open()).toBe(true);
    key('ArrowDown');
    key('Enter');
    expect(emitted).toEqual(['a', 'b']);
    fixture.detectChanges();
    const chips = [...el.querySelectorAll<HTMLElement>('.naif-combobox__chip')];
    expect(chips.map((c) => c.textContent!.trim())).toEqual(['Alpha', 'Beta']);
    cmp.activeIndex.set(0);
    key('Enter');
    expect(emitted).toEqual(['b']);
  });

  it('multiple: Backspace in an empty input takes the last chip, a chip × its own', () => {
    const { fixture, cmp, el, key } = make(RICH, { multiple: true });
    let emitted: unknown;
    cmp.registerOnChange((v) => (emitted = v));
    cmp.writeValue(['a', 'x']);
    fixture.detectChanges();
    key('Backspace');
    expect(emitted).toEqual(['a']);
    fixture.detectChanges();
    const remove = el.querySelector<HTMLButtonElement>('.naif-combobox__chip-remove')!;
    expect(remove.getAttribute('aria-label')).toBe('Remove Alpha');
    remove.click();
    fixture.detectChanges();
    expect(emitted).toEqual([]);
    expect(el.querySelectorAll('.naif-combobox__chip').length).toBe(0);
  });

  it('multiple: the listbox says so', () => {
    const { fixture, cmp, el } = make(RICH, { multiple: true });
    cmp.openList();
    fixture.detectChanges();
    expect(el.querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable')).toBe('true');
    expect(el.classList).toContain('naif-combobox--multiple');
  });

  it('works with ngModel in multiple', async () => {
    @Component({
      imports: [NaifCombobox, FormsModule],
      template: `<naif-combobox
        ariaLabel="Letters"
        [options]="options"
        multiple
        [ngModel]="picks()"
        (ngModelChange)="picks.set($event)"
      />`,
    })
    class MultiHost {
      options = RICH;
      picks = signal<unknown[]>(['z']);
    }
    const fixture = TestBed.createComponent(MultiHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const chips = [...el.querySelectorAll('.naif-combobox__chip')];
    expect(chips.map((c) => c.textContent!.trim())).toEqual(['Zulu']);
    el.querySelector<HTMLInputElement>('.naif-combobox__input')!.focus();
    fixture.detectChanges();
    el.querySelector<HTMLElement>('.naif-listbox__option')!.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.picks()).toEqual(['z', 'a']);
  });

  it('says emptyText when the words typed match nothing', () => {
    const { fixture, cmp, el, typed } = make(RICH, { emptyText: 'Sonuç yok' });
    cmp.openList();
    typed('qqq');
    fixture.detectChanges();
    expect(el.querySelector('.naif-listbox__empty')?.textContent).toContain('Sonuç yok');
  });

  it('without emptyText, the words say it: no match, or no options at all', () => {
    const { fixture, cmp, el, typed } = make(RICH);
    cmp.openList();
    typed('qqq');
    fixture.detectChanges();
    expect(el.querySelector('.naif-listbox__empty')?.textContent?.trim()).toBe('No match');
    fixture.componentRef.setInput('options', []);
    typed('');
    fixture.detectChanges();
    expect(el.querySelector('.naif-listbox__empty')?.textContent?.trim()).toBe('No options');
  });

  it('an empty emptyText says nothing, as UIStruct drew (K-73)', () => {
    const { fixture, cmp, el, typed } = make(RICH, { emptyText: '' });
    cmp.openList();
    typed('qqq');
    fixture.detectChanges();
    expect(el.querySelector('.naif-listbox__empty')?.textContent).toBe('');
  });
});

describe('NaifCombobox: icons, descriptions and a value of its own', () => {
  const RICH: NaifOption<string>[] = [
    { value: 'vm-01', label: 'web-01', icon: 'vm', description: '4 vCPU · 8 GiB' },
    { value: 'hv-01', label: 'node-01', icon: 'host', description: 'Rack 3' },
  ];

  it('draws the option icon and the description line', () => {
    const { fixture, cmp, options } = make(RICH);
    cmp.openList();
    fixture.detectChanges();
    const first = options()[0];
    expect(first.querySelector('.naif-listbox__icon svg')).toBeTruthy();
    expect(first.querySelector('.naif-listbox__description')?.textContent).toContain('4 vCPU');
  });

  it('draws the icon on the chips', () => {
    const { fixture, cmp, el } = make(RICH, { multiple: true });
    cmp.writeValue(['vm-01']);
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__chip .naif-combobox__chip-icon svg')).toBeTruthy();
  });

  it('allowCustomValue: a row offers the words typed, Enter takes them', () => {
    const { fixture, cmp, el, typed, key } = make(RICH, { allowCustomValue: true });
    let emitted: unknown;
    cmp.registerOnChange((v) => (emitted = v));
    cmp.openList();
    typed('db-99');
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__custom')?.textContent).toContain('Use "db-99"');
    expect(el.querySelector('.naif-listbox__empty')?.textContent, 'the row, not the line').toBe('');
    key('Enter');
    expect(emitted).toBe('db-99');
    expect(cmp.open()).toBe(false);
    expect(cmp.query()).toBe('db-99');
  });

  it('allowCustomValue: no row on an option of the same words; customText is the verb', () => {
    const { fixture, cmp, el, typed } = make(RICH, {
      allowCustomValue: true,
      customText: 'Ekle',
    });
    cmp.openList();
    typed('WEB-01');
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__custom')).toBeNull();
    typed('web-02');
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__custom')?.textContent).toContain('Ekle "web-02"');
  });

  it('allowCustomValue in multiple: appended, the list stays, no row for a pick', () => {
    const { fixture, cmp, el, typed, key } = make(RICH, {
      allowCustomValue: true,
      multiple: true,
    });
    let emitted: unknown;
    cmp.registerOnChange((v) => (emitted = v));
    cmp.openList();
    typed('db-99');
    key('Enter');
    expect(emitted).toEqual(['db-99']);
    expect(cmp.open()).toBe(true);
    typed('db-99');
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__custom')).toBeNull();
  });

  it('the keys reach the custom row', () => {
    const { cmp, typed, key } = make(RICH, { allowCustomValue: true });
    cmp.openList();
    typed('z');
    key('End');
    expect(cmp.activeIndex()).toBe(0);
    key('ArrowDown');
    expect(cmp.activeIndex()).toBe(0);
  });

  it('a value of its own is kept through closing and opening', () => {
    const { cmp, typed, key } = make(RICH, { allowCustomValue: true });
    cmp.openList();
    typed('db-99');
    key('Enter');
    cmp.openList();
    key('Escape');
    expect(cmp.query()).toBe('db-99');
  });

  it('Escape on an open list is the list’s: a dialog round it stays open', () => {
    const { cmp } = make(RICH);
    cmp.openList();
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    cmp.onKeydown(event);
    expect(cmp.open()).toBe(false);
    expect(event.cancelBubble).toBe(true);
    expect(event.defaultPrevented).toBe(true);

    const bubbling = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    cmp.onKeydown(bubbling);
    expect(bubbling.cancelBubble, 'a closed list leaves Escape alone').toBe(false);
  });
});

describe('NaifCombobox: compareWith, disabled, loading', () => {
  type Id = { id: number } | null;
  const OBJ: NaifOption<Id>[] = [
    { value: { id: 1 }, label: 'One' },
    { value: { id: 2 }, label: 'Two' },
  ];
  const byId = (a: Id, b: Id) => a?.id === b?.id;

  it('compareWith matches values that are not the same object', () => {
    const { fixture, cmp, el, options } = make(OBJ, { compareWith: byId });
    cmp.writeValue({ id: 2 });
    fixture.detectChanges();
    expect(cmp.query()).toBe('Two');
    cmp.openList();
    fixture.detectChanges();
    expect(options()[1].getAttribute('aria-selected')).toBe('true');
    expect(el.querySelector('.naif-listbox__option--active')?.textContent).toContain('Two');
  });

  it('compareWith names the chips and takes a pick off in multiple', () => {
    const { fixture, cmp, el, key } = make(OBJ, { compareWith: byId, multiple: true });
    cmp.writeValue([{ id: 1 }]);
    fixture.detectChanges();
    expect(el.querySelector('.naif-combobox__chip')?.textContent).toContain('One');
    cmp.openList();
    key('Enter');
    expect(cmp.values()).toEqual([]);
  });

  it('disabled and a form’s disable() are one', () => {
    const { fixture, cmp, el } = make(OBJ, { disabled: true });
    const input = () => el.querySelector<HTMLInputElement>('.naif-combobox__input')!;
    expect(cmp.isDisabled()).toBe(true);
    expect(input().disabled).toBe(true);
    cmp.openList();
    expect(cmp.open()).toBe(false);

    cmp.setDisabledState(false);
    expect(cmp.isDisabled(), 'the input still says so').toBe(true);

    cmp.setDisabledState(true);
    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(cmp.isDisabled(), 'the form still says so').toBe(true);
    expect(input().disabled).toBe(true);
  });

  it('loading: the panel draws the loading line and says so, no rows', () => {
    const { fixture, cmp, el } = make(OBJ, { loading: true });
    cmp.openList();
    fixture.detectChanges();
    expect(el.querySelector('naif-loading-line')).toBeTruthy();
    expect(el.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelectorAll('.naif-listbox__option').length).toBe(0);
    expect(el.querySelector('.naif-listbox__empty')?.textContent?.trim()).toBe('Loading');
  });
});

describe('NaifCombobox on a field and alone', () => {
  @Component({
    imports: [NaifCombobox, NaifField, NaifControlSizeDirective],
    template: `
      <naif-field label="Host" size="lg">
        <naif-combobox class="in" [options]="options" />
      </naif-field>
      <div naifControlSize="sm">
        <naif-combobox class="alone" ariaLabel="Tags" [options]="options" />
      </div>
    `,
  })
  class Host {
    options = OPTIONS;
  }

  it('on a field: the label is for the input, the plate is the field’s', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const host = el.querySelector('naif-combobox.in')!;
    const input = host.querySelector<HTMLInputElement>('input')!;
    const label = el.querySelector('label')!;
    expect(label.htmlFor).toBe(input.id);
    expect(host.classList).not.toContain('naif-alone');
    expect(el.querySelector('naif-field')!.getAttribute('data-naif-size')).toBe('lg');
  });

  it('alone: a plate of its own, sized by the nearest naifControlSize', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = (fixture.nativeElement as HTMLElement).querySelector('naif-combobox.alone')!;
    expect(host.classList).toContain('naif-alone');
    expect(host.getAttribute('data-naif-size')).toBe('sm');
    expect(host.querySelector('input')!.getAttribute('aria-label')).toBe('Tags');
  });
});

describe('NaifCombobox: an option whose value is null (K-73)', () => {
  const WITH_NONE: NaifOption<{ id: string } | null>[] = [
    { value: null, label: 'None' },
    { value: { id: 'a' }, label: 'Alpha' },
  ];
  // Written for objects: never handed a null.
  const byId = (a: { id: string } | null, b: { id: string } | null) => a!.id === b!.id;

  it('says the None option’s words while the value is null, and checks it', () => {
    const { fixture, cmp, el } = make(WITH_NONE, { compareWith: byId });
    cmp.writeValue(null);
    fixture.detectChanges();
    expect(cmp.query()).toBe('None');
    expect(el.querySelector('.naif-listbox__option')!.getAttribute('aria-selected')).toBe('true');
    cmp.writeValue({ id: 'a' });
    expect(cmp.query()).toBe('Alpha');
  });

  it('with no None option, null leaves the input empty', () => {
    const { cmp } = make(OPTIONS);
    cmp.writeValue(null);
    expect(cmp.query()).toBe('');
  });
});
