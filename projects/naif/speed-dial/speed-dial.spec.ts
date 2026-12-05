import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifSpeedDial, NaifSpeedDialDirection } from './speed-dial';

@Component({
  imports: [NaifSpeedDial, NaifButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div id="frame" tabindex="-1" (keydown.escape)="outerEscapes = outerEscapes + 1">
      <naif-speed-dial icon="plus" [aria-label]="label()" [direction]="direction()">
        <button
          naif-button
          variant="ghost"
          icon="vm"
          iconOnly
          aria-label="Virtual machine"
          (click)="made.push('vm')"
        ></button>
        <button
          naif-button
          variant="ghost"
          icon="volume"
          iconOnly
          aria-label="Volume"
          disabledReason="Requires Storage Operator role"
          (click)="made.push('volume')"
        ></button>
      </naif-speed-dial>
    </div>
    <button id="elsewhere">Elsewhere</button>`,
})
class Host {
  label = signal('Create');
  direction = signal<NaifSpeedDialDirection>('up');
  made: string[] = [];
  outerEscapes = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const fab = () => el.querySelector<HTMLButtonElement>('.naif-speed-dial__fab')!;
  const panel = () => el.querySelector<HTMLElement>('.naif-speed-dial__actions')!;
  const actions = () => [...panel().querySelectorAll<HTMLButtonElement>('button')];
  const settle = () => fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, el, fab, panel, actions, settle };
}

const key = (k: string, target: Element | null = document.activeElement) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target!.dispatchEvent(event);
  return event;
};

describe('NaifSpeedDial', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a named button tied to its actions, closed at first', async () => {
    const { fab, panel, el } = await setup();
    expect(fab().getAttribute('aria-label')).toBe('Create');
    expect(fab().getAttribute('aria-expanded')).toBe('false');
    expect(fab().getAttribute('aria-controls')).toBe(panel().id);
    expect(fab().getAttribute('aria-haspopup'), 'not a menu').toBeNull();
    expect(fab().classList).toContain('naif-button--primary');
    expect(panel().hidden).toBe(true);
    expect(panel().getAttribute('role')).toBe('group');
    expect(el.querySelector('naif-speed-dial')!.hasAttribute('aria-label')).toBe(false);
  });

  it('opens and closes with its button; open, its icon is the ×', async () => {
    const { fab, panel, settle, fixture } = await setup();
    const icon = () =>
      fixture.debugElement
        .query(By.css('.naif-speed-dial__fab'))
        .query(By.directive(NaifIcon))
        .injector.get(NaifIcon)
        .name();
    expect(icon()).toBe('plus');
    fab().click();
    settle();
    expect(fab().getAttribute('aria-expanded')).toBe('true');
    expect(panel().hidden).toBe(false);
    expect(icon()).toBe('close');
    fab().click();
    settle();
    expect(fab().getAttribute('aria-expanded')).toBe('false');
    expect(panel().hidden).toBe(true);
  });

  it('says whether it is open, read-only: toggle() and close() open and close it', async () => {
    const { fixture, fab, settle } = await setup();
    const dial = fixture.debugElement
      .query(By.directive(NaifSpeedDial))
      .injector.get(NaifSpeedDial);
    expect('set' in dial.open, 'not opened from outside, past its layer').toBe(false);
    dial.toggle();
    settle();
    expect(dial.open()).toBe(true);
    expect(fab().getAttribute('aria-expanded')).toBe('true');
    dial.close();
    settle();
    expect(dial.open()).toBe(false);
  });

  it('closes when an action runs, focus back on the button', async () => {
    const { fab, actions, settle, host } = await setup();
    fab().click();
    settle();
    actions()[0].focus();
    actions()[0].click();
    settle();
    expect(host.made).toEqual(['vm']);
    expect(fab().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(fab());
  });

  it('stays open on an action that cannot run', async () => {
    const { fab, actions, settle, host } = await setup();
    fab().click();
    settle();
    actions()[1].click();
    settle();
    expect(host.made).toEqual([]);
    expect(fab().getAttribute('aria-expanded')).toBe('true');
  });

  it('closes on Esc back to its button, and keeps the Esc from what is round it', async () => {
    const { fab, actions, settle, host } = await setup();
    fab().click();
    settle();
    actions()[0].focus();
    const esc = key('Escape');
    settle();
    expect(esc.defaultPrevented).toBe(true);
    expect(fab().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(fab());
    expect(host.outerEscapes).toBe(0);
    key('Escape');
    expect(host.outerEscapes, 'closed: the Esc is not its own').toBe(1);
  });

  it('closes on a press outside', async () => {
    const { fab, settle, el } = await setup();
    fab().click();
    settle();
    el.querySelector('#elsewhere')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    settle();
    expect(fab().getAttribute('aria-expanded')).toBe('false');
  });

  it('lays the actions out along its direction', async () => {
    const { panel, settle, host } = await setup();
    expect(panel().classList).toContain('naif-speed-dial__actions--up');
    host.direction.set('left');
    settle();
    expect(panel().classList).toContain('naif-speed-dial__actions--left');
  });

  it('draws its actions open in the page with inline, on their side', async () => {
    @Component({
      imports: [NaifSpeedDial, NaifButton],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<naif-speed-dial inline direction="left">
        <button
          naif-button
          variant="ghost"
          icon="vm"
          iconOnly
          aria-label="Virtual machine"
        ></button>
      </naif-speed-dial>`,
    })
    class Inline {}
    const fixture = TestBed.createComponent(Inline);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const dial = el.querySelector('naif-speed-dial')!;
    const panel = el.querySelector<HTMLElement>('.naif-speed-dial__actions')!;
    expect(panel.hidden).toBe(false);
    expect(panel.classList).toContain('naif-layer--inline');
    expect(dial.classList).toContain('naif-speed-dial--inline');
    expect(dial.getAttribute('data-direction')).toBe('left');
    const fab = el.querySelector<HTMLButtonElement>('.naif-speed-dial__fab')!;
    fab.click();
    fixture.detectChanges();
    expect(panel.hidden).toBe(true);
  });
});
