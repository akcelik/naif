import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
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
    trigger(0).click();
    fixture.detectChanges();
    expect(trigger(0).getAttribute('aria-expanded')).toBe('false');
  });
});
