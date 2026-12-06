import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifStatus } from '@akcelik/naif/core';
import { NaifStateRibbon, NaifStateRibbonActions } from './state-ribbon';

@Component({
  imports: [NaifStateRibbon, NaifStateRibbonActions],
  template: `
    <naif-state-ribbon [status]="status()" [state]="state()" [pulse]="pulse()">
      The appliance has not answered since 15:56.
      <button naifStateRibbonActions class="act">Read now</button>
    </naif-state-ribbon>
  `,
})
class Host {
  status = signal<NaifStatus>('critical');
  state = signal('Not current');
  pulse = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement.querySelector('naif-state-ribbon') as HTMLElement;
  return { fixture, el, host: fixture.componentInstance };
}

describe('NaifStateRibbon', () => {
  it('is a named group, not a live region', async () => {
    const { el } = await setup();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('System state');
    expect(el.getAttribute('aria-live')).toBeNull();
  });

  it('says the state with a status mark in its status, the detail and the actions after', async () => {
    const { el } = await setup();
    const status = el.querySelector('naif-badge.naif-state-ribbon__state')!;
    expect(status.classList).toContain('naif-badge--critical');
    expect(status.textContent).toContain('Not current');
    expect(el.querySelector('.naif-state-ribbon__detail')?.textContent).toContain(
      'has not answered',
    );
    expect(el.querySelector('.naif-state-ribbon__actions .act')).toBeTruthy();
    expect(el.getAttribute('data-status')).toBe('critical');
  });

  it('draws no mark for a neutral condition', async () => {
    const { fixture, el, host } = await setup();
    host.status.set('neutral');
    fixture.detectChanges();
    expect(el.querySelector('naif-badge')).toBeNull();
    expect(el.querySelector('.naif-state-ribbon__state')?.textContent).toContain('Not current');
  });

  it('runs the loading line while the condition is retried', async () => {
    const { fixture, el, host } = await setup();
    expect(el.querySelector('naif-loading-line')).toBeNull();
    host.pulse.set(true);
    fixture.detectChanges();
    expect(el.querySelector('naif-loading-line')).toBeTruthy();
  });

  it('says a change of state once, politely', async () => {
    const { fixture, el, host } = await setup();
    const said = el.querySelector('.naif-state-ribbon__said')!;
    expect(said.getAttribute('aria-live')).toBe('polite');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(said.textContent).toBe('Not current');
    host.state.set('Read-only');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(said.textContent).toBe('Read-only');
  });
});

@Component({
  imports: [NaifStateRibbon, NaifStateRibbonActions],
  template: `
    <naif-state-ribbon tone="warning" state="Read-only">
      Changes are paused.
      <button naifRibbonActions class="act">Details</button>
    </naif-state-ribbon>
  `,
})
class Compat {}

describe('NaifStateRibbon, UIStruct’s names', () => {
  it('takes tone for status and naifRibbonActions for the actions', () => {
    const fixture = TestBed.createComponent(Compat);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('naif-state-ribbon') as HTMLElement;
    expect(el.getAttribute('data-status')).toBe('warning');
    expect(el.querySelector('naif-badge')!.classList).toContain('naif-badge--warning');
    expect(el.querySelector('.naif-state-ribbon__actions .act')).toBeTruthy();
  });

  it('lets status win over tone', () => {
    const fixture = TestBed.createComponent(NaifStateRibbon);
    fixture.componentRef.setInput('tone', 'warning');
    fixture.componentRef.setInput('status', 'critical');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).getAttribute('data-status')).toBe('critical');
  });

  it('carries UIStruct’s class and its tone, drawing nothing (K-69)', () => {
    const fixture = TestBed.createComponent(NaifStateRibbon);
    fixture.componentRef.setInput('tone', 'critical');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).toContain('naif-ribbon');
    expect(el.classList).toContain('naif-ribbon--critical');
    fixture.componentRef.setInput('tone', 'accent');
    fixture.detectChanges();
    expect(el.classList).toContain('naif-ribbon--accent');
    expect(el.classList).not.toContain('naif-ribbon--critical');
  });
});
