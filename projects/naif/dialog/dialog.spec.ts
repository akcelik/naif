import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCombobox, NaifOption } from '@akcelik/naif/combobox';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifConfirmDialog, NaifConfirmOptions } from './confirm';
import { NaifDialog, NaifDialogBody, NaifDialogCloseReason, NaifDialogFooter } from './dialog';

@Component({
  imports: [NaifDialog, NaifDialogFooter, NaifButton, NaifField, NaifInput],
  template: `
    <button id="opener" type="button">Create checkpoint…</button>
    <naif-dialog
      #dlg
      heading="Create checkpoint"
      [(open)]="open"
      [dismissable]="dismissable()"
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
      <naif-dialog-footer note="Recorded in the audit log">
        <button naif-button id="cancel" variant="quiet" (click)="dlg.close('cancel')">
          Cancel
        </button>
        <button naif-button id="action" variant="primary" (click)="dlg.close('action')">
          Create checkpoint
        </button>
      </naif-dialog-footer>
    </naif-dialog>
  `,
})
class Host {
  open = signal(false);
  dismissable = signal(false);
  withField = signal(true);
  initialFocus = signal('');
  reasons: NaifDialogCloseReason[] = [];
}

@Component({
  imports: [NaifDialog, NaifField, NaifInput, NaifCombobox, NaifOption],
  template: `
    <naif-dialog heading="Move SQL-PRD-01" [(open)]="open">
      <input id="ghost" class="not-drawn" aria-label="Not drawn" />
      <naif-field label="Policy">
        <naif-combobox placeholder="Choose a policy">
          <naif-option value="least">Least-loaded node</naif-option>
        </naif-combobox>
      </naif-field>
      <naif-field label="Note"><input naif-input id="note" /></naif-field>
      <input id="ghost-last" class="not-drawn" aria-label="Not drawn either" />
    </naif-dialog>
  `,
})
class ComboFirst {
  open = signal(false);
}

/** The natural way to build a dialog only while it is open (review R-30). */
@Component({
  imports: [NaifDialog, NaifDialogFooter, NaifButton, NaifConfirmDialog],
  template: `
    <button id="opener" type="button">Edit…</button>
    @if (editing()) {
      <naif-dialog
        #dlg
        heading="Edit SQL-PRD-01"
        [(open)]="editing"
        (closed)="reasons.push($event)"
      >
        <p>Changes apply at the next restart.</p>
        <naif-dialog-footer>
          <button naif-button id="cancel" variant="quiet" (click)="dlg.close('cancel')">
            Cancel
          </button>
        </naif-dialog-footer>
      </naif-dialog>
    }
    @if (asking()) {
      <naif-confirm [options]="ask" [(open)]="asking" (answered)="answers.push($event)" />
    }
  `,
})
class Guarded {
  editing = signal(false);
  asking = signal(false);
  reasons: NaifDialogCloseReason[] = [];
  answers: boolean[] = [];
  ask: NaifConfirmOptions = { title: 'Shut down SQL-PRD-01?', action: 'Shut down 1 VM' };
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
  imports: [NaifDialog, NaifDialogBody, NaifDialogFooter, NaifButton, NaifField, NaifInput, Probe],
  template: `
    <naif-dialog #dlg heading="Add host" [(open)]="open">
      <ng-template naifDialogBody>
        <p>The host joins HV-DC2 at once.</p>
        <naif-test-probe />
        <form id="form" (submit)="$event.preventDefault()">
          <naif-field label="Name"><input naif-input id="host-name" /></naif-field>
          <naif-dialog-footer>
            <button naif-button variant="quiet" type="button" (click)="dlg.close('cancel')">
              Cancel
            </button>
            <button naif-button id="add" variant="primary" type="submit">Add host</button>
          </naif-dialog-footer>
        </form>
      </ng-template>
    </naif-dialog>
  `,
})
class Lazy {
  open = signal(false);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(opts: { field?: boolean; dismissable?: boolean; initialFocus?: string } = {}) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.withField.set(opts.field ?? true);
  host.dismissable.set(opts.dismissable ?? false);
  host.initialFocus.set(opts.initialFocus ?? '');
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

describe('NaifDialog', () => {
  afterEach(() => document.documentElement.style.removeProperty('overflow'));

  it('is a native dialog, labelled by its heading and described by its first paragraph', async () => {
    const { dialog, open } = await setup();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.hasAttribute('open'), 'closed at first').toBe(false);
    await open();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const heading = document.getElementById(dialog.getAttribute('aria-labelledby')!);
    expect(heading?.textContent?.trim()).toBe('Create checkpoint');
    expect(heading?.tagName).toBe('H2');
    const desc = document.getElementById(dialog.getAttribute('aria-describedby')!);
    expect(desc?.textContent).toContain('A checkpoint saves the state');
    const close = dialog.querySelector('[data-naif-dialog-close]') as HTMLButtonElement;
    expect(close.getAttribute('aria-label'), 'the × has a name').toBe('Close');
    expect(dialog.querySelector('.naif-dialog-footer__note')?.textContent).toBe(
      'Recorded in the audit log',
    );
  });

  it('falls back to the open attribute and a scrim of its own without showModal (jsdom)', async () => {
    const { el, dialog, open } = await setup();
    expect(el.querySelector('.naif-dialog__scrim'), 'no scrim while closed').toBeNull();
    await open();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(el.querySelector('.naif-dialog__scrim'), 'scrim').toBeTruthy();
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
    const close = dialog.querySelector('[data-naif-dialog-close]') as HTMLButtonElement;
    const action = dialog.querySelector('#action') as HTMLButtonElement;
    action.focus();
    let event = key('Tab');
    expect(event.defaultPrevented, 'wrapped').toBe(true);
    expect(document.activeElement, 'from the last to the first').toBe(close);
    event = key('Tab', { shiftKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement, 'from the first back to the last').toBe(action);
    (dialog.querySelector('#cancel') as HTMLButtonElement).focus();
    event = key('Tab');
    expect(event.defaultPrevented, 'inside, the browser moves on').toBe(false);
  });

  it('closes on Esc, says why, and gives focus back to the opener', async () => {
    const { fixture, host, el, dialog, opener, open, key } = await setup();
    await open();
    expect(document.documentElement.style.overflow, 'page locked').toBe('hidden');
    key('Escape');
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(el.querySelector('.naif-dialog__scrim')).toBeNull();
    expect(host.reasons).toEqual(['escape']);
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.style.overflow, 'page free').toBe('');
    expect(document.body.style.paddingRight, 'no padding without a scrollbar').toBe('');
  });

  it('leaves Esc to a search field that clears itself', async () => {
    const { fixture, host, dialog, open, key } = await setup();
    await open();
    const search = dialog.querySelector('#search') as HTMLInputElement;
    search.value = 'sql';
    search.focus();
    key('Escape');
    await settle(fixture);
    expect(search.value, 'cleared').toBe('');
    expect(host.open(), 'still open').toBe(true);
  });

  it('leaves Esc to a plain search field too, and to an IME finishing a word', async () => {
    const { fixture, host, dialog, open, key } = await setup();
    await open();
    const plain = dialog.querySelector('#plain') as HTMLInputElement;
    plain.value = 'sql';
    plain.focus();
    const event = key('Escape');
    await settle(fixture);
    expect(event.defaultPrevented, 'the browser clears it').toBe(false);
    expect(host.open(), 'still open').toBe(true);
    (dialog.querySelector('#name') as HTMLInputElement).focus();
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
    (dialog.querySelector('[data-naif-dialog-close]') as HTMLButtonElement).click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['close-button']);
    expect(document.activeElement).toBe(opener);
  });

  it('passes the page’s own reasons through close()', async () => {
    const { fixture, host, dialog, open } = await setup();
    await open();
    (dialog.querySelector('#action') as HTMLButtonElement).click();
    await settle(fixture);
    expect(host.reasons).toEqual(['action']);
  });

  const pressScrim = (scrim: Element) => {
    scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  it('stays open on a scrim press unless dismissable', async () => {
    const { fixture, host, el, open } = await setup();
    await open();
    pressScrim(el.querySelector('.naif-dialog__scrim')!);
    await settle(fixture);
    expect(host.open(), 'a form keeps its input').toBe(true);
    expect(host.reasons).toEqual([]);
  });

  it('closes on a scrim press when dismissable', async () => {
    const { fixture, host, el, open } = await setup({ dismissable: true });
    await open();
    pressScrim(el.querySelector('.naif-dialog__scrim')!);
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.reasons).toEqual(['scrim']);
  });

  it('keeps focus inside on a scrim press', async () => {
    const { el, open } = await setup();
    await open();
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    el.querySelector('.naif-dialog__scrim')!.dispatchEvent(down);
    expect(down.defaultPrevented, 'focus does not move to the scrim').toBe(true);
    expect(document.activeElement?.id).toBe('name');
  });

  it('does not count a drag that ends on the scrim', async () => {
    const { fixture, host, el, dialog, open } = await setup({ dismissable: true });
    await open();
    dialog.querySelector('#name')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    el.querySelector('.naif-dialog__scrim')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await settle(fixture);
    expect(host.open()).toBe(true);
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
      expect(el.querySelector('naif-dialog'), 'gone with its flag').toBeNull();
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

  describe('a body built only while open (naifDialogBody)', () => {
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

    it('a footer written inside a form stays at the foot of the body (R-31)', async () => {
      const fixture = TestBed.createComponent(Lazy);
      fixture.componentInstance.open.set(true);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      const footer = el.querySelector<HTMLElement>('.naif-dialog-footer')!;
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
      expect(el.querySelector('.naif-dialog__scrim')).toBeNull();
      host.open.set(false);
      await settle(fixture);
      expect(calls).toEqual(['showModal', 'close']);
    });

    it('turns the platform’s cancel (Esc in the top layer) into its own close', async () => {
      const { fixture, host, dialog, open } = await setup();
      await open();
      const cancel = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(cancel);
      await settle(fixture);
      expect(cancel.defaultPrevented).toBe(true);
      expect(host.open()).toBe(false);
      expect(host.reasons).toEqual(['escape']);
    });
  });
});
