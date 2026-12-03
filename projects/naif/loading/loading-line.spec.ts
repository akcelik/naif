import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifLoadingLine } from './loading-line';

@Component({
  imports: [NaifLoadingLine],
  template: `
    <naif-loading-line id="late" [active]="active()" label="Loading virtual machines" />
    <naif-loading-line id="now" [active]="active()" [delayed]="false" />
  `,
})
class Host {
  active = signal(false);
}

describe('NaifLoadingLine', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup() {
    const fixture = TestBed.createComponent(Host);
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    return {
      host: fixture.componentInstance,
      render,
      late: el.querySelector<HTMLElement>('#late')!,
      now: el.querySelector<HTMLElement>('#now')!,
    };
  }

  it('is an indeterminate progress bar, named, hidden while nothing loads', () => {
    const { late, now } = setup();
    expect(late.getAttribute('role')).toBe('progressbar');
    expect(late.getAttribute('aria-label')).toBe('Loading virtual machines');
    expect(now.getAttribute('aria-label'), 'a name by default').toBe('Loading');
    expect(late.hasAttribute('aria-valuenow'), 'no value: indeterminate').toBe(false);
    expect(late.hidden).toBe(true);
    expect(now.hidden).toBe(true);
  });

  it('shows only after --nf-delay-loading (400 ms); goes at once', () => {
    const { host, render, late, now } = setup();
    host.active.set(true);
    render();
    expect(now.hidden, 'undelayed: at once').toBe(false);
    vi.advanceTimersByTime(399);
    render();
    expect(late.hidden, 'a short load shows nothing').toBe(true);
    vi.advanceTimersByTime(1);
    render();
    expect(late.hidden).toBe(false);
    host.active.set(false);
    render();
    expect(late.hidden).toBe(true);
    expect(now.hidden).toBe(true);
  });

  it('a load that ends before the delay never shows', () => {
    const { host, render, late } = setup();
    host.active.set(true);
    render();
    vi.advanceTimersByTime(300);
    host.active.set(false);
    render();
    vi.advanceTimersByTime(500);
    render();
    expect(late.hidden).toBe(true);
  });
});
