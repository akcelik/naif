import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTimeRange, NaifTimeRangePicker } from './time-range';

@Component({
  imports: [NaifTimeRangePicker],
  template: `<naif-time-range [(range)]="range" (applied)="applied.push($event)" />`,
})
class Host {
  range = signal<NaifTimeRange | null>(null);
  applied: NaifTimeRange[] = [];
  readonly picker = viewChild.required(NaifTimeRangePicker);
}

function setup(init: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = async () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const trigger = el.querySelector('.naif-time-range__trigger') as HTMLButtonElement;
  const panel = el.querySelector('.naif-time-range__panel') as HTMLElement;
  const presets = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-time-range__preset')];
  const inputs = () => [...panel.querySelectorAll<HTMLInputElement>('input')];
  const apply = () => el.querySelector('.naif-time-range__apply') as HTMLButtonElement;
  const type = (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  return {
    fixture,
    el,
    host: fixture.componentInstance,
    render,
    trigger,
    panel,
    presets,
    inputs,
    apply,
    type,
  };
}

describe('NaifTimeRangePicker', () => {
  it('a button that opens a dialog: named, collapsed, asking for a window', () => {
    const { trigger, panel } = setup();
    expect(trigger.textContent?.trim()).toBe('Select time range');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Time range');
  });

  it('opens on a press, the focus on the first quick range; a preset is pressed and closes', async () => {
    const { host, render, trigger, presets } = setup();
    trigger.click();
    await render();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(presets()[0]);
    expect(presets().map((p) => p.textContent?.trim())).toEqual([
      'Last 15 minutes',
      'Last 1 hour',
      'Last 6 hours',
      'Last 24 hours',
      'Last 7 days',
      'Last 30 days',
    ]);
    const before = Date.now();
    presets()[1].click();
    await render();
    const range = host.range()!;
    expect(range.presetId).toBe('1h');
    expect(range.to.getTime()).toBeGreaterThanOrEqual(before);
    expect(range.to.getTime() - range.from.getTime()).toBe(3_600_000);
    expect(host.applied).toEqual([range]);
    expect(host.picker().open()).toBe(false);
    expect(trigger.textContent?.trim()).toBe('Last 1 hour');
    expect(document.activeElement).toBe(trigger);
  });

  it('the chosen preset is said pressed and takes the focus on the next opening', async () => {
    const { render, trigger, presets } = setup((h) =>
      h.range.set({ from: new Date(0), to: new Date(86_400_000), presetId: '24h' }),
    );
    trigger.click();
    await render();
    const on = presets().find((p) => p.getAttribute('aria-pressed') === 'true');
    expect(on?.textContent?.trim()).toBe('Last 24 hours');
    expect(document.activeElement).toBe(on);
  });

  it('an absolute window: Apply waits for two times in order, the error said on "To"', async () => {
    const { host, el, render, trigger, inputs, apply, type } = setup();
    trigger.click();
    await render();
    const [from, to] = inputs();
    expect(from.type).toBe('datetime-local');
    expect(from.getAttribute('dir')).toBe('ltr');
    expect(el.querySelector(`label[for="${from.id}"]`)?.textContent?.trim()).toBe('From');
    expect(apply().disabled).toBe(true);
    type(from, '2026-03-04T10:00');
    type(to, '2026-03-04T09:00');
    expect(apply().disabled).toBe(true);
    expect(to.getAttribute('aria-invalid')).toBe('true');
    expect(el.textContent).toContain('"From" must be before "To".');
    type(to, '2026-03-04T12:30');
    expect(to.getAttribute('aria-invalid')).toBeNull();
    expect(apply().disabled).toBe(false);
    apply().click();
    await render();
    expect(host.range()).toEqual({
      from: new Date('2026-03-04T10:00'),
      to: new Date('2026-03-04T12:30'),
    });
    expect(host.applied.length).toBe(1);
    expect(host.picker().open()).toBe(false);
    const label = trigger.querySelector('.naif-time-range__label') as HTMLElement;
    expect(label.getAttribute('dir'), 'times read left to right').toBe('ltr');
    expect(label.textContent).toContain('→');
  });

  it('an opening starts from the window in force', async () => {
    const { render, trigger, inputs } = setup((h) =>
      h.range.set({ from: new Date('2026-03-01T08:00'), to: new Date('2026-03-02T08:00') }),
    );
    trigger.click();
    await render();
    expect(inputs().map((i) => i.value)).toEqual(['2026-03-01T08:00', '2026-03-02T08:00']);
  });

  it('Esc closes, gives the focus back and stops there', async () => {
    const { host, render, trigger, panel } = setup();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    trigger.click();
    await render();
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await render();
    document.removeEventListener('keydown', outer);
    expect(host.picker().open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(outer).not.toHaveBeenCalled();
  });

  it('refresh() resolves a quick range against now again', () => {
    const { host } = setup((h) =>
      h.range.set({ from: new Date(0), to: new Date(900_000), presetId: '15m' }),
    );
    host.picker().refresh();
    const range = host.range()!;
    expect(range.to.getTime()).toBeGreaterThan(900_000);
    expect(range.to.getTime() - range.from.getTime()).toBe(900_000);
  });
});
