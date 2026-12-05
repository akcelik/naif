import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NAIF_COLOR_SWATCHES, NaifColorPicker } from './color-picker';

@Component({
  imports: [NaifField, NaifColorPicker, ReactiveFormsModule],
  template: `<naif-field label="Rack colour" [error]="error()">
      <naif-color-picker [formControl]="colour" />
    </naif-field>
    <naif-field label="Tag colour">
      <naif-color-picker inline [swatches]="['#7b9ec8', '#5a5a64']" [formControl]="tag" />
    </naif-field>`,
})
class Host {
  error = signal('');
  colour = new FormControl('');
  tag = new FormControl('#5A5A64');
}

/** A colour the user may not change, and why (review R-37). */
@Component({
  imports: [NaifField, NaifColorPicker],
  template: `<naif-field label="Rack colour">
    <naif-color-picker [disabled]="disabled()" disabledReason="Requires Facilities Admin role" />
  </naif-field>`,
})
class Reasoned {
  disabled = signal(true);
  readonly picker = viewChild.required(NaifColorPicker);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.append(el);
  const pickers = el.querySelectorAll<HTMLElement>('naif-color-picker');
  const trigger = (i: number) =>
    pickers[i].querySelector('.naif-color-picker__trigger') as HTMLButtonElement;
  const panel = (i: number) => pickers[i].querySelector('[role="dialog"]') as HTMLElement;
  const chips = (i: number) => [
    ...panel(i).querySelectorAll<HTMLButtonElement>('.naif-color-picker__chip'),
  ];
  return { fixture, el, host: fixture.componentInstance, trigger, panel, chips };
}

@Component({
  imports: [NaifField, NaifColorPicker, NaifControlSizeDirective],
  template: `<naif-field label="One"><naif-color-picker size="sm" /></naif-field>
    <naif-field label="Two" size="lg"><naif-color-picker /></naif-field>
    <div naifControlSize="lg">
      <naif-field label="Three"><naif-color-picker /></naif-field>
    </div>`,
})
class SizedColor {}

describe('NaifColorPicker', () => {
  afterEach(() => document.body.replaceChildren());

  it('is the field’s control: a trigger named by the label, a dialog it controls', () => {
    const { el, trigger, panel, chips } = setup();
    const t = trigger(0);
    expect(el.querySelector('label')?.getAttribute('for')).toBe(t.id);
    expect(t.getAttribute('aria-haspopup')).toBe('dialog');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.getAttribute('aria-controls')).toBe(panel(0).id);
    expect(t.textContent?.trim()).toBe('Pick a color');
    expect(panel(0).getAttribute('aria-label')).toBe('Rack colour');
    expect(chips(0).length).toBe(NAIF_COLOR_SWATCHES.length);
    expect(chips(0)[0].getAttribute('aria-label')).toBe('#7b9ec8');
    expect(chips(0)[0].style.backgroundColor).not.toBe('');
  });

  it('opens on the trigger, into the swatches; a swatch chooses, closes and gives the focus back', async () => {
    const { fixture, host, trigger, chips } = setup();
    trigger(0).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(trigger(0).getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(chips(0)[0]);
    chips(0)[4].click();
    fixture.detectChanges();
    expect(host.colour.value).toBe('#bfae6a');
    expect(trigger(0).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(0));
    expect(trigger(0).textContent?.trim()).toBe('#bfae6a');
    trigger(0).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(chips(0)[4].getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement, 'the chosen swatch takes the focus').toBe(chips(0)[4]);
  });

  it('closes on Esc, back on the trigger, choosing nothing', async () => {
    const { fixture, host, trigger } = setup();
    trigger(0).click();
    fixture.detectChanges();
    await fixture.whenStable();
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(trigger(0).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(0));
    expect(host.colour.value).toBe('');
  });

  it('takes a whole hex as it is typed, and says when one is not a colour', () => {
    const { fixture, host, panel } = setup();
    const hex = panel(1).querySelector('input') as HTMLInputElement;
    expect(hex.getAttribute('aria-label')).toBe('Hex color');
    hex.value = '#12AB9';
    hex.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.tag.value).toBe('#5A5A64');
    hex.value = '#12AB9F';
    hex.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.tag.value).toBe('#12ab9f');
    hex.value = '#12AB9G';
    hex.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(hex.getAttribute('aria-invalid')).toBe('true');
  });

  it('marks the chosen swatch whatever its case; inline draws the panel open', () => {
    const { panel, chips, trigger } = setup();
    expect(panel(1).classList.contains('naif-layer--inline')).toBe(true);
    expect(trigger(1).getAttribute('aria-expanded')).toBe('true');
    expect(chips(1)[1].classList.contains('naif-color-picker__chip--on')).toBe(true);
    expect(chips(1)[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('is off as the form says, and wires the field error', () => {
    const { fixture, el, host, trigger } = setup();
    fixture.componentInstance.error.set('Pick a colour for the rack.');
    fixture.detectChanges();
    expect(trigger(0).getAttribute('aria-invalid')).toBe('true');
    expect(trigger(0).getAttribute('aria-describedby')).toContain(
      el.querySelector('.naif-field__error')!.id,
    );
    host.colour.disable();
    fixture.detectChanges();
    expect(trigger(0).disabled).toBe(true);
    expect(
      trigger(0).getAttribute('aria-disabled'),
      'no reason: the native attribute alone',
    ).toBeNull();
    trigger(0).click();
    fixture.detectChanges();
    expect(trigger(0).getAttribute('aria-expanded')).toBe('false');
  });

  it('with a reason keeps the trigger focusable, says why and does not open (R-37)', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector('.naif-color-picker__trigger') as HTMLButtonElement;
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
    expect(fixture.componentInstance.picker().open()).toBe(false);
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
    expect(trigger.getAttribute('aria-describedby') ?? '').not.toContain(tip);
  });

  it('its open state is read-only from outside', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const open = fixture.componentInstance.picker().open;
    expect('set' in open, 'opened only by the trigger, which places and focuses it').toBe(false);
  });

  it('takes UIStruct’s size: its own wins, else the field’s, else one round it', () => {
    const fixture = TestBed.createComponent(SizedColor);
    fixture.detectChanges();
    const fields = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-field');
    expect([...fields].map((f) => f.getAttribute('data-naif-size'))).toEqual(['sm', 'lg', 'lg']);
  });

  it('opens, closes and chooses from outside, by UIStruct’s toggle and pick', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    document.body.append(fixture.nativeElement);
    const picker = fixture.componentInstance.picker();
    picker.toggle();
    fixture.detectChanges();
    expect(picker.open()).toBe(true);
    picker.pick('#7da87e');
    fixture.detectChanges();
    expect(picker.value()).toBe('#7da87e');
    expect(picker.open()).toBe(false);
  });
});
