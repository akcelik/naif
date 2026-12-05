import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifLegend, NaifLegendItem } from './legend';

@Component({
  imports: [NaifLegend],
  template: `<naif-legend
    [items]="items()"
    [interactive]="interactive()"
    [appearance]="appearance()"
    (itemToggle)="toggled.push($event)"
  />`,
})
class Host {
  items = signal<NaifLegendItem[]>([
    { label: 'Running', value: 36, status: 'success' },
    { label: 'Stopped', value: 8, ink: 3 },
    { label: 'Failed', value: 0, status: 'critical', muted: true },
  ]);
  interactive = signal(false);
  appearance = signal<'legend' | 'picker'>('legend');
  toggled: string[] = [];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = (fixture.nativeElement as HTMLElement).querySelector('naif-legend') as HTMLElement;
  const set = (fn: (h: Host) => void) => {
    fn(fixture.componentInstance);
    fixture.detectChanges();
  };
  const buttons = () => [...el.querySelectorAll<HTMLButtonElement>('button')];
  return { el, host: fixture.componentInstance, set, buttons };
}

describe('NaifLegend', () => {
  it('is a list of swatch, label and value; the swatch takes a state or an ink', () => {
    const { el, buttons } = setup();
    const rows = el.querySelectorAll('li');
    expect(rows.length).toBe(3);
    expect(buttons().length, 'a key is not a control').toBe(0);
    expect(rows[0].querySelector('.naif-legend__label')?.textContent).toBe('Running');
    expect(rows[0].querySelector('.naif-legend__value')?.textContent).toBe('36');
    expect(rows[0].querySelector('.naif-legend__swatch')?.classList).toContain(
      'naif-legend__swatch--success',
    );
    expect(rows[1].querySelector('.naif-legend__swatch')?.classList).toContain(
      'naif-legend__swatch--ink-3',
    );
    expect(rows[0].querySelector('.naif-legend__swatch')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('keeps an empty category, quietly: "0 failed" is information', () => {
    const { el } = setup();
    const failed = el.querySelectorAll('li')[2];
    expect(failed.classList).toContain('naif-legend__row--muted');
    expect(failed.querySelector('.naif-legend__value')?.textContent).toBe('0');
  });

  it('interactive: each row a toggle button that says it is on or off', () => {
    const { host, set, buttons } = setup();
    set((h) => {
      h.interactive.set(true);
      h.items.update((items) => [{ ...items[0], off: true }, ...items.slice(1)]);
    });
    expect(buttons().length).toBe(3);
    expect(buttons()[0].getAttribute('aria-pressed')).toBe('false');
    expect(buttons()[0].classList).toContain('naif-legend__hit--off');
    expect(buttons()[1].getAttribute('aria-pressed')).toBe('true');
    buttons()[1].click();
    expect(host.toggled).toEqual(['Stopped']);
  });

  it('a row that cannot be switched says so and why, and does not switch', () => {
    const { el, host, set, buttons } = setup();
    set((h) => {
      h.interactive.set(true);
      h.items.set([{ label: 'vm.cpu.wait', disabled: true, reason: 'Not collected on this host' }]);
    });
    const b = buttons()[0];
    expect(b.getAttribute('aria-disabled')).toBe('true');
    expect(b.disabled, 'disabled would silence its tooltip').toBe(false);
    expect(b.hasAttribute('title')).toBe(false);
    b.click();
    expect(host.toggled).toEqual([]);
    expect(el.querySelector('[title]')).toBeNull();
  });

  it('a picker checks the picked rows and leaves the others plain', () => {
    const { el, set } = setup();
    set((h) => {
      h.interactive.set(true);
      h.appearance.set('picker');
      h.items.set([
        { label: 'CPU', off: false },
        { label: 'Memory', off: true },
      ]);
    });
    expect(el.classList).toContain('naif-legend--picker');
    const checks = el.querySelectorAll('.naif-legend__check');
    expect(checks.length).toBe(2);
    expect(checks[0].querySelector('naif-icon')).not.toBeNull();
    expect(checks[1].querySelector('naif-icon')).toBeNull();
  });
});
