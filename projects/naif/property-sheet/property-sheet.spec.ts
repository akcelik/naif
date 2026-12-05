import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDesc, NaifDescActions } from '@akcelik/naif/description-list';
import { NaifPropertyGrid, NaifPropertySheet } from './property-sheet';

@Component({
  imports: [NaifPropertySheet, NaifDesc, NaifDescActions, NaifPropertyGrid],
  template: `
    <naif-property-grid>
      <naif-property-sheet
        class="general"
        title="General"
        editable
        (editRequested)="asked = asked + 1"
      >
        <div naifDesc class="name" label="Name">DC2.TnD.VG.01</div>
        <div naifDesc class="id" label="Object ID" mono copyable copyLabel="Copy object ID">
          01JDZ8K4T6R2M9V3QX5HB7C1NE
        </div>
        <div naifDesc class="link" label="Cluster">
          <a href="/clusters/dc2-tnd-cl-01">DC2.TnD.CL.01</a>
        </div>
      </naif-property-sheet>
      <naif-property-sheet class="policy" title="Capacity policy" [level]="4">
        <div
          naifDesc
          class="spread"
          label="Rebalance above"
          editable
          [value]="spread()"
          unit="pts"
          hint="spread now 2.0"
          inputmode="decimal"
          (saved)="save($event)"
          (canceled)="cancels = cancels + 1"
        >
          {{ spread() }} pts
        </div>
        <div naifDesc class="qos" label="Storage QoS" status="warning">
          None
          <button type="button" naifDescActions>Assign</button>
        </div>
        <div naifDesc class="alert" label="Alert on redirected I/O" editable [value]="'On'">On</div>
      </naif-property-sheet>
    </naif-property-grid>
  `,
})
class Host {
  spread = signal(15);
  saves: string[] = [];
  cancels = 0;
  asked = 0;
  save(value: string) {
    this.saves.push(value);
    this.spread.set(Number(value));
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const sheet = (name: string) => el.querySelector(`naif-property-sheet.${name}`) as HTMLElement;
  const row = (name: string) => el.querySelector(`[naifDesc].${name}`) as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { fixture, el, sheet, row, settle };
}

const key = (target: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe('NaifPropertySheet', () => {
  let writeText: ReturnType<typeof vi.fn>;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  beforeEach(() => {
    writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  });

  it('is a sheet whose band names the group with an h3, by default', () => {
    const { sheet } = setup();
    const general = sheet('general');
    expect(general.querySelector('naif-sheet')?.classList).toContain('naif-sheet');
    expect(general.querySelector('.naif-sheet__band h3')?.textContent?.trim()).toBe('General');
    expect(sheet('policy').querySelector('.naif-sheet__band h4')?.textContent?.trim()).toBe(
      'Capacity policy',
    );
  });

  it('rows are dt / dd pairs in a <dl>, each pair in a div', () => {
    const { sheet, row } = setup();
    const dl = sheet('general').querySelector('dl') as HTMLElement;
    expect(dl).not.toBeNull();
    for (const child of Array.from(dl.children)) {
      expect(child.tagName, 'only divs in the dl').toBe('DIV');
      expect(child.firstElementChild?.tagName).toBe('DT');
      expect(child.querySelector(':scope > dd')).not.toBeNull();
    }
    expect(row('name').querySelector('dt')?.textContent?.trim()).toBe('Name');
    expect(row('name').querySelector('dd')?.textContent?.trim()).toBe('DC2.TnD.VG.01');
  });

  it('the band Edit is quiet, 28px, named after the group, and asks the page', () => {
    const { fixture, sheet } = setup();
    const edit = sheet('general').querySelector('.naif-sheet__band button') as HTMLButtonElement;
    expect(edit.textContent?.trim()).toBe('Edit');
    expect(edit.classList).toContain('naif-button--flat');
    expect(edit.classList).toContain('naif-button--sm');
    expect(edit.getAttribute('aria-label')).toBe('Edit General');
    edit.click();
    expect(fixture.componentInstance.asked).toBe(1);
    expect(sheet('policy').querySelector('.naif-sheet__band button'), 'only when editable').toBe(
      null,
    );
  });

  it('an identifier is mono, with a 28px flat button that copies it', () => {
    const { row } = setup();
    expect(row('id').classList).toContain('naif-desc--mono');
    const copy = row('id').querySelector('naif-copy button') as HTMLButtonElement;
    expect(copy.classList).toContain('naif-button--flat');
    expect(copy.classList).toContain('naif-button--sm');
    expect(copy.getAttribute('aria-label')).toBe('Copy object ID');
    copy.click();
    expect(writeText).toHaveBeenCalledWith('01JDZ8K4T6R2M9V3QX5HB7C1NE');
  });

  it('a linked object is a link in the value', () => {
    const { row } = setup();
    const link = row('link').querySelector('dd a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/clusters/dc2-tnd-cl-01');
  });

  it('a troubled value takes the state, a word for the screen reader, and its action on the right', () => {
    const { row } = setup();
    const qos = row('qos');
    expect(qos.classList).toContain('naif-desc--warning');
    const dot = qos.querySelector('dt naif-status-dot') as HTMLElement;
    expect(dot.classList, 'the dot of the state, before the label').toContain(
      'naif-status-dot--warning',
    );
    expect(dot.textContent?.trim()).toBe('Warning');
    const assign = qos.querySelector('.naif-desc__aside button') as HTMLElement;
    expect(assign.textContent?.trim()).toBe('Assign');
    expect(assign.classList).toContain('naif-desc__action');
  });

  it('an editable row has a pencil named after it', () => {
    const { row } = setup();
    const pencil = row('spread').querySelector('.naif-desc__aside button') as HTMLElement;
    expect(pencil.classList).toContain('naif-button--flat');
    expect(pencil.getAttribute('aria-label')).toBe('Edit Rebalance above');
    expect(row('spread').querySelector('input'), 'no field until it opens').toBeNull();
  });

  it('a number gets the 96px field; words get the room the row has', () => {
    const { row } = setup();
    expect(row('spread').classList).not.toContain('naif-desc--words');
    expect(row('alert').classList).toContain('naif-desc--words');
  });

  it('editing in place: the row turns, a field in focus with its unit, Save, Cancel, a hint', async () => {
    const { row, sheet, settle } = setup();
    const spread = row('spread');
    (spread.querySelector('.naif-desc__aside button') as HTMLElement).click();
    await settle();
    expect(spread.classList).toContain('naif-desc--editing');
    const input = spread.querySelector('input') as HTMLInputElement;
    expect(input.value, 'opens with the value').toBe('15');
    expect(document.activeElement, 'the field is in focus').toBe(input);
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(spread.querySelector('.naif-field__unit')?.textContent?.trim()).toBe('pts');
    const label = spread.querySelector('label') as HTMLLabelElement;
    expect(label.textContent?.trim(), 'the field is named').toBe('Rebalance above');
    expect(label.htmlFor).toBe(input.id);
    const buttons = Array.from(spread.querySelectorAll('.naif-desc__edit > button'));
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Save', 'Cancel']);
    expect(buttons[0].classList).toContain('naif-button--primary');
    expect(buttons[1].classList).toContain('naif-button--flat');
    expect(spread.querySelector('.naif-desc__hint')?.textContent?.trim()).toBe('spread now 2.0');
    const describedBy = (input.getAttribute('aria-describedby') ?? '').split(' ');
    const said = describedBy.map((id) => document.getElementById(id)?.textContent?.trim());
    expect(said, 'the hint is read with the field').toContain('spread now 2.0');
    expect(
      (spread.querySelector('.naif-desc__shown') as HTMLElement).hidden,
      'the value gives way to the field',
    ).toBe(true);
    expect(sheet('policy').querySelector('.naif-sheet__description')?.textContent?.trim()).toBe(
      '1 field editing',
    );
  });

  it('Enter saves the new value; the focus returns to the pencil', async () => {
    const { fixture, row, settle } = setup();
    const spread = row('spread');
    const pencil = spread.querySelector('.naif-desc__aside button') as HTMLElement;
    pencil.click();
    await settle();
    const input = spread.querySelector('input') as HTMLInputElement;
    input.value = '12';
    const enter = key(input, 'Enter');
    await settle();
    expect(enter.defaultPrevented, 'no form is submitted').toBe(true);
    expect(fixture.componentInstance.saves).toEqual(['12']);
    expect(spread.classList).not.toContain('naif-desc--editing');
    expect(spread.querySelector('input')).toBeNull();
    expect(spread.querySelector('dd')?.textContent).toContain('12 pts');
    expect(document.activeElement, 'back to the pencil').toBe(pencil);
  });

  it('Esc cancels: nothing is saved, the focus returns to the pencil', async () => {
    const { fixture, row, settle } = setup();
    const spread = row('spread');
    const pencil = spread.querySelector('.naif-desc__aside button') as HTMLElement;
    pencil.click();
    await settle();
    const input = spread.querySelector('input') as HTMLInputElement;
    input.value = '99';
    const esc = key(input, 'Escape');
    await settle();
    expect(esc.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.saves).toEqual([]);
    expect(fixture.componentInstance.cancels).toBe(1);
    expect(spread.classList).not.toContain('naif-desc--editing');
    expect(document.activeElement).toBe(pencil);
    expect(key(pencil, 'Escape').defaultPrevented, 'closed: Esc goes on').toBe(false);
  });

  it('Save and Cancel are buttons that do the same', async () => {
    const { fixture, row, settle } = setup();
    const spread = row('spread');
    (spread.querySelector('.naif-desc__aside button') as HTMLElement).click();
    await settle();
    (spread.querySelector('input') as HTMLInputElement).value = '18';
    (spread.querySelector('.naif-desc__edit .naif-button--primary') as HTMLElement).click();
    await settle();
    expect(fixture.componentInstance.saves).toEqual(['18']);
    (spread.querySelector('.naif-desc__aside button') as HTMLElement).click();
    await settle();
    (spread.querySelector('.naif-desc__edit .naif-button--flat') as HTMLElement).click();
    await settle();
    expect(fixture.componentInstance.cancels).toBe(1);
  });

  it('one row edits at a time: the others wait and say why', async () => {
    const { row, sheet, settle } = setup();
    (row('spread').querySelector('.naif-desc__aside button') as HTMLElement).click();
    await settle();
    const other = row('alert').querySelector('.naif-desc__aside button') as HTMLElement;
    expect(other.getAttribute('aria-disabled')).toBe('true');
    other.click();
    await settle();
    expect(row('alert').classList, 'it does not open').not.toContain('naif-desc--editing');
    expect(sheet('policy').querySelectorAll('.naif-desc--editing').length).toBe(1);
  });

  it('while a row edits, the band says so instead of offering Edit', async () => {
    const { row, sheet, settle } = setup();
    const general = sheet('general');
    expect(general.querySelector('.naif-sheet__band button')).not.toBeNull();
    // A row of the General sheet: open it from the page.
    const name = row('name');
    expect(name.querySelector('.naif-desc__aside button'), 'not editable').toBeNull();
    expect(sheet('policy').querySelector('.naif-sheet__description')?.textContent?.trim()).toBe('');
    (row('spread').querySelector('.naif-desc__aside button') as HTMLElement).click();
    await settle();
    expect(sheet('policy').querySelector('.naif-sheet__description')?.textContent?.trim()).toBe(
      '1 field editing',
    );
  });

  it('the sheets stand in a grid', () => {
    const { el } = setup();
    const grid = el.querySelector('naif-property-grid') as HTMLElement;
    expect(grid.classList).toContain('naif-property-grid');
    expect(grid.querySelectorAll('.naif-property-grid__cells > naif-property-sheet').length).toBe(
      2,
    );
  });
});

@Component({
  imports: [NaifPropertySheet, NaifDesc],
  template: `
    <naif-property-sheet title="General" editable>
      <div naifDesc label="Rebalance above" editable [value]="15" [(editing)]="open">15 pts</div>
    </naif-property-sheet>
  `,
})
class Opened {
  open = signal(true);
}

describe('NaifDesc opened by the page in a property sheet', () => {
  it('opens with the value, without taking the focus, and hides the band Edit', () => {
    const fixture = TestBed.createComponent(Opened);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('15');
    expect(document.activeElement, 'the page did not ask for the focus').not.toBe(input);
    expect(el.querySelector('.naif-sheet__band button')).toBeNull();
    expect(el.querySelector('.naif-sheet__description')?.textContent?.trim()).toBe(
      '1 field editing',
    );
  });
});
