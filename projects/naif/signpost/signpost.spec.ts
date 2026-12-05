import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NaifButton } from '@akcelik/naif/button';
import { NaifPopover } from '@akcelik/naif/popover';
import { NaifSignpost, NaifSignpostPosition, NaifSignpostTrigger } from './signpost';

@Component({
  imports: [NaifSignpost, NaifSignpostTrigger, NaifButton],
  template: `
    <div tabindex="-1" id="page" (keydown)="pageKeys.push($any($event).key)">
      <naif-signpost [placement]="position()" ariaLabel="About live migration">
        <button naif-button size="sm" naifSignpostTrigger>Live migration</button>
        <h4>Live migration</h4>
        <p>Moves a running VM to another node without downtime.</p>
      </naif-signpost>
      <button id="outside" type="button">Elsewhere</button>
    </div>
  `,
})
class Host {
  position = signal<NaifSignpostPosition>('bottom');
  pageKeys: string[] = [];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector<HTMLButtonElement>('[naifSignpostTrigger]')!;
  const panel = el.querySelector<HTMLElement>('.naif-popover__panel')!;
  return { fixture, host: fixture.componentInstance, el, trigger, panel };
}

describe('NaifSignpost', () => {
  it('is a popover: the host class, the words in its panel, the trigger in its place', async () => {
    const { el, trigger, panel } = await setup();
    expect(el.querySelector('naif-signpost')!.classList).toContain('naif-signpost');
    expect(el.querySelector('.naif-popover__trigger')!.contains(trigger)).toBe(true);
    expect(panel.contains(el.querySelector('h4'))).toBe(true);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('About live migration');
    expect(panel.hidden).toBe(true);
  });

  it('the wrapper is inert: the button says what it opens', async () => {
    const { el, trigger, panel } = await setup();
    const wrapper = el.querySelector('.naif-popover__trigger')!;
    expect(wrapper.hasAttribute('role')).toBe(false);
    expect(wrapper.hasAttribute('tabindex')).toBe(false);
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
  });

  it('a click opens it once and another closes it; it takes no focus', async () => {
    const { fixture, trigger, panel } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    await settle(fixture);
    expect(panel.hidden).toBe(true);
  });

  it('Esc closes it, gives the focus back to the trigger, and goes no further', async () => {
    const { fixture, host, trigger, panel } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    trigger.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(host.pageKeys).toEqual([]);
  });

  it('a press outside closes it without touching the focus', async () => {
    const { fixture, el, trigger, panel } = await setup();
    trigger.focus();
    trigger.click();
    await settle(fixture);
    el.querySelector('#outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle(fixture);
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('opens on the side it is told, as the popover places it', async () => {
    const { fixture, host } = await setup();
    const popover = fixture.debugElement.query(By.directive(NaifPopover))
      .componentInstance as NaifPopover;
    expect(popover.placement()).toBe('bottom-start');
    host.position.set('top');
    await settle(fixture);
    expect(popover.placement()).toBe('top-start');
    host.position.set('right');
    await settle(fixture);
    expect(popover.placement(), 'after in the text direction').toBe('right');
  });

  it('takes UIStruct’s position too; placement wins', async () => {
    @Component({
      imports: [NaifSignpost],
      template: `
        <naif-signpost id="ui" position="top" />
        <naif-signpost id="both" placement="right" position="top" />
      `,
    })
    class UiHost {}
    const fixture = TestBed.createComponent(UiHost);
    fixture.detectChanges();
    const [ui, both] = fixture.debugElement
      .queryAll(By.directive(NaifPopover))
      .map((d) => d.componentInstance as NaifPopover);
    expect(ui.placement()).toBe('top-start');
    expect(both.placement()).toBe('right');
  });
});
