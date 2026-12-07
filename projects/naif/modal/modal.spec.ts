import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifSelect } from '@akcelik/naif/combobox';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifConfirmDialog, NaifConfirmOptions } from '@akcelik/naif/confirm';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import {
  NaifModal,
  NaifModalCloseReason,
  NaifModalContent,
  NaifModalFooter,
  NaifModalSize,
} from './modal';

@Component({
  imports: [NaifModal, NaifModalFooter, NaifButton, NaifField, NaifInput],
  template: `
    <button id="opener" type="button">Create checkpoint…</button>
    <naif-modal
      #dlg
      title="Create checkpoint"
      [(open)]="open"
      [dismissible]="dismissible()"
      [closeOnEscape]="closeOnEscape()"
      [initialFocus]="initialFocus()"
      (closed)="reasons.push($event)"
    >
      <p>A checkpoint saves the state, data and configuration of SQL-PRD-01.</p>
      @if (withField()) {
        <naif-field label="Name"><input naif-input id="name" /></naif-field>
        <naif-field label="Filter" labelHidden
          ><input naif-input id="search" type="search"
        /></naif-field>
        <input id="plain" type="search" aria-label="Plain search" />
      }
      <naif-modal-footer description="Recorded in the audit log">
        <button naif-button id="cancel" variant="flat" (click)="dlg.close('cancel')">Cancel</button>
        <button naif-button id="action" variant="primary" (click)="dlg.close('action')">
          Create checkpoint
        </button>
      </naif-modal-footer>
    </naif-modal>
  `,
})
class Host {
  open = signal(false);
  dismissible = signal(false);
  closeOnEscape = signal<boolean | null>(null);
  withField = signal(true);
  initialFocus = signal('');
  reasons: NaifModalCloseReason[] = [];
}

@Component({
  imports: [NaifModal, NaifField, NaifInput, NaifSelect],
  template: `
    <naif-modal title="Move SQL-PRD-01" [(open)]="open">
      <input id="ghost" class="not-drawn" aria-label="Not drawn" />
      <naif-field label="Policy">
        <naif-select
          placeholder="Choose a policy"
          [options]="[{ value: 'least', label: 'Least-loaded node' }]"
        />
      </naif-field>
      <naif-field label="Note"><input naif-input id="note" /></naif-field>
      <input id="ghost-last" class="not-drawn" aria-label="Not drawn either" />
    </naif-modal>
  `,
})
class ComboFirst {
  open = signal(false);
}

/** The natural way to build a modal only while it is open (review R-30). */
@Component({
  imports: [NaifModal, NaifModalFooter, NaifButton, NaifConfirmDialog],
  template: `
    <button id="opener" type="button">Edit…</button>
    @if (editing()) {
      <naif-modal
        #dlg
        title="Edit SQL-PRD-01"
        closeOnEscape
        [(open)]="editing"
        (closed)="reasons.push($event)"
      >
        <p>Changes apply at the next restart.</p>
        <naif-modal-footer>
          <button naif-button id="cancel" variant="flat" (click)="dlg.close('cancel')">
            Cancel
          </button>
        </naif-modal-footer>
      </naif-modal>
    }
    @if (asking()) {
      <naif-confirm [options]="ask" [(open)]="asking" (answered)="answers.push($event)" />
    }
  `,
})
class Guarded {
  editing = signal(false);
  asking = signal(false);
  reasons: NaifModalCloseReason[] = [];
  answers: boolean[] = [];
  ask: NaifConfirmOptions = {
    title: 'Shut down SQL-PRD-01?',
    message: 'The guest OS receives a shutdown request.',
    confirmLabel: 'Shut down 1 VM',
  };
}

/** Counts its makings: a lazy body is made at each opening, not before. */
@Component({ selector: 'naif-test-probe', template: 'probe' })
class Probe {
  static made = 0;
  constructor() {
    Probe.made++;
  }
}

@Component({
  imports: [NaifModal, NaifModalContent, NaifModalFooter, NaifButton, NaifField, NaifInput, Probe],
  template: `
    <naif-modal #dlg title="Add host" [(open)]="open">
      <ng-template naifModalContent>
        <p>The host joins HV-DC2 at once.</p>
        <naif-test-probe />
        <form id="form" (submit)="$event.preventDefault()">
          <naif-field label="Name"><input naif-input id="host-name" /></naif-field>
          <naif-modal-footer>
            <button naif-button variant="flat" type="button" (click)="dlg.close('cancel')">
              Cancel
            </button>
            <button naif-button id="add" variant="primary" type="submit">Add host</button>
          </naif-modal-footer>
        </form>
      </ng-template>
    </naif-modal>
  `,
})
class Lazy {
  open = signal(false);
}

/** UIStruct's modal inputs, each on its own (strct-modal). */
@Component({
  imports: [NaifModal, NaifButton],
  template: `
    <button id="opener" type="button">Open</button>
    <naif-modal
      [title]="title()"
      [size]="size()"
      [chromeless]="chromeless()"
      [hideFooter]="hideFooter()"
      [draggable]="draggable()"
      [dismissible]="dismissible()"
      [closeOnEscape]="closeOnEscape()"
      [closeOnBackdrop]="closeOnBackdrop()"
      [panelClass]="panelClass()"
      [backdropClass]="backdropClass()"
      [closeLabel]="closeLabel()"
      variant="glass"
      [(open)]="open"
    >
      <h3>Assistant</h3>
      <p>Ask about SQL-PRD-01.</p>
      <ng-container naifModalFooter>
        <button naif-button id="later" variant="flat" (click)="open.set(false)">Later</button>
        <button naif-button id="done" variant="primary" (click)="open.set(false)">Done</button>
      </ng-container>
    </naif-modal>
  `,
})
class Uis {
  open = signal(false);
  title = signal('Assistant');
  size = signal<NaifModalSize>('sm');
  chromeless = signal(false);
  hideFooter = signal(false);
  draggable = signal(false);
  dismissible = signal(false);
  closeOnEscape = signal<boolean | null>(null);
  closeOnBackdrop = signal<boolean | null>(null);
  panelClass = signal('');
  backdropClass = signal('');
  closeLabel = signal('');
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(
  opts: {
    field?: boolean;
    dismissible?: boolean;
    closeOnEscape?: boolean;
    initialFocus?: string;
  } = {},
) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.withField.set(opts.field ?? true);
  host.dismissible.set(opts.dismissible ?? false);
  host.closeOnEscape.set(opts.closeOnEscape ?? null);
  host.initialFocus.set(opts.initialFocus ?? '');
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  // Drawn only while open (K-69): asked for each time.
  const dialog = () => el.querySelector('dialog') as HTMLDialogElement;
  const opener = el.querySelector('#opener') as HTMLButtonElement;
  const open = async () => {
    opener.focus();
    host.open.set(true);
    await settle(fixture);
  };
  const key = (key: string, init: KeyboardEventInit = {}) => {
    const target = (document.activeElement as HTMLElement) ?? dialog();
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  return { fixture, host, el, dialog, opener, open, key };
}

describe('NaifModal', () => {
  afterEach(() => document.documentElement.style.removeProperty('overflow'));

  it('is a native dialog, labelled by its heading and described by its first paragraph', async () => {
    const { el, dialog, open } = await setup();
    expect(dialog(), 'nothing drawn while closed').toBeNull();
    expect(el.querySelector('h2'), 'not its heading either').toBeNull();
    await open();
    expect(dialog().tagName).toBe('DIALOG');
    expect(dialog().getAttribute('aria-modal')).toBe('true');
    const heading = document.getElementById(dialog().getAttribute('aria-labelledby')!);
    expect(heading?.textContent?.trim()).toBe('Create checkpoint');
    expect(heading?.tagName).toBe('H2');
    const desc = document.getElementById(dialog().getAttribute('aria-describedby')!);
    expect(desc?.textContent).toContain('A checkpoint saves the state');
    const close = dialog().querySelector('[data-naif-modal-close]') as HTMLButtonElement;
    expect(close.getAttribute('aria-label'), 'the × has a name').toBe('Close');
    expect(dialog().querySelector('.naif-modal-footer__description')?.textContent).toBe(
      'Recorded in the audit log',
    );
  });

  it('falls back to the open attribute and a scrim of its own without showModal (jsdom)', async () => {
    const { el, dialog, open } = await setup();
    expect(el.querySelector('.naif-modal__scrim'), 'no scrim while closed').toBeNull();
    await open();
    expect(dialog().hasAttribute('open')).toBe(true);
    expect(el.querySelector('.naif-modal__scrim'), 'scrim').toBeTruthy();
  });

  it('sends focus to the first field of a form', async () => {
    const { open } = await setup();
    await open();
    expect(document.activeElement?.id).toBe('name');
  });

  it('sends focus to the footer’s first button, Cancel, when there is no field', async () => {
    const { open } = await setup({ field: false });
    await open();
    expect(document.activeElement?.id).toBe('cancel');
  });

  it('sends focus where initialFocus says', async () => {
    const { open } = await setup({ initialFocus: '#action' });
    await open();
    expect(document.activeElement?.id).toBe('action');
  });

  it('keeps Tab inside: past the last stop to the first, and back', async () => {
    const { dialog, open, key } = await setup({ field: false });
    await open();
    const close = dialog().querySelector('[data-naif-modal-close]') as HTMLButtonElement;
    const action = dialog().querySelector('#action') as HTMLButtonElement;
    action.focus();
    let event = key('Tab');
    expect(event.defaultPrevented, 'wrapped').toBe(true);
    expect(document.activeElement, 'from the last to the first').toBe(close);
    event = key('Tab', { shiftKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement, 'from the first back to the last').toBe(action);
    (dialog().querySelector('#cancel') as HTMLButtonElement).focus();
    event = key('Tab');
    expect(event.defaultPrevented, 'inside, the browser moves on').toBe(false);
  });

  it('closes on Esc when asked to, says why, and gives focus back to the opener', async () => {
    const { fixture, host, el, dialog, opener, open, key } = await setup({ closeOnEscape: true });
    await open();
    expect(document.documentElement.style.overflow, 'page locked').toBe('hidden');
    key('Escape');
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(dialog(), 'gone once closed').toBeNull();
    expect(el.querySelector('.naif-modal__scrim')).toBeNull();
    expect(host.reasons).toEqual(['escape']);
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.style.overflow, 'page free').toBe('');
    expect(document.body.style.paddingRight, 'no padding without a scrollbar').toBe('');
  });

  it('holds Esc but stays open unless dismissible or closeOnEscape (UIStruct)', async () => {
    const { fixture, host, open, key } = await setup();
    await open();
    const event = key('Escape');
    await settle(fixture);
    expect(event.defaultPrevented, 'the key is the modal’s').toBe(true);
    expect(host.open(), 'half a form is not lost').toBe(true);
    expect(host.reasons).toEqual([]);
  });

  it('closes on Esc when dismissible', async () => {
    const { fixture, host, open, key } = await setup({ dismissible: true });
    await open();
    key('Escape');
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['escape']);
  });

  it('leaves Esc to a search field that clears itself', async () => {
    const { fixture, host, dialog, open, key } = await setup({ closeOnEscape: true });
    await open();
    const search = dialog().querySelector('#search') as HTMLInputElement;
    search.value = 'sql';
    search.focus();
    key('Escape');
    await settle(fixture);
    expect(search.value, 'cleared').toBe('');
    expect(host.open(), 'still open').toBe(true);
  });

  it('leaves Esc to a plain search field too, and to an IME finishing a word', async () => {
    const { fixture, host, dialog, open, key } = await setup({ closeOnEscape: true });
    await open();
    const plain = dialog().querySelector('#plain') as HTMLInputElement;
    plain.value = 'sql';
    plain.focus();
    const event = key('Escape');
    await settle(fixture);
    expect(event.defaultPrevented, 'the browser clears it').toBe(false);
    expect(host.open(), 'still open').toBe(true);
    (dialog().querySelector('#name') as HTMLInputElement).focus();
    key('Escape', { isComposing: true });
    await settle(fixture);
    expect(host.open(), 'the key ended a composition').toBe(true);
  });

  it('opens on the first field drawn — a combobox too — and Tab skips what is not drawn', async () => {
    // jsdom draws nothing; the browser's checkVisibility says what is drawn.
    const proto = HTMLElement.prototype as unknown as { checkVisibility?: () => boolean };
    const had = proto.checkVisibility;
    proto.checkVisibility = function (this: HTMLElement) {
      return !this.classList.contains('not-drawn');
    };
    try {
      const fixture = TestBed.createComponent(ComboFirst);
      fixture.detectChanges();
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      const combo = el.querySelector<HTMLElement>('[role="combobox"]')!;
      expect(document.activeElement, 'the combobox, not the hidden input').toBe(combo);
      el.querySelector<HTMLElement>('#note')!.focus();
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(tab);
      expect(tab.defaultPrevented, 'the last drawn stop wraps round').toBe(true);
      expect(document.activeElement).not.toBe(el.querySelector('#ghost-last'));
    } finally {
      if (had) proto.checkVisibility = had;
      else Reflect.deleteProperty(proto, 'checkVisibility');
    }
  });

  it('closes on the ×', async () => {
    const { fixture, host, dialog, opener, open } = await setup();
    await open();
    (dialog().querySelector('[data-naif-modal-close]') as HTMLButtonElement).click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['close-button']);
    expect(document.activeElement).toBe(opener);
  });

  it('passes the page’s own reasons through close()', async () => {
    const { fixture, host, dialog, open } = await setup();
    await open();
    (dialog().querySelector('#action') as HTMLButtonElement).click();
    await settle(fixture);
    expect(host.reasons).toEqual(['action']);
  });

  const pressScrim = (scrim: Element) => {
    scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  it('stays open on a scrim press unless dismissible', async () => {
    const { fixture, host, el, open } = await setup();
    await open();
    pressScrim(el.querySelector('.naif-modal__scrim')!);
    await settle(fixture);
    expect(host.open(), 'a form keeps its input').toBe(true);
    expect(host.reasons).toEqual([]);
  });

  it('closes on a scrim press when dismissible', async () => {
    const { fixture, host, el, open } = await setup({ dismissible: true });
    await open();
    pressScrim(el.querySelector('.naif-modal__scrim')!);
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['scrim']);
  });

  it("says its role; an Esc from nowhere and a click on the overlay close it, as UIStruct's (K-69)", async () => {
    const { fixture, host, el, dialog, open } = await setup({ dismissible: true });
    await open();
    expect(dialog().getAttribute('role')).toBe('dialog');
    const esc = () =>
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
    esc();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['escape']);

    await open();
    (el.querySelector('.naif-modal__overlay') as HTMLElement).click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['escape', 'scrim']);

    host.dismissible.set(false);
    await open();
    esc();
    (el.querySelector('.naif-modal__overlay') as HTMLElement).click();
    await settle(fixture);
    expect(host.open(), 'not dismissible: neither closes it').toBe(true);
  });

  it('leaves an Esc from nowhere to the modal on top, and one on another surface to it', async () => {
    @Component({
      imports: [NaifModal],
      template: `
        <naif-modal title="Under" [(open)]="under" dismissible><p>Under</p></naif-modal>
        <naif-modal title="Over" [(open)]="over" dismissible><p>Over</p></naif-modal>
      `,
    })
    class Stacked {
      under = signal(false);
      over = signal(false);
    }
    const fixture = TestBed.createComponent(Stacked);
    const host = fixture.componentInstance;
    host.under.set(true);
    await settle(fixture);
    host.over.set(true);
    await settle(fixture);
    const menu = document.body.appendChild(document.createElement('div'));
    menu.setAttribute('role', 'menu');
    menu.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect([host.under(), host.over()], "the menu's own").toEqual([true, true]);
    menu.remove();
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect([host.under(), host.over()]).toEqual([true, false]);
  });

  it('keeps focus inside on a scrim press', async () => {
    const { el, open } = await setup();
    await open();
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    el.querySelector('.naif-modal__scrim')!.dispatchEvent(down);
    expect(down.defaultPrevented, 'focus does not move to the scrim').toBe(true);
    expect(document.activeElement?.id).toBe('name');
  });

  it('does not count a drag that ends on the scrim', async () => {
    const { fixture, host, el, dialog, open } = await setup({ dismissible: true });
    await open();
    dialog()
      .querySelector('#name')!
      .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    el.querySelector('.naif-modal__scrim')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await settle(fixture);
    expect(host.open()).toBe(true);
  });

  describe('a page’s guard on the overlay’s click (UIStruct’s backdrop)', () => {
    /** As an app writes it: on the document, in the capture phase. */
    const guard = (el: HTMLElement, how: 'stop' | 'prevent') => {
      const fn = (ev: Event) => {
        const overlay = el.querySelector('.naif-modal__overlay');
        if (overlay && ev.target === overlay) {
          if (how === 'stop') ev.stopPropagation();
          else ev.preventDefault();
        }
      };
      document.addEventListener('click', fn, true);
      return () => document.removeEventListener('click', fn, true);
    };

    for (const how of ['stop', 'prevent'] as const) {
      it(`keeps a dismissible modal open on a scrim press (${how}); Esc still closes it`, async () => {
        const { fixture, host, el, open, key } = await setup({ dismissible: true });
        await open();
        const off = guard(el, how);
        try {
          pressScrim(el.querySelector('.naif-modal__scrim')!);
          await settle(fixture);
          expect(host.open(), 'the input is kept').toBe(true);
          expect(host.reasons).toEqual([]);
          key('Escape');
          await settle(fixture);
          expect(host.open()).toBe(false);
          expect(host.reasons).toEqual(['escape']);
        } finally {
          off();
        }
      });
    }

    it('without a guard the press closes it once, and the page hears one click, the overlay’s', async () => {
      const { fixture, host, el, open } = await setup({ dismissible: true });
      await open();
      const overlay = el.querySelector('.naif-modal__overlay');
      const heard: EventTarget[] = [];
      const listen = (ev: Event) => heard.push(ev.target!);
      el.addEventListener('click', listen);
      pressScrim(el.querySelector('.naif-modal__scrim')!);
      el.removeEventListener('click', listen);
      await settle(fixture);
      expect(host.open()).toBe(false);
      expect(host.reasons).toEqual(['scrim']);
      expect(heard).toEqual([overlay]);
    });

    it('a drag that ends on the scrim says nothing to the guard, and closes nothing', async () => {
      const { fixture, host, el, dialog, open } = await setup({ dismissible: true });
      await open();
      const heard: EventTarget[] = [];
      const listen = (ev: Event) => heard.push(ev.target!);
      document.addEventListener('click', listen, true);
      dialog()
        .querySelector('#name')!
        .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      el.querySelector('.naif-modal__scrim')!.dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      );
      document.removeEventListener('click', listen, true);
      await settle(fixture);
      expect(host.open()).toBe(true);
      expect(heard.map((t) => (t as Element).className)).not.toContain('naif-modal__overlay');
    });

    it('a press on a modal opened inside another closes only that one', async () => {
      @Component({
        imports: [NaifModal],
        template: `
          <naif-modal title="Outer" [(open)]="outer" dismissible>
            <p>Outer</p>
            <naif-modal title="Inner" [(open)]="inner" dismissible><p>Inner</p></naif-modal>
          </naif-modal>
        `,
      })
      class Nested {
        outer = signal(true);
        inner = signal(false);
      }
      const fixture = TestBed.createComponent(Nested);
      await settle(fixture);
      fixture.componentInstance.inner.set(true);
      await settle(fixture);
      const scrims = fixture.nativeElement.querySelectorAll('.naif-modal__scrim');
      expect(scrims.length).toBe(2);
      pressScrim(scrims[1]);
      await settle(fixture);
      expect(fixture.componentInstance.inner()).toBe(false);
      expect(fixture.componentInstance.outer(), 'the outer one stays').toBe(true);
    });
  });

  it('says "api" when the page closes it through the model', async () => {
    const { fixture, host, open } = await setup();
    await open();
    host.open.set(false);
    await settle(fixture);
    expect(host.reasons).toEqual(['api']);
  });

  describe('written under @if, closed by its own flag (R-30)', () => {
    it('still says why it closed — Esc, or a footer button — and gives focus back', async () => {
      const fixture = TestBed.createComponent(Guarded);
      const host = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;
      const opener = el.querySelector<HTMLButtonElement>('#opener')!;
      opener.focus();
      host.editing.set(true);
      await settle(fixture);
      const dialog = el.querySelector('dialog')!;
      expect(dialog.hasAttribute('open')).toBe(true);
      dialog.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await settle(fixture);
      expect(el.querySelector('naif-modal'), 'gone with its flag').toBeNull();
      expect(host.reasons).toEqual(['escape']);
      expect(document.activeElement).toBe(opener);
      expect(document.documentElement.style.overflow, 'page free').toBe('');

      host.editing.set(true);
      await settle(fixture);
      el.querySelector<HTMLButtonElement>('#cancel')!.click();
      await settle(fixture);
      expect(host.reasons).toEqual(['escape', 'cancel']);
    });

    it('a confirmation still answers', async () => {
      const fixture = TestBed.createComponent(Guarded);
      const host = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;
      host.asking.set(true);
      await settle(fixture);
      el.querySelector<HTMLButtonElement>('[data-naif-confirm-action]')!.click();
      await settle(fixture);
      expect(el.querySelector('naif-confirm')).toBeNull();
      expect(host.answers).toEqual([true]);
    });
  });

  describe('a body built only while open (naifModalContent)', () => {
    it('is made at each opening and taken down at each close', async () => {
      Probe.made = 0;
      const fixture = TestBed.createComponent(Lazy);
      const host = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;
      await settle(fixture);
      expect(Probe.made, 'nothing made while closed').toBe(0);
      expect(el.querySelector('#host-name')).toBeNull();
      host.open.set(true);
      await settle(fixture);
      expect(Probe.made).toBe(1);
      const dialog = el.querySelector('dialog')!;
      expect(document.activeElement, 'focus on its first field').toBe(
        el.querySelector('#host-name'),
      );
      expect(document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent).toBe(
        'The host joins HV-DC2 at once.',
      );
      host.open.set(false);
      await settle(fixture);
      expect(el.querySelector('#host-name'), 'taken down').toBeNull();
      host.open.set(true);
      await settle(fixture);
      expect(Probe.made, 'a fresh body').toBe(2);
    });

    it('takes the structural form too, as UIStruct’s [strctModalContent] does', async () => {
      @Component({
        imports: [NaifModal, NaifModalContent],
        template: `<naif-modal title="Add host" [(open)]="open">
          <p class="body" *naifModalContent>Built while open.</p>
        </naif-modal>`,
      })
      class Starred {
        open = signal(false);
      }
      const fixture = TestBed.createComponent(Starred);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.body')).toBeNull();
      fixture.componentInstance.open.set(true);
      await settle(fixture);
      expect(el.querySelector('.body')?.textContent).toBe('Built while open.');
    });

    it('a footer written inside a form stays at the foot of the body (R-31)', async () => {
      const fixture = TestBed.createComponent(Lazy);
      fixture.componentInstance.open.set(true);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      const footer = el.querySelector<HTMLElement>('.naif-modal-footer')!;
      expect(footer.closest('form'), 'where it was written: Add host submits').not.toBeNull();
      expect(getComputedStyle(footer).position, 'holds the bottom while the body scrolls').toBe(
        'sticky',
      );
    });
  });

  describe('with showModal', () => {
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    const calls: string[] = [];
    beforeEach(() => {
      calls.length = 0;
      proto['showModal'] = function (this: HTMLDialogElement) {
        calls.push('showModal');
        this.setAttribute('open', '');
      };
      proto['close'] = function (this: HTMLDialogElement) {
        calls.push('close');
        this.removeAttribute('open');
      };
    });
    afterEach(() => {
      delete proto['showModal'];
      delete proto['close'];
    });

    it('opens in the top layer and draws no scrim of its own', async () => {
      const { fixture, host, el, open } = await setup();
      await open();
      expect(calls).toEqual(['showModal']);
      expect(el.querySelector('.naif-modal__scrim')).toBeNull();
      host.open.set(false);
      await settle(fixture);
      // The page's flag takes the dialog out of the page, and the browser
      // out of the top layer with it (K-69).
      expect(calls).toEqual(['showModal']);
      expect(el.querySelector('dialog')).toBeNull();
    });

    it('turns the platform’s cancel (Esc in the top layer) into its own close', async () => {
      const { fixture, host, dialog, open } = await setup({ closeOnEscape: true });
      await open();
      const cancel = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(cancel);
      await settle(fixture);
      expect(cancel.defaultPrevented).toBe(true);
      expect(host.open()).toBe(false);
      expect(host.reasons).toEqual(['escape']);
    });

    it('a press on the browser’s backdrop is a click on the overlay, which a page’s guard holds', async () => {
      const { fixture, host, el, dialog, open } = await setup({ dismissible: true });
      // The dialog's box is 0 × 0 in jsdom: a press at (10, 10) is outside it.
      const press = () => {
        const at = { bubbles: true, cancelable: true, clientX: 10, clientY: 10 };
        dialog().dispatchEvent(new MouseEvent('pointerdown', at));
        dialog().dispatchEvent(new MouseEvent('click', at));
      };
      await open();
      const stop = (ev: Event) => {
        if (ev.target === el.querySelector('.naif-modal__overlay')) ev.stopPropagation();
      };
      document.addEventListener('click', stop, true);
      try {
        press();
        await settle(fixture);
        expect(host.open(), 'held by the guard').toBe(true);
      } finally {
        document.removeEventListener('click', stop, true);
      }
      press();
      await settle(fixture);
      expect(host.open()).toBe(false);
      expect(host.reasons).toEqual(['scrim']);
    });

    it('holds the platform’s cancel and stays open when it may not close on Esc', async () => {
      const { fixture, host, dialog, open } = await setup();
      await open();
      const cancel = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(cancel);
      await settle(fixture);
      expect(cancel.defaultPrevented).toBe(true);
      expect(host.open()).toBe(true);
      host.open.set(false);
      await settle(fixture);
    });
  });

  describe('UIStruct’s inputs', () => {
    async function make(set: (h: Uis) => void = () => undefined) {
      const fixture = TestBed.createComponent(Uis);
      const host = fixture.componentInstance;
      set(host);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      el.querySelector<HTMLButtonElement>('#opener')!.focus();
      host.open.set(true);
      await settle(fixture);
      const dialog = el.querySelector('dialog') as HTMLDialogElement;
      return { fixture, host, el, dialog };
    }
    const escape = (target: Element) => {
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      target.dispatchEvent(e);
      return e;
    };
    const pressScrim = (scrim: Element) => {
      scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    };

    it('is sm by default; md, lg and xl', async () => {
      const { fixture, host, dialog } = await make();
      expect(dialog.classList).toContain('naif-modal--sm');
      host.size.set('md');
      await settle(fixture);
      expect(dialog.classList).not.toContain('naif-modal--sm');
      expect(dialog.classList).not.toContain('naif-modal--lg');
      host.size.set('lg');
      await settle(fixture);
      expect(dialog.classList).toContain('naif-modal--lg');
      host.size.set('xl');
      await settle(fixture);
      expect(dialog.classList).toContain('naif-modal--xl');
      expect(dialog.classList).not.toContain('naif-modal--lg');
    });

    it('xl is its token; chromeless is its wizard’s width, a summary adding to it (K-72)', async () => {
      await make();
      const css = [...document.querySelectorAll('style')]
        .map((s) => s.textContent)
        .join(' ')
        .replace(/\s+/g, ' ');
      expect(css).toContain(
        'dialog:where(.naif-modal) { width: 100%; max-width: min(var(--naif-modal-w), calc(100vw - 40px)); height: fit-content; max-height: calc(100vh - 96px); --naif-modal-w: var(--nf-dialog-w-m); }',
      );
      expect(css).toContain(
        'dialog:where(.naif-modal--sm) { --naif-modal-w: var(--nf-dialog-w-s); }',
      );
      expect(css).toContain(
        'dialog:where(.naif-modal--lg) { --naif-modal-w: var(--nf-dialog-w-l); }',
      );
      expect(css).toContain(
        'dialog:where(.naif-modal--xl, .naif-modal--chromeless) { --naif-modal-w: var(--nf-dialog-w-xl); }',
      );
      expect(css).toContain(
        'dialog:where(.naif-modal--chromeless:has(.naif-wizard__frame--summary)) { --naif-modal-w: calc(var(--nf-dialog-w-xl) + 220px); }',
      );
    });

    it('sizes itself at no weight: a page’s rule on the dialog, one class enough, wins (UIStruct)', async () => {
      await make();
      const sheet = [...document.querySelectorAll('style')]
        .map((s) => s.textContent ?? '')
        .find((t) => t.includes('.naif-modal__overlay'))!
        .replace(/\/\*[\s\S]*?\*\//g, '');
      const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({
        sel: sel.trim().replace(/\s+/g, ' '),
        body,
      }));
      const sizing = /(^|;)\s*(width|max-width|height|max-height|--naif-modal-w)\s*:/;
      const onDialog = (sel: string) =>
        /^(dialog|\.naif-layer)?(:where\()?\.naif-modal(--[a-z]+)?\b/.test(sel) &&
        !sel.includes('--inline') &&
        !/ /.test(sel.replace(/:where\(.*\)/, ''));
      const sized = rules.filter((r) => onDialog(r.sel) && sizing.test(r.body));
      expect(sized.length, 'its width, height and size').toBeGreaterThan(0);
      for (const r of sized) expect(r.sel, 'of no weight: under :where').toMatch(/^dialog:where\(/);
      // Width is the window's up to the size's: a page's max-width governs it.
      expect(sized[0].body.replace(/\s+/g, ' ')).toContain(
        'width: 100%; max-width: min(var(--naif-modal-w), calc(100vw - 40px)); height: fit-content;',
      );
      // Its place stays the modal's own: the layer's rules, wherever they
      // come, cannot move it, and set nothing of its size.
      expect(sheet.replace(/\s+/g, ' ')).toContain(
        '.naif-layer.naif-modal { inset: 0; z-index: var(--nf-z-dialog); margin: auto; flex-direction: column; }',
      );
      expect(NAIF_LAYER_STYLES).not.toMatch(/(^|[\s;{])(width|max-width|height|max-height)\s*:/);
    });

    it('draws the [naifModalFooter] slot in the footer band, and opens on its first button', async () => {
      const { dialog } = await make();
      const foot = dialog.querySelector('.naif-modal__foot')!;
      expect([...foot.querySelectorAll('button')].map((b) => b.id)).toEqual(['later', 'done']);
      expect(document.activeElement?.id).toBe('later');
    });

    it('hideFooter hides the slot', async () => {
      const { dialog } = await make((h) => h.hideFooter.set(true));
      expect(dialog.querySelector('.naif-modal__foot')).toBeNull();
      expect(dialog.querySelector('#done')).toBeNull();
    });

    it('closeOnEscape alone: Esc closes it, the scrim does not', async () => {
      const { fixture, host, el, dialog } = await make((h) => h.closeOnEscape.set(true));
      pressScrim(el.querySelector('.naif-modal__scrim')!);
      await settle(fixture);
      expect(host.open()).toBe(true);
      escape(dialog);
      await settle(fixture);
      expect(host.open()).toBe(false);
    });

    it('closeOnBackdrop alone: the scrim closes it, Esc does not', async () => {
      const { fixture, host, el, dialog } = await make((h) => h.closeOnBackdrop.set(true));
      escape(dialog);
      await settle(fixture);
      expect(host.open()).toBe(true);
      pressScrim(el.querySelector('.naif-modal__scrim')!);
      await settle(fixture);
      expect(host.open()).toBe(false);
    });

    it('dismissible means both, and either can be turned off', async () => {
      const { fixture, host, el, dialog } = await make((h) => {
        h.dismissible.set(true);
        h.closeOnBackdrop.set(false);
      });
      pressScrim(el.querySelector('.naif-modal__scrim')!);
      await settle(fixture);
      expect(host.open(), 'the scrim was turned off').toBe(true);
      escape(dialog);
      await settle(fixture);
      expect(host.open()).toBe(false);
    });

    it('puts panelClass and backdropClass on the sheet, backdropClass on the scrim', async () => {
      const { el, dialog } = await make((h) => {
        h.panelClass.set('app-wide');
        h.backdropClass.set('app-dim');
      });
      expect(dialog.classList).toContain('app-wide');
      expect(dialog.classList, 'for .app-dim::backdrop').toContain('app-dim');
      expect(el.querySelector('.naif-modal__scrim')!.classList).toContain('app-dim');
    });

    it('takes closeLabel for the ×', async () => {
      const { dialog } = await make((h) => h.closeLabel.set('Close the assistant'));
      expect(dialog.querySelector('[data-naif-modal-close]')!.getAttribute('aria-label')).toBe(
        'Close the assistant',
      );
    });

    it('without a title, is named by the body’s first heading and described by its paragraph', async () => {
      const { dialog } = await make((h) => h.title.set(''));
      expect(dialog.querySelector('h2'), 'no empty heading').toBeNull();
      const name = document.getElementById(dialog.getAttribute('aria-labelledby')!);
      expect(name?.textContent).toBe('Assistant');
      const desc = document.getElementById(dialog.getAttribute('aria-describedby')!);
      expect(desc?.textContent).toBe('Ask about SQL-PRD-01.');
      expect(dialog.querySelector('[data-naif-modal-close]'), 'the × stays').not.toBeNull();
    });

    it('chromeless: no head, no footer; the title still names it', async () => {
      const { dialog } = await make((h) => h.chromeless.set(true));
      expect(dialog.classList).toContain('naif-modal--chromeless');
      expect(dialog.querySelector('.naif-modal__head')).toBeNull();
      expect(dialog.querySelector('[data-naif-modal-close]')).toBeNull();
      expect(dialog.querySelector('#done'), 'no footer').toBeNull();
      expect(dialog.getAttribute('aria-label')).toBe('Assistant');
      expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('chromeless: a footer in its body ends inside the modal, not past its foot (K-77)', async () => {
      await make();
      const css = [...document.querySelectorAll('style')]
        .map((s) => s.textContent)
        .join(' ')
        .replace(/\s+/g, ' ');
      expect(css, 'a padded body: across its padding (R-31)').toContain(
        '.naif-modal__body .naif-modal-footer { position: sticky; bottom: -18px; z-index: 1; margin: 18px -20px -18px; }',
      );
      expect(css, 'no padding to cross').toContain(
        '.naif-modal--chromeless .naif-modal__body .naif-modal-footer { bottom: 0; margin: 0; }',
      );
    });

    it('glass draws as the plain sheet (K-9)', async () => {
      const { dialog } = await make();
      expect([...dialog.classList].some((c) => c.includes('glass'))).toBe(false);
    });

    describe('draggable', () => {
      const rect = { left: 300, right: 740, top: 200, bottom: 400, width: 440, height: 200 };
      let had: typeof HTMLElement.prototype.getBoundingClientRect;
      beforeEach(() => {
        had = HTMLDialogElement.prototype.getBoundingClientRect;
        HTMLDialogElement.prototype.getBoundingClientRect = () => ({ ...rect }) as DOMRect;
      });
      afterEach(() => {
        HTMLDialogElement.prototype.getBoundingClientRect = had;
      });
      const pointer = (target: Element, type: string, x: number, y: number) => {
        const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
        target.dispatchEvent(e);
        return e;
      };

      it('moves by its head, kept inside the window, and starts centred at each opening', async () => {
        const { fixture, host, dialog } = await make((h) => h.draggable.set(true));
        const head = dialog.querySelector('.naif-modal__head')!;
        expect(head.classList).toContain('naif-modal__head--drag');
        const down = pointer(head, 'pointerdown', 500, 220);
        expect(down.defaultPrevented, 'no text selected on the way').toBe(true);
        pointer(head, 'pointermove', 550, 250);
        await settle(fixture);
        expect(dialog.style.translate).toBe('50px 30px');
        pointer(head, 'pointermove', 5000, 250);
        await settle(fixture);
        expect(dialog.style.translate, '8 px inside the window').toBe(
          `${window.innerWidth - 8 - rect.right}px 30px`,
        );
        pointer(head, 'pointerup', 5000, 250);
        host.open.set(false);
        await settle(fixture);
        host.open.set(true);
        await settle(fixture);
        const again = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
        expect(again, 'drawn anew at each opening (K-69)').not.toBe(dialog);
        expect(again.style.translate).toBe('');
      });

      it('never starts from the ×', async () => {
        const { fixture, dialog } = await make((h) => h.draggable.set(true));
        const close = dialog.querySelector('[data-naif-modal-close]')!;
        pointer(close, 'pointerdown', 700, 220);
        pointer(dialog.querySelector('.naif-modal__head')!, 'pointermove', 750, 260);
        await settle(fixture);
        expect(dialog.style.translate).toBe('');
      });

      it('is inert without draggable', async () => {
        const { fixture, dialog } = await make();
        const head = dialog.querySelector('.naif-modal__head')!;
        expect(head.classList).not.toContain('naif-modal__head--drag');
        pointer(head, 'pointerdown', 500, 220);
        pointer(head, 'pointermove', 550, 250);
        await settle(fixture);
        expect(dialog.style.translate).toBe('');
      });
    });
  });
});
