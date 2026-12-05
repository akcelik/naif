import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifHero, NaifHeroActions, NaifHeroMeta } from './hero';

@Component({
  imports: [NaifHero, NaifHeroMeta, NaifHeroActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <naif-hero [status]="status" [icon]="icon" [live]="live" title="All hosts in sync">
      Every host answered within the last minute.
      <span naifHeroMeta class="meta">meta</span>
      <button naifHeroActions class="act">Resync</button>
    </naif-hero>
  `,
})
class Host {
  status: NaifStatus = 'success';
  icon = '';
  live = false;
}

function setup(patch: Partial<Host> = {}) {
  const fixture = TestBed.createComponent(Host);
  Object.assign(fixture.componentInstance, patch);
  fixture.detectChanges();
  const host = fixture.nativeElement.querySelector('naif-hero') as HTMLElement;
  const hero = fixture.debugElement.query(By.directive(NaifHero)).componentInstance as NaifHero;
  return { host, hero };
}

const iconOf = (hero: NaifHero) =>
  (hero as unknown as { resolvedIcon: () => string }).resolvedIcon();

function role(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(NaifHero);
  fixture.componentRef.setInput('title', 'Cluster is degraded');
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).getAttribute('role');
}

describe('NaifHero', () => {
  it('carries its state on the host', () => {
    const { host } = setup({ status: 'critical' });
    expect(host.classList).toContain('naif-hero');
    expect(host.getAttribute('data-status')).toBe('critical');
  });

  it('is named by its heading, a real h2', () => {
    const { host } = setup();
    const id = host.getAttribute('aria-labelledby')!;
    const heading = host.querySelector(`#${id}`)!;
    expect(heading.tagName).toBe('H2');
    expect(heading.textContent).toContain('All hosts in sync');
  });

  it('puts meta and actions at the end, the rest in the description', () => {
    const { host } = setup();
    expect(host.querySelector('.naif-hero__meta .meta')).toBeTruthy();
    expect(host.querySelector('.naif-hero__actions .act')).toBeTruthy();
    expect(host.querySelector('.naif-hero__desc')?.textContent).toContain('Every host answered');
  });

  it('gives each state its own icon, and takes one given', () => {
    expect(iconOf(setup({ status: 'warning' }).hero)).toBe('warning');
    expect(iconOf(setup({ status: 'success' }).hero)).toBe('success');
    expect(iconOf(setup({ status: 'accent' }).hero)).toBe('info');
    expect(iconOf(setup({ status: 'success', icon: 'shield' }).hero)).toBe('shield');
  });

  it('is no live region by default; critical is an alert; live asks for one', () => {
    expect(role({ status: 'success' })).toBeNull();
    expect(role({ status: 'success', live: true })).toBe('status');
    expect(role({ status: 'critical' })).toBe('alert');
    expect(role({ status: 'warning' })).toBeNull();
    // A verdict a page renders as it opens says itself politely.
    expect(role({ status: 'critical', live: 'polite' })).toBe('status');
    expect(role({ status: 'warning', live: 'assertive' })).toBe('alert');
  });

  it('takes UIStruct’s heading for its title; the title wins; no native tooltip', () => {
    const fixture = TestBed.createComponent(NaifHero);
    fixture.componentRef.setInput('heading', 'Backup is failing');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h2')?.textContent?.trim()).toBe('Backup is failing');
    fixture.componentRef.setInput('title', 'Backup is late');
    fixture.detectChanges();
    expect(el.querySelector('h2')?.textContent?.trim()).toBe('Backup is late');
    expect(el.hasAttribute('title')).toBe(false);
  });
});
