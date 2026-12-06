import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { NaifMenuItem } from '@akcelik/naif/dropdown';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifSplitButton } from './split-button';

@Component({
  imports: [NaifSplitButton],
  template: `<naif-split-button
    label="Deploy"
    icon="start"
    [items]="items"
    [disabled]="disabled()"
    [disabledReason]="reason()"
    [menuLabel]="menuLabel()"
    (action)="actions = actions + 1"
    (select)="said.push(['select', $event])"
    (picked)="said.push(['picked', $event])"
  />`,
})
class Host {
  items: NaifMenuItem[] = [
    { label: 'Deploy with snapshot', icon: 'snapshot', action: () => this.ran++ },
    { divider: true },
    { label: 'Deploy paused', disabled: true, hint: 'The guest is suspended.' },
    { label: 'Force deploy', critical: true },
  ];
  readonly disabled = signal(false);
  readonly reason = signal('');
  readonly menuLabel = signal('');
  actions = 0;
  ran = 0;
  said: [string, NaifMenuItem][] = [];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const main = el.querySelector<HTMLButtonElement>('.naif-split-button__action')!;
  const more = el.querySelector<HTMLButtonElement>('.naif-split-button__more')!;
  const menu = () => el.querySelector<HTMLElement>('[role="menu"]')!;
  const entries = () => [...menu().querySelectorAll<HTMLElement>('.naif-dropdown-item')];
  return { fixture, host: fixture.componentInstance, el, main, more, menu, entries };
}

describe('NaifSplitButton (UIStruct strct-split-button)', () => {
  it('two primary plates in a split group: the action and a square chevron', () => {
    const { el, main, more } = setup();
    const group = el.querySelector('naif-button-group')!;
    expect(group.classList).toContain('naif-button-group--split');
    expect(main.classList).toContain('naif-button--primary');
    expect(more.classList).toContain('naif-button--primary');
    expect(more.classList).toContain('naif-button--icon');
    expect(main.textContent?.trim()).toBe('Deploy');
    expect(main.querySelector('naif-icon')).toBeTruthy();
  });

  it('the action fires (action) without opening the menu', () => {
    const { fixture, host, main, menu } = setup();
    main.click();
    fixture.detectChanges();
    expect(host.actions).toBe(1);
    expect(menu().hidden).toBe(true);
  });

  it('the chevron is named after the action and opens the variants', () => {
    const { fixture, more, menu, entries, el } = setup();
    expect(more.getAttribute('aria-label')).toBe('More actions: Deploy');
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    fixture.detectChanges();
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(menu().hidden).toBe(false);
    expect(entries().map((e) => e.textContent?.trim())).toEqual([
      'Deploy with snapshot',
      expect.stringContaining('Deploy paused'),
      'Force deploy',
    ]);
    expect(el.querySelectorAll('naif-dropdown-divider').length).toBe(1);
    expect(entries()[2].classList).toContain('naif-dropdown-item--critical');
  });

  it('choosing an entry says which, as select then picked, and closes; its action is not run', () => {
    const { fixture, host, more, menu, entries } = setup();
    more.click();
    fixture.detectChanges();
    entries()[2].click();
    fixture.detectChanges();
    expect(host.said.map(([name, item]) => [name, item.label])).toEqual([
      ['select', 'Force deploy'],
      ['picked', 'Force deploy'],
    ]);
    expect(host.actions).toBe(0);
    expect(menu().hidden).toBe(true);
    more.click();
    fixture.detectChanges();
    entries()[0].click();
    expect(host.ran, 'the page runs it').toBe(0);
  });

  it('an unavailable entry says why and is never chosen', () => {
    const { fixture, host, more, entries } = setup();
    more.click();
    fixture.detectChanges();
    const paused = entries()[1];
    expect(paused.getAttribute('aria-disabled')).toBe('true');
    const said = paused.getAttribute('aria-describedby')!;
    expect(document.getElementById(said)?.textContent).toBe('The guest is suspended.');
    expect(paused.hasAttribute('title')).toBe(false);
    paused.click();
    fixture.detectChanges();
    expect(host.said).toEqual([]);
  });

  it('menuLabel names the chevron', () => {
    const { fixture, host, more } = setup();
    host.menuLabel.set('Ways to deploy');
    fixture.detectChanges();
    expect(more.getAttribute('aria-label')).toBe('Ways to deploy: Deploy');
  });

  it('disabled alone: both plates out of use', () => {
    const { fixture, host, main, more } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(main.disabled).toBe(true);
    expect(more.disabled).toBe(true);
    main.click();
    expect(host.actions).toBe(0);
  });

  it('disabled with a reason: the plates keep their tab stop, say no and say why', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, main, more, menu } = setup();
      host.disabled.set(true);
      host.reason.set('Requires Compute Operator role');
      fixture.detectChanges();
      for (const plate of [main, more]) {
        expect(plate.disabled).toBe(false);
        expect(plate.getAttribute('aria-disabled')).toBe('true');
      }
      main.click();
      more.click();
      fixture.detectChanges();
      expect(host.actions).toBe(0);
      expect(menu().hidden, 'the chevron opens nothing').toBe(true);
      main.dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      const tip = TestBed.inject(NaifTooltips).element!;
      expect(tip.textContent).toContain('Requires Compute Operator role');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a reason without disabled says nothing', () => {
    const { fixture, host, main } = setup();
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(main.hasAttribute('aria-disabled')).toBe(false);
    main.click();
    expect(host.actions).toBe(1);
  });

  it('solid is accepted and draws the same plates', () => {
    const fixture = TestBed.createComponent(NaifSplitButton);
    fixture.componentRef.setInput('label', 'Power on');
    fixture.componentRef.setInput('solid', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.solid()).toBe(true);
    expect(el.querySelector('.naif-split-button__action')!.className).toBe(
      'naif-button naif-split-button__action naif-button--primary naif-btn--primary',
    );
  });
});
