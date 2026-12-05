import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifDrawer, NaifDrawerFooter, NaifDrawerSide, NaifDrawerSize } from './drawer';

@Component({
  imports: [NaifDrawer, NaifDrawerFooter, NaifButton],
  template: `
    <button id="opener" type="button">Edit SQL-PRD-01…</button>
    <naif-drawer
      #drawer
      [(open)]="open"
      [side]="side()"
      [size]="size()"
      [title]="title()"
      [ariaLabel]="label()"
      [dismissible]="dismissable()"
    >
      @if (body()) {
        <p>Four vCPUs, 16 GB of memory, on HV-DC2-N01.</p>
        <button id="inside" type="button">Resize…</button>
      }
      @if (footer()) {
        <ng-container naifDrawerFooter>
          <button naif-button id="cancel" variant="flat" (click)="drawer.close()">Cancel</button>
          <button naif-button id="save" variant="primary">Save</button>
        </ng-container>
      }
    </naif-drawer>
  `,
})
class Host {
  open = signal(false);
  side = signal<NaifDrawerSide>('end');
  size = signal<NaifDrawerSize>('md');
  title = signal('SQL-PRD-01');
  label = signal('');
  dismissable = signal(true);
  body = signal(true);
  footer = signal(true);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(init: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  init(host);
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const dialog = el.querySelector('dialog') as HTMLDialogElement;
  const opener = el.querySelector('#opener') as HTMLButtonElement;
  const open = async () => {
    opener.focus();
    host.open.set(true);
    await settle(fixture);
  };
  const key = (key: string, init: KeyboardEventInit = {}) => {
    const target = (document.activeElement as HTMLElement) ?? dialog;
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  return { fixture, host, el, dialog, opener, open, key };
}

describe('NaifDrawer', () => {
  afterEach(() => document.documentElement.style.removeProperty('overflow'));

  it('is a modal dialog at its edge, closed at first, with the side and size classes', async () => {
    const { dialog, open, host, fixture } = await setup((h) => h.size.set('lg'));
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.hasAttribute('open'), 'closed at first').toBe(false);
    await open();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.classList).toContain('naif-layer');
    expect(dialog.classList).toContain('naif-drawer--end');
    expect(dialog.classList).toContain('naif-drawer--lg');
    host.side.set('bottom');
    await settle(fixture);
    expect(dialog.classList).toContain('naif-drawer--bottom');
  });

  it('is named by its title, else ariaLabel, else the words; the × has a name; the host keeps no title', async () => {
    const { fixture, host, el, dialog, open } = await setup();
    await open();
    expect(dialog.getAttribute('aria-label')).toBe('SQL-PRD-01');
    expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('SQL-PRD-01');
    expect(el.querySelector('naif-drawer')!.hasAttribute('title'), 'no native tooltip').toBe(false);
    const close = dialog.querySelector('.naif-drawer__close') as HTMLButtonElement;
    expect(close.getAttribute('aria-label')).toBe('Close');
    host.title.set('');
    await settle(fixture);
    expect(dialog.getAttribute('aria-label')).toBe('Panel');
    expect(dialog.querySelector('h2'), 'no empty heading').toBeNull();
    host.label.set('Virtual machine');
    await settle(fixture);
    expect(dialog.getAttribute('aria-label')).toBe('Virtual machine');
  });

  it('sends focus to the first stop (the ×), keeps Tab inside, and gives it back on close', async () => {
    const { fixture, host, dialog, opener, open, key } = await setup();
    await open();
    const close = dialog.querySelector('.naif-drawer__close') as HTMLButtonElement;
    expect(document.activeElement).toBe(close);
    (dialog.querySelector('#save') as HTMLButtonElement).focus();
    let event = key('Tab');
    expect(event.defaultPrevented, 'wrapped').toBe(true);
    expect(document.activeElement).toBe(close);
    event = key('Tab', { shiftKey: true });
    expect(document.activeElement?.id).toBe('save');
    (dialog.querySelector('#cancel') as HTMLButtonElement).click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('with nothing that takes focus, the sheet itself has it', async () => {
    const { dialog, open } = await setup((h) => {
      h.dismissable.set(false);
      h.body.set(false);
      h.footer.set(false);
    });
    await open();
    expect(document.activeElement).toBe(dialog);
  });

  it('Esc and the scrim close a dismissible drawer', async () => {
    const { fixture, host, el, open, key } = await setup();
    await open();
    key('Escape');
    await settle(fixture);
    expect(host.open(), 'Esc').toBe(false);
    await open();
    const scrim = el.querySelector('[data-naif-scrim]') as HTMLElement;
    expect(scrim, 'a scrim of its own without showModal (jsdom)').toBeTruthy();
    scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(fixture);
    expect(host.open(), 'scrim').toBe(false);
  });

  it('one that is not dismissible has no ×, and Esc and the scrim leave it open', async () => {
    const { fixture, host, el, dialog, open, key } = await setup((h) => h.dismissable.set(false));
    await open();
    expect(dialog.querySelector('.naif-drawer__close')).toBeNull();
    const esc = key('Escape');
    expect(esc.defaultPrevented, 'the key is spent: nothing under it closes').toBe(true);
    const scrim = el.querySelector('[data-naif-scrim]') as HTMLElement;
    scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(fixture);
    expect(host.open()).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('an Esc a layer inside already used keeps it open', async () => {
    const { fixture, host, dialog, open } = await setup();
    await open();
    const inside = dialog.querySelector('#inside') as HTMLButtonElement;
    inside.addEventListener('keydown', (e) => e.preventDefault());
    inside.focus();
    inside.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect(host.open()).toBe(true);
  });

  it('locks the page while open and lets it go on close', async () => {
    const { fixture, host, open } = await setup();
    await open();
    expect(document.documentElement.style.overflow).toBe('hidden');
    host.open.set(false);
    await settle(fixture);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('draws the footer band only when it is given', async () => {
    const { fixture, host, dialog, open } = await setup();
    await open();
    expect(dialog.querySelector('.naif-drawer__foot #save')).toBeTruthy();
    host.footer.set(false);
    await settle(fixture);
    expect(dialog.querySelector('.naif-drawer__foot')).toBeNull();
  });

  it('takes UIStruct’s dismissable too; dismissible wins', () => {
    @Component({
      imports: [NaifDrawer],
      template: `
        <naif-drawer id="ui" inline title="SQL-PRD-01" [dismissable]="false" />
        <naif-drawer id="both" inline title="SQL-PRD-01" dismissible [dismissable]="false" />
      `,
    })
    class UiHost {}
    const fixture = TestBed.createComponent(UiHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('#ui .naif-drawer__close')).toBeNull();
    expect(root.querySelector('#both .naif-drawer__close')).not.toBeNull();
  });
});
