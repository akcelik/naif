import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifLegend, NaifLegendItem } from './legend';

@Component({
  imports: [NaifLegend],
  template: `<naif-legend
    [items]="items()"
    [interactive]="interactive()"
    [variant]="variant()"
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
  variant = signal<'legend' | 'picker' | undefined>(undefined);
  appearance = signal<'legend' | 'picker' | undefined>(undefined);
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

  it("says why in the Naif tooltip; disabledReason wins over UIStruct's reason", () => {
    vi.useFakeTimers();
    try {
      const { set, buttons } = setup();
      const tips = TestBed.inject(NaifTooltips);
      const said = () => {
        const b = buttons()[0];
        b.dispatchEvent(new MouseEvent('pointerenter'));
        vi.advanceTimersByTime(400);
        const text = tips.element!.textContent;
        b.dispatchEvent(new MouseEvent('pointerleave'));
        return text;
      };
      set((h) => {
        h.interactive.set(true);
        h.items.set([{ label: 'vm.cpu.wait', disabled: true, reason: 'Not collected' }]);
      });
      expect(said()).toBe('Not collected');
      set((h) =>
        h.items.set([
          {
            label: 'vm.cpu.wait',
            disabled: true,
            disabledReason: 'Not collected on this host',
            reason: 'Not collected',
          },
        ]),
      );
      expect(said()).toBe('Not collected on this host');
    } finally {
      vi.useRealTimers();
    }
  });

  it('says a description beside the tooltip, for a screen reader reading the list (K-71)', () => {
    const { el, set, buttons } = setup();
    set((h) =>
      h.items.set([
        { label: 'Read latency', value: '12 ms', description: 'Time from request to response' },
        { label: 'Writes' },
      ]),
    );
    const said = el.querySelector('.naif-legend__said');
    expect(said?.textContent).toBe(', Time from request to response');
    expect(said?.parentElement?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Read latency12 ms, Time from request to response',
    );
    expect(el.querySelectorAll('.naif-legend__said').length, 'only where there is one').toBe(1);
    set((h) => {
      h.interactive.set(true);
      h.items.set([
        { label: 'Read latency', description: 'Time from request to response' },
        { label: 'vm.cpu.wait', disabled: true, disabledReason: 'Not collected on this host' },
        { label: 'Writes' },
      ]);
    });
    const [described, off, plain] = buttons();
    expect(described.getAttribute('aria-description')).toBe('Time from request to response');
    expect(off.getAttribute('aria-description'), 'why it cannot be switched').toBe(
      'Not collected on this host',
    );
    expect(plain.hasAttribute('aria-description')).toBe(false);
  });

  it('a picker checks the picked rows and leaves the others plain', () => {
    const { el, set } = setup();
    set((h) => {
      h.interactive.set(true);
      h.variant.set('picker');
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

  it("takes UIStruct's appearance when variant is not set; variant wins over it", () => {
    const { el, set } = setup();
    expect(el.classList).not.toContain('naif-legend--picker');
    set((h) => h.appearance.set('picker'));
    expect(el.classList).toContain('naif-legend--picker');
    set((h) => h.variant.set('legend'));
    expect(el.classList).not.toContain('naif-legend--picker');
  });

  it("takes UIStruct's free colour and draws the state or the ink instead", () => {
    const { el, set } = setup();
    set((h) => h.items.set([{ label: 'Read', color: 'var(--c1)', status: 'warning' }]));
    const swatch = el.querySelector<HTMLElement>('.naif-legend__swatch')!;
    expect(swatch.className).toContain('naif-legend__swatch--warning');
    expect(swatch.getAttribute('style') ?? '').not.toContain('--c1');
  });

  it('reads a UIStruct chart slot as the ink that series is drawn with (K-73)', () => {
    const { el, set } = setup();
    set((h) =>
      h.items.set([
        { label: 'A', color: 'chart-2' },
        { label: 'B', color: 'var(--chart-6)' },
        { label: 'C', color: 'var(--chart-5)' },
        { label: 'D', color: 'chart-4', status: 'critical' },
      ]),
    );
    const swatches = [...el.querySelectorAll<HTMLElement>('.naif-legend__swatch')];
    expect(swatches[0].className).toContain('naif-legend__swatch--ink-2');
    expect(swatches[1].className, 'the sixth is the second again').toContain(
      'naif-legend__swatch--ink-2',
    );
    expect(swatches[2].className, 'the fifth is the first again').not.toContain('--ink-');
    expect(swatches[3].className).toContain('naif-legend__swatch--critical');
  });
});
