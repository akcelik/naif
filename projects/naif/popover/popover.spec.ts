import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifPopover, NaifPopoverPlacement, NaifPopoverTrigger } from './popover';

@Component({
  imports: [NaifPopover, NaifPopoverTrigger, NaifButton],
  template: `
    <div tabindex="-1" id="page" (keydown)="pageKeys.push($any($event).key)">
      <naif-popover
        [(open)]="open"
        [trap]="trap()"
        [ariaLabel]="label()"
        [maxWidth]="maxWidth()"
        [placement]="placement()"
      >
        <button naif-button naifPopoverTrigger>3 alarms</button>
        <button type="button" class="first">Acknowledge</button>
        <button type="button" class="last">Open alarms</button>
      </naif-popover>
      <button id="outside" type="button">Elsewhere</button>
    </div>
  `,
})
class Host {
  open = signal(false);
  trap = signal(false);
  label = signal('');
  maxWidth = signal<number | null>(null);
  placement = signal<NaifPopoverPlacement>('bottom-start');
  pageKeys: string[] = [];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(init: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector<HTMLButtonElement>('[naifPopoverTrigger]')!;
  const panel = el.querySelector<HTMLElement>('.naif-popover__panel')!;
  const shown = () => !panel.hidden;
  return { fixture, host: fixture.componentInstance, el, trigger, panel, shown };
}

const esc = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

describe('NaifPopover', () => {
  it('is closed at first: a layer, hidden, named by the words', async () => {
    const { el, panel, shown } = await setup();
    expect(el.querySelector('naif-popover')!.classList).toContain('naif-popover');
    expect(panel.classList).toContain('naif-layer');
    expect(shown()).toBe(false);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Details');
    expect(panel.hasAttribute('aria-modal'), 'not modal').toBe(false);
  });

  it('the trigger button says what it opens, and opens and closes it with one click each', async () => {
    const { fixture, trigger, panel, shown, host } = await setup((h) =>
      h.label.set('Active alarms'),
    );
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-label')).toBe('Active alarms');
    trigger.click();
    await settle(fixture);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(shown()).toBe(true);
    expect(host.open(), 'two-way').toBe(true);
    trigger.click();
    await settle(fixture);
    expect(shown()).toBe(false);
  });

  it('open is two-way: the page opens and closes it too', async () => {
    const { fixture, host, shown } = await setup();
    host.open.set(true);
    await settle(fixture);
    expect(shown()).toBe(true);
    host.open.set(false);
    await settle(fixture);
    expect(shown()).toBe(false);
  });

  it('Esc closes it, gives the focus back to the trigger, and is spent there', async () => {
    const { fixture, host, trigger, shown } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    const first = esc();
    trigger.dispatchEvent(first);
    await settle(fixture);
    expect(shown()).toBe(false);
    expect(first.defaultPrevented).toBe(true);
    expect(host.pageKeys, 'a dialog under it never hears it').toEqual([]);
    expect(document.activeElement).toBe(trigger);
    trigger.dispatchEvent(esc());
    expect(host.pageKeys, 'closed, it spends nothing').toEqual(['Escape']);
  });

  it('Esc with the focus elsewhere closes it too', async () => {
    const { fixture, el, trigger, shown } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    const outside = el.querySelector<HTMLButtonElement>('#outside')!;
    outside.focus();
    outside.dispatchEvent(esc());
    await settle(fixture);
    expect(shown()).toBe(false);
    expect(document.activeElement, 'back to where it was on opening').toBe(trigger);
  });

  it('a press outside closes it and leaves the focus alone; one inside does not', async () => {
    const { fixture, el, trigger, panel, shown } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    panel.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fixture);
    expect(shown(), 'inside').toBe(true);
    el.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fixture);
    expect(shown()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('without trap it takes no focus and lets Tab go on', async () => {
    const { fixture, trigger, panel } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    expect(document.activeElement).toBe(trigger);
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    panel.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
  });

  it('with trap the focus goes in, round with Tab, and back to the trigger on any close', async () => {
    const { fixture, el, trigger, panel, shown } = await setup((h) => h.trap.set(true));
    trigger.focus();
    trigger.click();
    await settle(fixture);
    const first = el.querySelector<HTMLElement>('.first')!;
    const last = el.querySelector<HTMLElement>('.last')!;
    expect(document.activeElement).toBe(first);
    last.focus();
    last.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(first);
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(last);
    el.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fixture);
    expect(shown()).toBe(false);
    expect(document.activeElement, 'a trapped close always gives it back').toBe(trigger);
    expect(panel.contains(document.activeElement)).toBe(false);
  });

  it('maxWidth sets the panel’s own measure; none keeps the menu’s', async () => {
    const { fixture, host, panel } = await setup();
    expect(panel.style.getPropertyValue('--naif-popover-max-w')).toBe('');
    host.maxWidth.set(360);
    await settle(fixture);
    expect(panel.style.getPropertyValue('--naif-popover-max-w')).toBe('360px');
  });

  it('inline draws it open in the page with no layer', async () => {
    const fixture = TestBed.createComponent(NaifPopover);
    fixture.componentRef.setInput('inline', true);
    await settle(fixture);
    const panel = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.naif-popover__panel',
    )!;
    expect(panel.hidden).toBe(false);
    expect(panel.classList).toContain('naif-layer--inline');
  });
});
