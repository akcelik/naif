import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifMetricMeter, NaifMetricTile } from './metric-tile';

function make(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(NaifMetricTile);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('NaifMetricTile', () => {
  it('has no line round it: a transparent edge, lifted by the sheet shadow (K-80)', () => {
    const { el } = make({ label: 'CPU', value: 42 });
    const style = getComputedStyle(el);
    expect(style.borderTopColor).toBe('rgba(0, 0, 0, 0)');
    expect(style.getPropertyValue('box-shadow')).toBe('var(--nf-sheet-shadow)');
  });
  it('writes the LABEL, the value and its unit in their own spans', () => {
    const { el } = make({ label: 'CPU', value: 62, unit: '%' });
    expect(el.classList).toContain('naif-metric-tile');
    expect(el.querySelector('.naif-metric-tile__label')!.textContent).toBe('CPU');
    expect(el.querySelector('.naif-metric-tile__number')!.textContent).toBe('62');
    expect(el.querySelector('.naif-metric-tile__unit')!.textContent).toBe('%');
  });

  it('writes a number in the locale, a state as given, no reading as a dash', () => {
    expect(make({ label: 'IOPS', value: 18400 }).el.textContent).toContain('18,400');
    expect(make({ label: 'Nodes', value: '3 of 4 up' }).el.textContent).toContain('3 of 4 up');
    const none = make({ label: 'IOPS', value: null, unit: 'GB' }).el;
    expect(none.querySelector('.naif-metric-tile__figure')!.textContent!.trim()).toBe('—');
    expect(none.querySelector('.naif-metric-tile__unit'), 'no unit left alone').toBeNull();
  });

  it('draws a leading icon when asked', () => {
    expect(make({ label: 'CPU', value: 1 }).el.querySelector('.naif-metric-tile__icon')).toBeNull();
    const icon = make({ label: 'CPU', value: 1, icon: 'cpu' }).el.querySelector(
      '.naif-metric-tile__icon',
    );
    expect(icon).toBeTruthy();
  });

  it('a positive change is good, unless up is bad', () => {
    expect(
      make({ label: 'X', value: 1, delta: 5 }).el.querySelector('.naif-metric-tile__delta--up'),
    ).toBeTruthy();
    expect(
      make({ label: 'Errors', value: 3, delta: 5, invertDelta: true }).el.querySelector(
        '.naif-metric-tile__delta--down',
      ),
    ).toBeTruthy();
  });

  it('no change is the flat dash and "unchanged"', () => {
    const { fixture, el } = make({ label: 'X', value: 1, delta: 0 });
    expect(el.querySelector('.naif-metric-tile__delta--flat')).toBeTruthy();
    expect(el.querySelector('.naif-metric-tile__delta .naif-metric-tile__sr')!.textContent).toBe(
      'unchanged',
    );
    const icon = fixture.debugElement.query(By.directive(NaifIcon)).componentInstance as NaifIcon;
    expect(icon.name()).toBe('minus');
  });

  it('says the direction of the change in words; deltaAriaLabel localises it', () => {
    const down = make({ label: 'CPU', value: 62, delta: -4 }).el;
    expect(down.querySelector('.naif-metric-tile__delta')!.textContent).toContain('4%');
    expect(down.textContent).toContain('decreased by 4%');
    const local = make({
      label: 'X',
      value: 1,
      delta: 5,
      deltaAriaLabel: (d: number, s: string) => `+${d}${s}`,
    }).el;
    expect(local.textContent).toContain('+5%');
  });

  it('loading: the line, a quiet dash and aria-busy — no skeleton', () => {
    const { el } = make({ label: 'CPU', value: 62, loading: true, delta: 3 });
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('naif-loading-line')).toBeTruthy();
    expect(el.querySelector('.naif-metric-tile__figure')!.textContent!.trim()).toBe('—');
    expect(el.querySelector('.naif-metric-tile__delta')).toBeNull();
  });

  it('hides the trend when there is no data; fills the tile when there is', () => {
    expect(make({ label: 'X', value: 1 }).el.querySelector('naif-sparkline')).toBeNull();
    const spark = make({ label: 'X', value: 1, data: [1, 3, 2] }).el.querySelector(
      'naif-sparkline',
    )!;
    expect(spark.classList).toContain('naif-sparkline--fill');
    expect(spark.className, 'neutral: the ink').not.toMatch(/naif-sparkline--(accent|success)/);
    const warn = make({ label: 'X', value: 1, data: [1, 3], status: 'warning' }).el;
    expect(warn.querySelector('naif-sparkline')!.classList).toContain('naif-sparkline--warning');
  });

  it('colours the value with its status, never the frame; statusLabel says it', () => {
    const { el } = make({ label: 'Alarms', value: 3, status: 'critical', statusLabel: 'Critical' });
    expect(el.querySelector('.naif-metric-tile__value--critical')).toBeTruthy();
    expect(el.getAttribute('data-status'), 'no rail').toBeNull();
    expect(el.querySelector('.naif-metric-tile__value .naif-metric-tile__sr')!.textContent).toBe(
      'Critical: ',
    );
  });

  it('stale: grey, the ring and "as of"', () => {
    const { el } = make({
      label: 'IOPS',
      value: 18400,
      status: 'success',
      stale: true,
      asOf: '2026-12-04T11:46:00Z',
    });
    expect(el.classList).toContain('naif-metric-tile--stale');
    expect(el.querySelector('.naif-metric-tile__ring')).toBeTruthy();
    expect(el.querySelector('time')!.getAttribute('datetime')).toBe('2026-12-04T11:46:00Z');
  });

  describe('actionable tiles, the description and the meter', () => {
    function tile(inputs: Record<string, unknown>) {
      return make({ label: 'Alarms', value: 7, ...inputs });
    }

    it('a link covers the tile and names the measure', () => {
      const { el } = tile({ href: '/alarms' });
      const hit = el.querySelector<HTMLAnchorElement>('a.naif-metric-tile__hit')!;
      expect(hit.getAttribute('href')).toBe('/alarms');
      expect(hit.getAttribute('aria-label')).toBe('Alarms: 7');
      expect(el.classList).toContain('naif-metric-tile--actionable');
    });

    it('a button emits activated', () => {
      const { fixture, el } = tile({ interactive: true });
      let n = 0;
      fixture.componentInstance.activated.subscribe(() => n++);
      el.querySelector<HTMLButtonElement>('button.naif-metric-tile__hit')!.click();
      expect(n).toBe(1);
    });

    it('descriptionStatus colours only the description', () => {
      const { el } = tile({ description: '2 down', descriptionStatus: 'warning' });
      expect(el.querySelector('.naif-metric-tile__description')!.classList).toContain(
        'naif-metric-tile__description--warning',
      );
      expect(el.querySelector('.naif-metric-tile__value--neutral')).toBeTruthy();
    });

    it("takes UIStruct's caption and captionStatus; the canonical names win", () => {
      const ui = tile({ caption: '2 down', captionStatus: 'critical' }).el;
      const line = ui.querySelector('.naif-metric-tile__description')!;
      expect(line.textContent!.trim()).toBe('2 down');
      expect(line.classList).toContain('naif-metric-tile__description--critical');
      const both = tile({
        caption: 'old',
        description: 'new',
        captionStatus: 'critical',
        descriptionStatus: null,
      }).el.querySelector('.naif-metric-tile__description')!;
      expect(both.textContent!.trim()).toBe('new');
      expect(both.classList).toContain('naif-metric-tile__description--none');
    });

    it('is a plain tile by default', () => {
      const { el } = tile({});
      expect(el.querySelector('.naif-metric-tile__hit')).toBeNull();
      expect(el.classList).not.toContain('naif-metric-tile--actionable');
    });
  });

  describe('in-app navigation', () => {
    it('navigate="app" hands a plain click to activated, the rest to the browser', () => {
      const { fixture, el } = make({ label: 'Alarms', value: 3, href: '/alarms', navigate: 'app' });
      let activated = 0;
      fixture.componentInstance.activated.subscribe(() => activated++);
      const link = el.querySelector<HTMLAnchorElement>('a.naif-metric-tile__hit')!;
      const plain = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      link.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(true);
      expect(activated).toBe(1);
      for (const mod of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const) {
        const e = new MouseEvent('click', { bubbles: true, cancelable: true, [mod]: true });
        link.dispatchEvent(e);
        expect(e.defaultPrevented).toBe(false);
      }
      const middle = new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 });
      link.dispatchEvent(middle);
      expect(middle.defaultPrevented).toBe(false);
      expect(activated).toBe(1);
    });

    it('follows the link by default', () => {
      const { fixture, el } = make({ label: 'Alarms', value: 3, href: '/alarms' });
      let activated = 0;
      fixture.componentInstance.activated.subscribe(() => activated++);
      const e = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      el.querySelector('a.naif-metric-tile__hit')!.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
      expect(activated).toBe(0);
    });
  });

  describe('pressed and the small size', () => {
    const counter = (inputs: Record<string, unknown> = {}) =>
      make({ label: 'Needs your decision', value: 1, interactive: true, ...inputs });

    it('claims no pressed state until it is used as a toggle', () => {
      const plain = counter();
      expect(plain.el.querySelector('button')!.getAttribute('aria-pressed')).toBeNull();
      expect(plain.el.classList).not.toContain('naif-metric-tile--pressed');
      expect(
        counter({ pressed: false }).el.querySelector('button')!.getAttribute('aria-pressed'),
      ).toBe('false');
      const on = counter({ pressed: true });
      expect(on.el.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
      expect(on.el.classList).toContain('naif-metric-tile--pressed');
    });

    it('takes the counter size', () => {
      expect(counter().el.classList).not.toContain('naif-metric-tile--sm');
      expect(counter({ size: 'sm' }).el.classList).toContain('naif-metric-tile--sm');
    });
  });
});

@Component({
  imports: [NaifMetricTile, NaifMetricMeter],
  template: `<naif-metric-tile label="Memory" [value]="62" unit="%" description="of 80 GB">
    <span naifMetricMeter class="bar"></span>
  </naif-metric-tile>`,
})
class WithMeter {}

describe('NaifMetricMeter', () => {
  it('sits under the value and above the description', () => {
    const fixture = TestBed.createComponent(WithMeter);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const meter = el.querySelector('.naif-metric-tile__meter')!;
    expect(meter.querySelector('.bar')).toBeTruthy();
    expect(meter.previousElementSibling!.classList).toContain('naif-metric-tile__value');
    expect(meter.nextElementSibling!.classList).toContain('naif-metric-tile__description');
  });
});
