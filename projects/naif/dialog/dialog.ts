import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  contentChild,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { NgTemplateOutlet } from '@angular/common';

/** The three widths of spec §17: a confirmation, a form, a wizard. */
export type NaifDialogSize = 's' | 'm' | 'l';

/**
 * Why a dialog closed:
 * - `escape` — the Esc key, or the platform's own close request;
 * - `close-button` — the × in the header;
 * - `scrim` — a press on the scrim, only ever for a `dismissable` dialog;
 * - `cancel`, `action` — given by the page to `close()` from its footer buttons;
 * - `api` — `open` was set to false, or `close()` was called without a reason.
 */
export type NaifDialogCloseReason =
  'escape' | 'close-button' | 'scrim' | 'cancel' | 'action' | 'api';

/** What can take focus inside the dialog, in document order. */
const TABBABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'summary',
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',');
/** A field the dialog opens on: a native one, or Naif's select (a combobox button). */
const FIELDS = 'input:not([type="hidden"]), select, textarea, [role="combobox"]';

/**
 * Drawn, so it can take the focus: a closed popover (a select's panel), a
 * closed dialog or anything `display: none` cannot. The browser says so;
 * where it cannot (jsdom), everything not hidden counts.
 */
function drawn(el: HTMLElement): boolean {
  const check = (el as { checkVisibility?: () => boolean }).checkVisibility;
  return typeof check === 'function' ? check.call(el) : true;
}

/** Seen: not hidden, not inert, drawn. */
const seen = (el: HTMLElement) => !el.closest('[hidden], [inert]') && drawn(el);

/**
 * The focus goes back to `el`; one that can no longer be seen — an item of
 * a menu that closed when the dialog opened — gives way to the control that
 * opens what held it (`aria-controls`), so the focus does not fall to the
 * page (review §6).
 */
function focusBack(el: HTMLElement | null | undefined, doc: Document): void {
  if (!el?.isConnected) return;
  if (seen(el)) {
    el.focus();
    return;
  }
  for (let up = el.parentElement; up; up = up.parentElement) {
    if (!up.id) continue;
    const id = up.id.replace(/["\\]/g, '\\$&');
    const control = doc.querySelector<HTMLElement>(`[aria-controls~="${id}"]`);
    if (control && seen(control)) {
      control.focus();
      return;
    }
  }
}

function tabbables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && !el.closest('[hidden], [inert]') && drawn(el),
  );
}

/**
 * The page under an open dialog does not scroll (spec §17, `block`). One
 * lock for any number of open dialogs; the inline values come back when the
 * last one closes. Where the page had a scrollbar, the body takes its width
 * as padding, so nothing under the scrim moves — and the scrim still covers
 * the whole window.
 */
let locks = 0;
let saved = { overflow: '', padding: '' };
function lockScroll(doc: Document): void {
  if (locks++ > 0) return;
  const root = doc.documentElement;
  const body = doc.body;
  const view = doc.defaultView;
  saved = {
    overflow: root.style.getPropertyValue('overflow'),
    padding: body.style.getPropertyValue('padding-right'),
  };
  // No layout (a test DOM) reads a client width of 0: no scrollbar to stand in for.
  const bar = view && root.clientWidth > 0 ? view.innerWidth - root.clientWidth : 0;
  if (view && bar > 0) {
    const padding = parseFloat(view.getComputedStyle(body).paddingRight) || 0;
    body.style.setProperty('padding-right', `${padding + bar}px`);
  }
  root.style.setProperty('overflow', 'hidden');
}
function unlockScroll(doc: Document): void {
  if (locks === 0 || --locks > 0) return;
  const restore = (el: HTMLElement, name: string, value: string) =>
    value ? el.style.setProperty(name, value) : el.style.removeProperty(name);
  restore(doc.documentElement, 'overflow', saved.overflow);
  restore(doc.body, 'padding-right', saved.padding);
}

/**
 * A dialog's body built only while it is open, and built afresh at each
 * opening — a form starts empty, nothing inside runs while it is closed:
 *
 *   <naif-dialog heading="Add host" [(open)]="adding">
 *     <ng-template naifDialogBody>
 *       <form (ngSubmit)="add()">
 *         …fields…
 *         <naif-dialog-footer> …Cancel, Add host… </naif-dialog-footer>
 *       </form>
 *     </ng-template>
 *   </naif-dialog>
 *
 * Content written straight inside the dialog is made with the page, open or
 * not (Angular projects what the parent has already made). Prefer this to
 * `@if` around the dialog: the dialog then outlives its close and says why
 * (review R-30).
 */
@Directive({ selector: 'ng-template[naifDialogBody]' })
export class NaifDialogBody {
  /** @internal */
  readonly template = inject(TemplateRef);
}

/**
 * A dialog (spec §17, decision K-9): a sheet laid over the page with its
 * mat, no edge and no line, over a scrim with no blur. The native
 * `<dialog>` and `showModal()` put it in the browser's top layer and make the
 * page behind it inert; where there is no `showModal()` it opens with the
 * `open` attribute, `aria-modal`, a scrim of its own and the same keyboard.
 *
 *   <naif-dialog heading="Create checkpoint" [(open)]="creating" (closed)="…">
 *     <p>A checkpoint saves the state, data and configuration of SQL-PRD-01.</p>
 *     <naif-field label="Name"><input naif-input /></naif-field>
 *     <naif-dialog-footer note="Recorded in the audit log">
 *       <button naif-button variant="quiet" (click)="dlg.close('cancel')">Cancel</button>
 *       <button naif-button variant="primary" (click)="create()">Create checkpoint</button>
 *     </naif-dialog-footer>
 *   </naif-dialog>
 *
 * The heading is a question or the action ("Shut down 2 virtual machines?"),
 * never "Warning" or "Confirm"; the dialog is labelled by it and described by
 * the body's first paragraph. In the footer Cancel comes first, then the
 * action, which carries its name and count ("Shut down 2 VMs"), never OK.
 * For a confirmation use `NaifConfirm`, which builds all of this.
 *
 * Opening and closing: `open` is a model — set it, or bind `[(open)]`.
 * Esc and the × close it; a press on the scrim closes only a `dismissable`
 * dialog (one that only informs), never a confirmation or a form, so half an
 * input is not lost. Every close ends in `closed`, with its reason — at
 * once, so a dialog under `@if` on its own flag still says it. A dialog the
 * page removes while open closes without a word: the page knows why.
 *
 * The footer is a `naif-dialog-footer` written straight inside the dialog, or
 * anywhere in its body — inside a `<form>`, so its submit button submits.
 * There it holds the foot of the body while the body scrolls, and looks the
 * same (review R-31).
 *
 * Focus: on opening it goes to `initialFocus` (a selector inside the
 * dialog), else to the first field — a form — else to the footer's first
 * button, Cancel by the rule above, else to the ×. Tab and Shift+Tab go
 * round inside the dialog. On closing focus goes back to `returnFocus`, or
 * to whatever had it when the dialog opened. The page under it does not
 * scroll while it is open. Its content stays live: nothing is frozen.
 *
 * `inline` draws the dialog open in the flow of the page, not modal — for
 * documentation and tests, as `naif-layer--inline`.
 */
@Component({
  selector: 'naif-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NgTemplateOutlet],
  template: `@if (!native && open() && !inline()) {
      <div class="naif-dialog__scrim" data-naif-scrim aria-hidden="true"></div>
    }
    <dialog
      #panel
      class="naif-layer naif-dialog"
      [class.naif-dialog--s]="size() === 's'"
      [class.naif-dialog--l]="size() === 'l'"
      [class.naif-dialog--inline]="inline()"
      [attr.open]="inline() ? '' : null"
      [attr.aria-modal]="inline() ? null : 'true'"
      [attr.aria-labelledby]="headingId"
      (cancel)="onCancel($event)"
      (close)="onPlatformClose()"
    >
      <div class="naif-dialog__head">
        <h2 class="naif-dialog__heading" [id]="headingId">{{ heading() }}</h2>
        <button
          naif-button
          class="naif-dialog__close"
          variant="ghost"
          size="s"
          icon="close"
          iconOnly
          data-naif-dialog-close
          [attr.aria-label]="closeLabel() || words.close"
          (click)="close('close-button')"
        ></button>
      </div>
      <div #body class="naif-dialog__body">
        <ng-content />
        @if (lazy(); as lazy) {
          @if (open() || inline()) {
            <ng-container [ngTemplateOutlet]="lazy.template" />
          }
        }
      </div>
      <ng-content select="naif-dialog-footer" />
    </dialog>`,
  host: {
    '(keydown)': 'onKeydown($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'onClick($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      naif-dialog {
        display: contents;
      }
      /* The sheet, centred; only the body scrolls. The UA hides a closed
         dialog with display: none — flex is given only to an open one.
         Written as .naif-layer.naif-dialog: the layer's own rules may come
         later in the page (every layer component carries them). */
      .naif-layer.naif-dialog {
        inset: 0;
        z-index: var(--nf-z-dialog);
        width: min(var(--naif-dialog-w), calc(100vw - 40px));
        max-width: none;
        height: fit-content;
        max-height: calc(100vh - 96px);
        margin: auto;
        flex-direction: column;
        --naif-dialog-w: var(--nf-dialog-w-m);
      }
      .naif-layer.naif-dialog[open] {
        display: flex;
      }
      .naif-layer.naif-dialog--s {
        --naif-dialog-w: var(--nf-dialog-w-s);
      }
      .naif-layer.naif-dialog--l {
        --naif-dialog-w: var(--nf-dialog-w-l);
      }
      .naif-layer.naif-dialog--inline {
        position: relative;
        inset: auto;
        z-index: auto;
        max-height: none;
        margin: 0;
      }
      /* The scrim: the dark ink at a third (in dark, black at .6), no blur.
         The browser's backdrop where there is showModal, our own where not. */
      .naif-dialog::backdrop {
        background: var(--nf-overlay-scrim);
      }
      .naif-dialog__scrim {
        position: fixed;
        inset: 0;
        z-index: var(--nf-z-dialog);
        background: var(--nf-overlay-scrim);
      }

      /* Head: the question at 16/600; the × sits in the corner, centred on
         the heading's line, its glyph on the 20 px content edge. */
      .naif-dialog__head {
        position: relative;
        flex: none;
        padding: 18px 56px 18px 20px;
      }
      .naif-dialog__heading {
        margin: 0;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
      }
      /* Two classes: the button's own position: relative has one, and which
         sheet loads last must not decide where the × stands. */
      .naif-button.naif-dialog__close {
        position: absolute;
        top: 14px;
        inset-inline-end: 14px;
      }

      /* Body: 14/400 in the second ink; the one part that scrolls. */
      .naif-dialog__body {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        padding: 0 20px 18px;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .naif-dialog__body > p {
        margin: 0 0 14px;
      }
      .naif-dialog__body > :last-child {
        margin-bottom: 0;
      }
      /* A footer written in the body (in a form, so its submit button
         submits) holds the body's foot while the body scrolls: across the
         body's padding, flush with the sheet's lower edge, as the footer
         written outside the body stands (review R-31). */
      .naif-dialog__body .naif-dialog-footer {
        position: sticky;
        bottom: -18px;
        z-index: 1;
        margin: 18px -20px -18px;
      }
    `,
  ],
})
export class NaifDialog {
  private static next = 0;
  private readonly doc = inject(DOCUMENT);
  private readonly uid = `naif-dialog-${NaifDialog.next++}`;
  protected readonly headingId = `${this.uid}-heading`;
  /** True where the browser has `showModal()` and the top layer. */
  protected readonly native =
    typeof this.doc.defaultView?.HTMLDialogElement?.prototype.showModal === 'function';

  /** Open or closed; bind `[(open)]`, or set it. */
  readonly open = model(false);
  /** A question or the action: "Shut down 2 virtual machines?". Never "Warning". */
  readonly heading = input.required<string>();
  /** `s` 440 px (confirmation), `m` 640 px (form), `l` 880 px (wizard). */
  readonly size = input<NaifDialogSize>('m');
  /** A press on the scrim closes it — only for a dialog that only informs. */
  readonly dismissable = input(false, { transform: booleanAttribute });
  /** A selector inside the dialog that takes focus on opening; see the focus order above. */
  readonly initialFocus = input('');
  /** Where focus goes on closing; the element focused when it opened by default. */
  readonly returnFocus = input<HTMLElement | null | undefined>(undefined);
  /** The × button's accessible name. Empty: the words' "Close". */
  readonly closeLabel = input('');
  protected readonly words = inject(NAIF_TEXT);
  /** Drawn open in the page, not modal: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** Every close, with why. */
  readonly closed = output<NaifDialogCloseReason>();

  /** A body built only while open, when one is given. */
  protected readonly lazy = contentChild(NaifDialogBody);
  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private shown = false;
  private reason: NaifDialogCloseReason | null = null;
  private opener: HTMLElement | null = null;
  private pressOnScrim = false;

  constructor() {
    afterRenderEffect(() => {
      const open = this.open();
      const inline = this.inline();
      untracked(() => this.sync(open && !inline));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.shown) this.hide();
    });
  }

  /**
   * Close it, saying why; `closed` follows at once with the reason. At once:
   * a page that writes the dialog under `@if` on the flag `[(open)]` clears
   * removes it before the next render, and `closed` would be lost (R-30).
   */
  close(reason: NaifDialogCloseReason = 'api'): void {
    if (!this.open() || this.inline()) return;
    this.reason = reason;
    this.open.set(false);
    this.sync(false);
  }

  private sync(open: boolean): void {
    this.describe();
    if (open && !this.shown) this.show();
    else if (!open && this.shown) {
      this.hide();
      const reason = this.reason ?? 'api';
      this.reason = null;
      this.closed.emit(reason);
    }
  }

  /** Described by the body's first paragraph (spec §17). */
  private describe(): void {
    const panel = this.panel().nativeElement;
    const first = this.body().nativeElement.querySelector('p');
    if (first) {
      if (!first.id) first.id = `${this.uid}-desc`;
      panel.setAttribute('aria-describedby', first.id);
    } else {
      panel.removeAttribute('aria-describedby');
    }
  }

  private show(): void {
    const panel = this.panel().nativeElement;
    this.shown = true;
    const active = this.doc.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    if (this.native) {
      if (!panel.open) panel.showModal();
    } else {
      panel.setAttribute('open', '');
    }
    lockScroll(this.doc);
    this.focusFirst();
  }

  private hide(): void {
    const panel = this.panel().nativeElement;
    this.shown = false;
    if (this.native) {
      if (panel.open) panel.close();
    } else {
      panel.removeAttribute('open');
    }
    unlockScroll(this.doc);
    const back = this.returnFocus() ?? this.opener;
    this.opener = null;
    focusBack(back, this.doc);
  }

  private focusFirst(): void {
    const panel = this.panel().nativeElement;
    const selector = this.initialFocus();
    const footer = panel.querySelector('.naif-dialog-footer');
    const field = tabbables(this.body().nativeElement).find((el) => el.matches(FIELDS));
    const target =
      (selector ? panel.querySelector<HTMLElement>(selector) : null) ??
      field ??
      (footer ? tabbables(footer)[0] : undefined) ??
      panel.querySelector<HTMLElement>('[data-naif-dialog-close]');
    target?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.shown) return;
    if (event.key === 'Escape') {
      // A field that used the key keeps the dialog open: one that says so
      // (naif-input clearing its search), a plain search the browser clears
      // by itself, and an IME ending a composition (UIStruct BUG-58-05).
      if (event.defaultPrevented || event.isComposing) return;
      const t = event.target;
      if (t instanceof HTMLInputElement && t.type === 'search' && t.value) return;
      event.preventDefault();
      this.close('escape');
    } else if (event.key === 'Tab') {
      this.wrapTab(event);
    }
  }

  /** Tab goes round inside the dialog. */
  private wrapTab(event: KeyboardEvent): void {
    const panel = this.panel().nativeElement;
    const stops = tabbables(panel);
    if (!stops.length) {
      event.preventDefault();
      return;
    }
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = this.doc.activeElement;
    const inside = active instanceof Node && panel.contains(active);
    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  /** The platform asks to close (Esc in the top layer, a back gesture). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close('escape');
  }

  /** The platform closed it by itself (a form with method="dialog"). */
  protected onPlatformClose(): void {
    if (this.shown && this.open()) this.close('escape');
  }

  /** A press on the scrim: the browser's backdrop (target is the dialog, outside its box) or ours. */
  private onScrim(event: MouseEvent): boolean {
    const target = event.target as Element | null;
    if (target?.hasAttribute?.('data-naif-scrim')) return true;
    const panel = this.panel().nativeElement;
    if (target !== panel) return false;
    const box = panel.getBoundingClientRect();
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;
    return outside && !this.onLayer(event.clientX, event.clientY, panel);
  }

  /**
   * A press on a layer outside the dialog — a toast in <body>, which a modal
   * dialog makes inert — reaches the dialog as a press on its backdrop. It
   * was meant for the layer, not for the scrim (review R-15).
   */
  private onLayer(x: number, y: number, panel: Element): boolean {
    for (const el of Array.from(this.doc.querySelectorAll('[popover]'))) {
      if (panel.contains(el) || !el.matches(':popover-open')) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
    return false;
  }

  protected onPointerDown(event: MouseEvent): void {
    this.pressOnScrim = this.shown && this.onScrim(event);
  }

  /** A press on the scrim leaves focus where it was, inside the dialog. */
  protected onMouseDown(event: MouseEvent): void {
    if (this.shown && this.onScrim(event)) event.preventDefault();
  }

  /** Only a press that began and ended on the scrim counts: a drag out of a field does not. */
  protected onClick(event: MouseEvent): void {
    const scrim = this.pressOnScrim && this.onScrim(event);
    this.pressOnScrim = false;
    if (scrim && this.dismissable()) this.close('scrim');
  }
}

/**
 * A dialog's footer (spec §17): the band, a note on the left in the third
 * ink, the buttons on the right — Cancel first, then the action.
 *
 *   <naif-dialog-footer note="Recorded in the audit log"> …buttons… </naif-dialog-footer>
 *
 * Its look is its own, so it is the same band wherever it stands: in a
 * dialog, or under a wizard on a page. Narrower than 400 px the note takes
 * a line of its own over the buttons; buttons that do not fit on one line
 * go to the next, still on the right.
 */
@Component({
  selector: 'naif-dialog-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (note()) {
      <span class="naif-dialog-footer__note">{{ note() }}</span>
    }
    <ng-content />`,
  host: { class: 'naif-dialog-footer' },
  styles: `
    /* The band under a row line; a note on the left, the buttons on the
       right — Cancel, then the action. */
    .naif-dialog-footer {
      container: naif-dialog-footer / inline-size;
      display: flex;
      flex: none;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--nf-line-row);
      background: var(--nf-surface-band);
    }
    .naif-dialog-footer__note {
      flex: 1;
      min-width: 0;
      font: var(--nf-type-small);
      color: var(--nf-text-tertiary);
    }
    /* Narrow, the note has a line of its own over the buttons. */
    @container naif-dialog-footer (width < 400px) {
      .naif-dialog-footer__note {
        flex-basis: 100%;
      }
    }
  `,
})
export class NaifDialogFooter {
  /** A short line on the left: "Recorded in the audit log". */
  readonly note = input('');
}
