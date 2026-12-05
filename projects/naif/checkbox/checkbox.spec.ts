import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NaifCheckbox } from './checkbox';

@Component({
  imports: [NaifCheckbox, ReactiveFormsModule, FormsModule],
  template: `
    <naif-checkbox
      [(checked)]="checked"
      [(indeterminate)]="indeterminate"
      [disabled]="disabled()"
      [disabledReason]="reason()"
    >
      Live migrate on maintenance
    </naif-checkbox>
    <naif-checkbox [formControl]="control">Include saved VMs</naif-checkbox>
    <naif-checkbox aria-label="Select CBS-APP-01" [(ngModel)]="selected" />
  `,
})
class Host {
  checked = signal(false);
  indeterminate = signal(false);
  disabled = signal(false);
  reason = signal('');
  control = new FormControl(true, { nonNullable: true });
  selected = false;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const hosts = el.querySelectorAll<HTMLElement>('naif-checkbox');
  const inputs = el.querySelectorAll<HTMLInputElement>('naif-checkbox input');
  return { fixture, host: fixture.componentInstance, el, hosts, inputs, input: inputs[0] };
}

describe('NaifCheckbox', () => {
  it('is a native checkbox inside its label, with the mark drawn in the template', () => {
    const { hosts, input } = setup();
    expect(input.type, 'native type').toBe('checkbox');
    expect(input.closest('label'), 'the label holds the input').toBeTruthy();
    expect(hosts[0].querySelector('.naif-checkbox__label')?.textContent?.trim()).toBe(
      'Live migrate on maintenance',
    );
    expect(hosts[0].querySelector('svg')?.getAttribute('aria-hidden'), 'decorative mark').toBe(
      'true',
    );
    expect(hosts[0].querySelector('path'), 'no mark while unchecked').toBeNull();
  });

  it('toggles on click and writes the model back', () => {
    const { fixture, host, hosts, input } = setup();
    input.click();
    fixture.detectChanges();
    expect(host.checked(), 'model after first click').toBe(true);
    expect(input.checked).toBe(true);
    expect(hosts[0].querySelector('.naif-checkbox__check'), 'check mark drawn').toBeTruthy();

    input.click();
    fixture.detectChanges();
    expect(host.checked(), 'model after second click').toBe(false);
    expect(hosts[0].querySelector('path')).toBeNull();
  });

  it('follows the model when the page sets it', () => {
    const { fixture, host, input } = setup();
    host.checked.set(true);
    fixture.detectChanges();
    expect(input.checked).toBe(true);
  });

  it('indeterminate draws the bar, sets the native property, and a toggle clears it', () => {
    const { fixture, host, hosts, input } = setup();
    host.indeterminate.set(true);
    fixture.detectChanges();
    expect(input.indeterminate, 'native property').toBe(true);
    expect(hosts[0].querySelector('.naif-checkbox__bar'), 'bar drawn').toBeTruthy();
    expect(hosts[0].querySelector('.naif-checkbox__check'), 'no check over the bar').toBeNull();

    input.click();
    fixture.detectChanges();
    expect(host.indeterminate(), 'indeterminate model cleared').toBe(false);
    expect(input.indeterminate, 'native property cleared').toBe(false);
    expect(host.checked(), 'checked after leaving indeterminate').toBe(true);
    expect(hosts[0].querySelector('.naif-checkbox__check')).toBeTruthy();
  });

  it('plain disabled is the native attribute', () => {
    const { fixture, host, hosts, input } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-disabled')).toBeNull();
    expect(hosts[0].classList).toContain('naif-checkbox--off');
  });

  it('a reason alone never disables the box (K-64)', () => {
    const { fixture, host, input } = setup();
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(input.getAttribute('aria-disabled')).toBeNull();
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    input.click();
    fixture.detectChanges();
    expect(host.checked()).toBe(true);
  });

  it('a reason keeps the box focusable, says why and blocks the change', () => {
    const { fixture, host, hosts, input } = setup();
    host.disabled.set(true);
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(input.disabled, 'stays focusable').toBe(false);
    expect(input.getAttribute('aria-disabled')).toBe('true');
    // The reason is the Naif tooltip's, for the whole row (spec §17).
    expect(input.hasAttribute('title'), 'no native title').toBe(false);
    const tips = TestBed.inject(NaifTooltips);
    expect(input.getAttribute('aria-describedby'), 'described by the tooltip').toBe(tips.id);
    (hosts[0].querySelector('label') as HTMLElement).dispatchEvent(new MouseEvent('pointerenter'));
    expect(tips.element!.textContent).toBe('Requires Compute Operator role');
    (hosts[0].querySelector('label') as HTMLElement).dispatchEvent(new MouseEvent('pointerleave'));

    input.click();
    fixture.detectChanges();
    expect(input.checked, 'native state unchanged').toBe(false);
    expect(host.checked(), 'model unchanged').toBe(false);

    (hosts[0].querySelector('label') as HTMLLabelElement).click();
    fixture.detectChanges();
    expect(host.checked(), 'a click on the label is blocked too').toBe(false);
  });

  it('works with a FormControl: reads, writes and disables', () => {
    const { fixture, host, hosts, inputs } = setup();
    const input = inputs[1];
    expect(input.checked, 'initial value from the control').toBe(true);

    input.click();
    fixture.detectChanges();
    expect(host.control.value, 'control after click').toBe(false);

    host.control.setValue(true);
    fixture.detectChanges();
    expect(input.checked, 'control written to the box').toBe(true);

    host.control.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(hosts[1].classList).toContain('naif-checkbox--off');
  });

  it('works with ngModel, and names the input from aria-label', async () => {
    const { fixture, host, hosts, inputs } = setup();
    const input = inputs[2];
    expect(input.getAttribute('aria-label')).toBe('Select CBS-APP-01');
    expect(hosts[2].getAttribute('aria-label'), 'the wrapper carries no name').toBeNull();

    input.click();
    fixture.detectChanges();
    expect(host.selected).toBe(true);

    host.selected = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(input.checked, 'ngModel written to the box').toBe(false);
  });
});
