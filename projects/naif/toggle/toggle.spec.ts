import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifToggle } from './toggle';

@Component({
  imports: [NaifToggle, ReactiveFormsModule],
  template: `
    <naif-toggle [(checked)]="on" [disabled]="disabled()" [disabledReason]="reason()">
      Live migrate on maintenance
    </naif-toggle>
    <naif-toggle [formControl]="control">Auto-remediate</naif-toggle>
  `,
})
class Host {
  on = signal(false);
  disabled = signal(false);
  reason = signal('');
  control = new FormControl(false, { nonNullable: true });
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const hosts = el.querySelectorAll<HTMLElement>('naif-toggle');
  const inputs = el.querySelectorAll<HTMLInputElement>('naif-toggle input');
  return { fixture, host: fixture.componentInstance, hosts, inputs, input: inputs[0] };
}

describe('NaifToggle', () => {
  it('is a native checkbox with the switch role, and aria-checked follows the state', () => {
    const { input } = setup();
    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.getAttribute('aria-checked')).toBe('false');
    expect(input.closest('label')?.textContent?.trim()).toBe('Live migrate on maintenance');
  });

  it('toggles on click, writes the model and moves the knob class', () => {
    const { fixture, host, hosts, input } = setup();
    input.click();
    fixture.detectChanges();
    expect(host.on(), 'model on').toBe(true);
    expect(input.getAttribute('aria-checked')).toBe('true');
    expect(hosts[0].classList).toContain('naif-toggle--checked');

    (hosts[0].querySelector('.naif-toggle__label') as HTMLElement).click();
    fixture.detectChanges();
    expect(host.on(), 'the label is clickable').toBe(false);
    expect(input.getAttribute('aria-checked')).toBe('false');
    expect(hosts[0].classList).not.toContain('naif-toggle--checked');
  });

  it('plain disabled is the native attribute', () => {
    const { fixture, host, input } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-disabled')).toBeNull();
  });

  it('a reason alone never disables the switch (K-64)', () => {
    const { fixture, host, input } = setup();
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(input.getAttribute('aria-disabled')).toBeNull();
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    input.click();
    fixture.detectChanges();
    expect(host.on()).toBe(true);
  });

  it('a reason keeps the switch focusable, says why and blocks the change', () => {
    const { fixture, host, hosts, input } = setup();
    host.on.set(true);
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
    expect(hosts[0].classList).toContain('naif-toggle--off');

    input.click();
    fixture.detectChanges();
    expect(input.checked, 'native state unchanged').toBe(true);
    expect(host.on(), 'model unchanged').toBe(true);
    expect(input.getAttribute('aria-checked')).toBe('true');
  });

  it('works with a FormControl: reads, writes and disables', () => {
    const { fixture, host, inputs } = setup();
    const input = inputs[1];
    input.click();
    fixture.detectChanges();
    expect(host.control.value).toBe(true);
    expect(input.getAttribute('aria-checked')).toBe('true');

    host.control.setValue(false);
    fixture.detectChanges();
    expect(input.checked).toBe(false);
    expect(input.getAttribute('aria-checked')).toBe('false');

    host.control.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
  });
});
