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
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import {
  ɵnaifFocusBack as focusBack,
  ɵnaifLockScroll as lockScroll,
  ɵnaifModalClosed as modalClosed,
  ɵnaifModalOpened as modalOpened,
  ɵnaifOnScrim as naifOnScrim,
  ɵnaifTabbables as tabbables,
  ɵnaifUnlockScroll as unlockScroll,
  ɵnaifWrapTab as naifWrapTab,
} from '@akcelik/naif/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * A modal's width (UIStruct `StrctModalSize`): `sm` 440 px (a
 * confirmation), `md` 640 px (a form), `lg` 880 px (a wizard), `xl`
 * 1080 px (a wide one: a table to choose from, a list beside a form).
 */
export type NaifModalSize = 'sm' | 'md' | 'lg' | 'xl';

/**
 * Why a modal closed:
 * - `escape` — the Esc key, or the platform's own close request;
 * - `close-button` — the × in the head;
 * - `scrim` — a press on the scrim;
 * - `cancel`, `action` — given by the page to `close()` from its footer buttons;
 * - `api` — `open` was set to false, or `close()` was called without a reason.
 */
export type NaifModalCloseReason =
  'escape' | 'close-button' | 'scrim' | 'cancel' | 'action' | 'api';

/** A field the modal opens on: a native one, or Naif's select (a combobox button). */
const FIELDS = 'input:not([type="hidden"]), select, textarea, [role="combobox"]';

/** What names a modal with no title: the body's first heading, else its first paragraph. */
const NEAREST_TEXT = 'h1, h2, h3, h4, h5, h6, [role="heading"], p';

/** Keeps a dragged modal this far inside the window (px). */
const DRAG_MARGIN = 8;

/** The modals shown, in the order they opened: an Escape from nowhere is the last one's. */
const SHOWN: unknown[] = [];

/** Surfaces of their own that an Escape inside belongs to. */
const SURFACES =
  'dialog, [role="dialog"], [role="menu"], [role="listbox"], [role="tree"], [popover]';

/**
 * A modal's body built only while it is open, and built afresh at each
 * opening — a form starts empty, nothing inside runs while it is closed
 * (UIStruct `[strctModalContent]`):
 *
 *   <naif-modal title="Add host" size="md" [(open)]="adding">
 *     <ng-template naifModalContent>
 *       <form (ngSubmit)="add()">
 *         …fields…
 *         <naif-modal-footer> …Cancel, Add host… </naif-modal-footer>
 *       </form>
 *     </ng-template>
 *   </naif-modal>
 *
 * Content written straight inside the modal is made with the page, open or
 * not (Angular projects what the parent has already made). Prefer this to
 * `@if` around the modal: the modal then outlives its close and says why
 * (review R-30).
 */
@Directive({ selector: '[naifModalContent]' })
export class NaifModalContent {
  /** @internal */
  readonly template = inject(TemplateRef);
}

/** The band under a modal's body, and under a wizard on a page (spec §17). */
const FOOTER_STYLES = `
  /* The band under a row line; a description on the left, the buttons on
     the right — Cancel, then the action. */
  .naif-modal-footer,
  .naif-modal__foot {
    container: naif-modal-footer / inline-size;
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
  .naif-modal-footer__description {
    flex: 1;
    min-width: 0;
    font: var(--nf-type-small);
    color: var(--nf-text-tertiary);
  }
  /* Narrow, the description has a line of its own over the buttons. */
  @container naif-modal-footer (width < 400px) {
    .naif-modal-footer__description {
      flex-basis: 100%;
    }
  }
`;

/**
 * A modal (spec §17, decision K-9; UIStruct `strct-modal`): a sheet laid
 * over the page, lifted by its shadow (K-79), no edge and no line, over a scrim with no
 * blur. The native `<dialog>` and `showModal()` put it in the browser's top
 * layer and make the page behind it inert; where there is no `showModal()`
 * it opens with the `open` attribute, `aria-modal`, a scrim of its own and
 * the same keyboard.
 *
 *   <naif-modal title="Create checkpoint" size="md" [(open)]="creating" (closed)="…">
 *     <p>A checkpoint saves the state, data and configuration of SQL-PRD-01.</p>
 *     <naif-field label="Name"><input naif-input /></naif-field>
 *     <ng-container naifModalFooter>
 *       <button naif-button variant="flat" (click)="creating = false">Cancel</button>
 *       <button naif-button variant="primary" (click)="create()">Create checkpoint</button>
 *     </ng-container>
 *   </naif-modal>
 *
 * The title is a question or the action ("Shut down 2 virtual machines?"),
 * never "Warning" or "Confirm"; the modal is labelled by it and described by
 * the body's first paragraph. Without a title it is named by the body's
 * first heading, else its first paragraph. In the footer Cancel comes
 * first, then the action, which carries its name and count ("Shut down 2
 * VMs"), never OK. For a confirmation use `NaifConfirmService`, which
 * builds all of this.
 *
 * Opening and closing: `open` is a model — set it, or bind `[(open)]`.
 * The × closes it. As in UIStruct, Esc and a press on the scrim close only
 * a `dismissible` modal — one that only informs — so half an input is never
 * lost to a stray key or click; `closeOnEscape` and `closeOnBackdrop` set
 * each on its own. Every close ends in `closed`, with its reason — at once,
 * so a modal under `@if` on its own flag still says it. A modal the page
 * removes while open closes without a word: the page knows why.
 *
 * The footer: the buttons in an element marked `naifModalFooter` (an
 * `ng-container` will do) stand in the band under the body. A
 * `naif-modal-footer` written in the modal, or anywhere in its body —
 * inside a `<form>`, so its submit button submits — is the same band, with
 * a note on the left; in the body it holds the body's foot while the body
 * scrolls (review R-31). `hideFooter` hides both.
 *
 * `chromeless` drops the head, the body's inset and the footer: the content
 * — a wizard — is the modal, as wide as the wizard needs: its step list
 * (200 px) beside a form as wide as `lg` (880 px), which makes `xl`; a
 * summary beside it adds its own 220 px and never narrows the form (K-72).
 * `title` still names it. `draggable` lets the head move the modal (pointer and touch),
 * kept inside the window; each opening starts centred again.
 *
 * Focus: on opening it goes to `initialFocus` (a selector inside the
 * modal), else to the first field — a form — else to the footer's first
 * button, Cancel by the rule above, else to the ×. Tab and Shift+Tab go
 * round inside the modal. On closing focus goes back to `returnFocus`, or
 * to whatever had it when the modal opened. The page under it does not
 * scroll while it is open. Its content stays live: nothing is frozen.
 *
 * `inline` draws the modal open in the flow of the page, not modal — for
 * documentation and tests, as `naif-layer--inline`.
 */
@Component({
  selector: 'naif-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NgTemplateOutlet],
  template: `@if (!native && open() && !inline()) {
      <div class="naif-modal__scrim {{ backdropClass() }}" data-naif-scrim aria-hidden="true"></div>
    }
    @if (open() || inline()) {
      <div #overlay class="naif-modal__overlay">
        <dialog
          #panel
          role="dialog"
          class="naif-layer naif-modal naif-modal__dialog {{ panelClass() }} {{ backdropClass() }}"
          [class.naif-modal--sm]="size() === 'sm'"
          [class.naif-modal--lg]="size() === 'lg'"
          [class.naif-modal--xl]="size() === 'xl'"
          [class.naif-modal--chromeless]="chromeless()"
          [class.naif-modal--inline]="inline()"
          [style.translate]="dragTranslate()"
          [attr.open]="inline() ? '' : null"
          [attr.aria-modal]="inline() ? null : 'true'"
          [attr.aria-labelledby]="labelledBy()"
          [attr.aria-label]="chromeless() ? title() || null : null"
          (cancel)="onCancel($event)"
          (close)="onPlatformClose()"
        >
          @if (!chromeless()) {
            <div
              class="naif-modal__head"
              [class.naif-modal__head--drag]="draggable()"
              (pointerdown)="onHeadPointerDown($event)"
              (pointermove)="onHeadPointerMove($event)"
              (pointerup)="onHeadPointerEnd()"
              (lostpointercapture)="onHeadPointerEnd()"
            >
              @if (title()) {
                <h2 class="naif-modal__title" [id]="titleId">{{ title() }}</h2>
              } @else {
                <div class="naif-modal__title" aria-hidden="true"></div>
              }
              <button
                naif-button
                class="naif-modal__close"
                variant="flat"
                size="sm"
                icon="close"
                iconOnly
                data-naif-modal-close
                [attr.aria-label]="closeLabel() || words.close"
                (click)="close('close-button')"
              ></button>
            </div>
          }
          <div #body class="naif-modal__body">
            <ng-content />
            @if (lazy(); as lazy) {
              @if (open() || inline()) {
                <ng-container [ngTemplateOutlet]="lazy.template" />
              }
            }
          </div>
          @if (!hideFooter() && !chromeless()) {
            <ng-content select="naif-modal-footer" />
            <div class="naif-modal__foot">
              <ng-content select="[naifModalFooter]" />
            </div>
          }
        </dialog>
      </div>
    }`,
  host: {
    // The title is the modal's own heading, never the host's native tooltip (K-13).
    '[attr.title]': 'null',
    '(keydown)': 'onKeydown($event)',
    '(document:keydown)': 'onDocumentKeydown($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'onClick($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    FOOTER_STYLES,
    `
      naif-modal {
        display: contents;
      }
      /* UIStruct's frame round the dialog, kept by its class name so a page's
         rules written for it still find the dialog; it draws nothing (K-69).
         A press on the scrim is said to the page as a click on it. */
      .naif-modal__overlay {
        display: contents;
      }
      /* The sheet, centred; only the body scrolls. The UA hides a closed
         dialog with display: none — flex is given only to an open one.
         Written as .naif-layer.naif-modal: the layer's own rules may come
         later in the page (every layer component carries them). */
      .naif-layer.naif-modal {
        inset: 0;
        z-index: var(--nf-z-dialog);
        margin: auto;
        flex-direction: column;
      }
      .naif-layer.naif-modal[open] {
        display: flex;
      }
      /* Its size, as UIStruct gave it: the window's width up to its size's
         (max-width), its content's height. Of no weight (:where), so a
         page's own rule on the dialog — one class is enough — widens it or
         gives it a height, as such rules did UIStruct's, wherever the
         page's sheet stands. The layer's own rules set none of these. */
      dialog:where(.naif-modal) {
        width: 100%;
        max-width: min(var(--naif-modal-w), calc(100vw - 40px));
        height: fit-content;
        max-height: calc(100vh - 96px);
        --naif-modal-w: var(--nf-dialog-w-m);
      }
      dialog:where(.naif-modal--sm) {
        --naif-modal-w: var(--nf-dialog-w-s);
      }
      dialog:where(.naif-modal--lg) {
        --naif-modal-w: var(--nf-dialog-w-l);
      }
      /* A chromeless modal is its wizard's width, whatever its size (K-72):
         the 200 px step list beside an lg-wide form is xl, and a summary
         adds its 220 px to the whole rather than taking them from the form.
         The window still bounds it; the wizard's own container queries then
         put the summary under the form. */
      dialog:where(.naif-modal--xl, .naif-modal--chromeless) {
        --naif-modal-w: var(--nf-dialog-w-xl);
      }
      dialog:where(.naif-modal--chromeless:has(.naif-wizard__frame--summary)) {
        --naif-modal-w: calc(var(--nf-dialog-w-xl) + 220px);
      }
      .naif-layer.naif-modal--inline {
        position: relative;
        inset: auto;
        z-index: auto;
        max-height: none;
        margin: 0;
      }
      /* The scrim: the dark ink at a third (in dark, black at .6), no blur.
         The browser's backdrop where there is showModal, our own where not. */
      .naif-modal::backdrop {
        background: var(--nf-overlay-scrim);
      }
      .naif-modal__scrim {
        position: fixed;
        inset: 0;
        z-index: var(--nf-z-dialog);
        background: var(--nf-overlay-scrim);
      }

      /* Head: the question at 16/600; the × sits in the corner, centred on
         the title's line, its glyph on the 20 px content edge. */
      .naif-modal__head {
        position: relative;
        flex: none;
        /* The × room is at the inline end, in either direction. */
        padding-block: 18px;
        padding-inline: 20px 56px;
      }
      /* A draggable modal moves by its head (touch too); the press is
         taken in code, so no text is selected on the way. */
      .naif-modal__head--drag {
        cursor: move;
        touch-action: none;
      }
      .naif-modal__title {
        margin: 0;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
      }
      /* No title: the head keeps the title's line, for the ×. */
      div.naif-modal__title {
        block-size: 1lh;
      }
      /* Two classes: the button's own position: relative has one, and which
         sheet loads last must not decide where the × stands. */
      .naif-button.naif-modal__close {
        position: absolute;
        top: 14px;
        inset-inline-end: 14px;
      }

      /* Body: 14/400 in the second ink; the one part that scrolls. */
      .naif-modal__body {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        padding: 0 20px 18px;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .naif-modal__body > p {
        margin: 0 0 14px;
      }
      .naif-modal__body > :last-child {
        margin-bottom: 0;
      }
      /* Chromeless: the content — a wizard — is the modal, flush. */
      .naif-modal--chromeless .naif-modal__body {
        display: flex;
        flex-direction: column;
        padding: 0;
        overflow: hidden;
      }
      .naif-modal--chromeless .naif-modal__body > * {
        flex: 1;
        min-height: 0;
      }
      /* The band of [naifModalFooter]; none when nothing is in it. */
      .naif-modal__foot:empty {
        display: none;
      }
      /* A footer written in the body (in a form, so its submit button
         submits) holds the body's foot while the body scrolls: across the
         body's padding, flush with the sheet's lower edge, as the footer
         written outside the body stands (review R-31). */
      .naif-modal__body .naif-modal-footer {
        position: sticky;
        bottom: -18px;
        z-index: 1;
        margin: 18px -20px -18px;
      }
      /* A chromeless body has no padding to cross: a footer in it — a flush
         wizard's — ends at the sheet's lower edge, inside the modal (K-77). */
      .naif-modal--chromeless .naif-modal__body .naif-modal-footer {
        bottom: 0;
        margin: 0;
      }
    `,
  ],
})
export class NaifModal {
  private static next = 0;
  private readonly doc = inject(DOCUMENT);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly uid = `naif-modal-${NaifModal.next++}`;
  protected readonly titleId = `${this.uid}-title`;
  /** True where the browser has `showModal()` and the top layer. */
  protected readonly native =
    typeof this.doc.defaultView?.HTMLDialogElement?.prototype.showModal === 'function';

  /** Open or closed; bind `[(open)]`, or set it. */
  readonly open = model(false);
  /** A question or the action: "Shut down 2 virtual machines?". Never "Warning". */
  readonly title = input('');
  /**
   * `sm` 440 px (confirmation, the default), `md` 640 px (form), `lg`
   * 880 px (wizard), `xl` 1080 px. A `chromeless` modal is as wide as its
   * wizard, whatever its size.
   */
  readonly size = input<NaifModalSize>('sm');
  /** Hide the footer: the `[naifModalFooter]` band and a `naif-modal-footer`. */
  readonly hideFooter = input(false, { transform: booleanAttribute });
  /**
   * No head, no body inset, no footer: the content (a wizard) is the modal,
   * at the wizard's width — `xl`, and 220 px more with a summary. `title`
   * still names it.
   */
  readonly chromeless = input(false, { transform: booleanAttribute });
  /** The × button's accessible name. Empty: the words' "Close". */
  readonly closeLabel = input('');
  /**
   * Esc and a press on the scrim close it — only for a modal that only
   * informs. Off by default, as in UIStruct: a stray key or click never
   * throws away half a form.
   */
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** Esc closes it; `null` (the default) follows `dismissible`. */
  readonly closeOnEscape = input<boolean | null, boolean | string | null | undefined>(null, {
    transform: (v) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });
  /** A press on the scrim closes it; `null` (the default) follows `dismissible`. */
  readonly closeOnBackdrop = input<boolean | null, boolean | string | null | undefined>(null, {
    transform: (v) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });
  /** The head moves the modal (pointer and touch); each opening starts centred. */
  readonly draggable = input(false, { transform: booleanAttribute });
  /** Classes of the app's own for the sheet, styled from the app's global CSS. */
  readonly panelClass = input('');
  /**
   * Classes of the app's own for the scrim. The browser's scrim is the
   * modal's `::backdrop`, so they go on the sheet too: style `.cls::backdrop`.
   */
  readonly backdropClass = input('');
  /** UIStruct's look: `glass` draws as the plain sheet — no blur, no see-through (K-9). */
  readonly variant = input<'solid' | 'glass'>('solid');
  /** A selector inside the modal that takes focus on opening; see the focus order above. */
  readonly initialFocus = input('');
  /** Where focus goes on closing; the element focused when it opened by default. */
  readonly returnFocus = input<HTMLElement | null | undefined>(undefined);
  protected readonly words = inject(NAIF_TEXT);
  /** Drawn open in the page, not modal: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** Every close, with why. */
  readonly closed = output<NaifModalCloseReason>();

  /** A body built only while open, when one is given. */
  protected readonly lazy = contentChild(NaifModalContent);
  // Drawn only while open, as UIStruct's: a closed modal leaves nothing in
  // the page — no heading, no field, no text (K-69).
  private readonly panelRef = viewChild<ElementRef<HTMLDialogElement>>('panel');
  private readonly overlayRef = viewChild<ElementRef<HTMLElement>>('overlay');
  private readonly bodyRef = viewChild<ElementRef<HTMLElement>>('body');
  private shown = false;
  /** The panel while it is open with `showModal()`, kept for the closing when it has gone. */
  private layer: HTMLElement | null = null;
  private reason: NaifModalCloseReason | null = null;
  private opener: HTMLElement | null = null;
  private pressOnScrim = false;

  /** By its title; with none, by the body's nearest text (set on each opening). */
  private readonly nearest = signal<string | null>(null);
  protected readonly labelledBy = computed(() => {
    if (this.chromeless() && this.title()) return null;
    return this.title() && !this.chromeless() ? this.titleId : this.nearest();
  });

  // ── dragging by the head ──
  private readonly dragOffset = signal({ x: 0, y: 0 });
  private dragStart: {
    px: number;
    py: number;
    ox: number;
    oy: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null = null;
  protected readonly dragTranslate = computed(() => {
    const { x, y } = this.dragOffset();
    return x || y ? `${x}px ${y}px` : null;
  });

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
   * a page that writes the modal under `@if` on the flag `[(open)]` clears
   * removes it before the next render, and `closed` would be lost (R-30).
   */
  close(reason: NaifModalCloseReason = 'api'): void {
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

  /** Described by the body's first paragraph (spec §17); named by its nearest text without a title. */
  private describe(): void {
    const panel = this.panelRef()?.nativeElement;
    const body = this.bodyRef()?.nativeElement;
    if (!panel || !body) return;
    const name = this.title() ? null : body.querySelector<HTMLElement>(NEAREST_TEXT);
    if (name && !name.id) name.id = `${this.uid}-name`;
    this.nearest.set(name?.id ?? null);
    const first = body.querySelector('p');
    if (first && first !== name) {
      if (!first.id) first.id = `${this.uid}-desc`;
      panel.setAttribute('aria-describedby', first.id);
    } else {
      panel.removeAttribute('aria-describedby');
    }
  }

  private show(): void {
    const panel = this.panelRef()?.nativeElement;
    if (!panel) return;
    this.shown = true;
    SHOWN.push(this);
    // Every opening starts centred again.
    this.dragOffset.set({ x: 0, y: 0 });
    this.dragStart = null;
    const active = this.doc.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    if (this.native) {
      if (!panel.open) panel.showModal();
      this.layer = panel;
      modalOpened(panel);
    } else {
      panel.setAttribute('open', '');
    }
    lockScroll(this.doc);
    this.focusFirst();
  }

  private hide(): void {
    // Closed by the page's flag, the panel has left the page already.
    const panel = this.panelRef()?.nativeElement;
    this.shown = false;
    const at = SHOWN.indexOf(this);
    if (at >= 0) SHOWN.splice(at, 1);
    // Said before the panel closes, so what moved into it (the toasts) can
    // move out while it still can.
    if (this.layer) modalClosed(this.layer);
    this.layer = null;
    if (panel && this.native) {
      if (panel.open) panel.close();
    } else {
      panel?.removeAttribute('open');
    }
    unlockScroll(this.doc);
    const back = this.returnFocus() ?? this.opener;
    this.opener = null;
    focusBack(back, this.doc);
  }

  private focusFirst(): void {
    const panel = this.panelRef()?.nativeElement;
    const body = this.bodyRef()?.nativeElement;
    if (!panel || !body) return;
    const selector = this.initialFocus();
    const footer = panel.querySelector('.naif-modal-footer, .naif-modal__foot:not(:empty)');
    const field = tabbables(body).find((el) => el.matches(FIELDS));
    const target =
      (selector ? panel.querySelector<HTMLElement>(selector) : null) ??
      field ??
      (footer ? tabbables(footer)[0] : undefined) ??
      panel.querySelector<HTMLElement>('[data-naif-modal-close]') ??
      tabbables(panel)[0];
    target?.focus();
  }

  private escapes(): boolean {
    return this.closeOnEscape() ?? this.dismissible();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.shown) return;
    if (event.key === 'Escape') {
      // A field that used the key keeps the modal open: one that says so
      // (naif-input clearing its search), a plain search the browser clears
      // by itself, and an IME ending a composition (UIStruct BUG-58-05).
      if (event.defaultPrevented || event.isComposing) return;
      const t = event.target;
      if (t instanceof HTMLInputElement && t.type === 'search' && t.value) return;
      // The key is the modal's either way: the browser's own close is held.
      event.preventDefault();
      if (this.escapes()) this.close('escape');
    } else if (event.key === 'Tab') {
      const panel = this.panelRef()?.nativeElement;
      if (panel) naifWrapTab(event, panel);
    }
  }

  /**
   * An Escape from outside every surface — the focus on nothing in
   * particular — closes the topmost modal, as the browser's top layer does
   * and UIStruct's modal did; where there is no top layer, too.
   */
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.shown || event.defaultPrevented || event.isComposing)
      return;
    if (SHOWN[SHOWN.length - 1] !== this) return;
    const t = event.target;
    if (t instanceof Node && this.host.contains(t)) return;
    if (t instanceof Element && t.closest(SURFACES)) return;
    event.preventDefault();
    if (this.escapes()) this.close('escape');
  }

  /** The platform asks to close (Esc in the top layer, a back gesture). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (this.escapes()) this.close('escape');
  }

  /** The platform closed it by itself (a form with method="dialog", or a close it insisted on). */
  protected onPlatformClose(): void {
    if (this.shown && this.open()) this.close('escape');
  }

  /**
   * A press on the scrim: the browser's backdrop (target is the dialog,
   * outside its box) or ours — this modal's, not one opened inside it.
   */
  private onScrim(event: MouseEvent): boolean {
    const panel = this.panelRef()?.nativeElement;
    const target = event.target as Element | null;
    if (target?.hasAttribute?.('data-naif-scrim') && target.parentElement !== this.host)
      return false;
    return !!panel && naifOnScrim(event, panel);
  }

  protected onPointerDown(event: MouseEvent): void {
    this.pressOnScrim = this.shown && this.onScrim(event);
  }

  /** A press on the scrim leaves focus where it was, inside the modal. */
  protected onMouseDown(event: MouseEvent): void {
    if (this.shown && this.onScrim(event)) event.preventDefault();
  }

  /**
   * Only a press that began and ended on the scrim counts: a drag out of a
   * field does not.
   *
   * UIStruct drew its scrim as the overlay, so a press there was a click
   * whose target was `.naif-modal__overlay`, and a page could hold it — a
   * guard on the document that stops such a click keeps a dismissible
   * wizard open on a stray press and still lets Esc close it. Here the
   * press lands on the dialog (the browser's backdrop) or on our own scrim,
   * so it is said again as a click on the overlay, and that click is what
   * closes the modal: a guard that stops it, or prevents its default, holds
   * the close. The press itself goes no further than the modal, so the page
   * above hears one click, the overlay's, as it did. A click on the overlay
   * from anywhere else is UIStruct's backdrop click, and closes it too.
   */
  protected onClick(event: MouseEvent): void {
    const overlay = this.overlayRef()?.nativeElement;
    if (overlay && event.target === overlay) {
      this.pressOnScrim = false;
      if (this.shown && !event.defaultPrevented && (this.closeOnBackdrop() ?? this.dismissible()))
        this.close('scrim');
      return;
    }
    const scrim = this.pressOnScrim && this.onScrim(event);
    this.pressOnScrim = false;
    if (!scrim || !overlay) return;
    event.stopPropagation();
    overlay.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: event.view,
        detail: event.detail,
        screenX: event.screenX,
        screenY: event.screenY,
        clientX: event.clientX,
        clientY: event.clientY,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
        button: event.button,
        buttons: event.buttons,
      }),
    );
  }

  /** The head's empty room starts a drag; never the × or another control. */
  protected onHeadPointerDown(event: PointerEvent): void {
    if (!this.draggable() || this.inline()) return;
    if ((event.target as Element).closest('button, a, input, select, textarea')) return;
    const view = this.doc.defaultView;
    if (!view) return;
    const panel = this.panelRef()?.nativeElement;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const o = this.dragOffset();
    this.dragStart = {
      px: event.clientX,
      py: event.clientY,
      ox: o.x,
      oy: o.y,
      minX: o.x + DRAG_MARGIN - rect.left,
      maxX: o.x + view.innerWidth - DRAG_MARGIN - rect.right,
      minY: o.y + DRAG_MARGIN - rect.top,
      maxY: o.y + view.innerHeight - DRAG_MARGIN - rect.bottom,
    };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  protected onHeadPointerMove(event: PointerEvent): void {
    const s = this.dragStart;
    if (!s) return;
    // A modal larger than the window stays at the middle of that axis.
    const clamp = (v: number, lo: number, hi: number) =>
      lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
    this.dragOffset.set({
      x: clamp(s.ox + event.clientX - s.px, s.minX, s.maxX),
      y: clamp(s.oy + event.clientY - s.py, s.minY, s.maxY),
    });
  }

  protected onHeadPointerEnd(): void {
    this.dragStart = null;
  }
}

/**
 * A modal's footer band (spec §17): a description on the left in the third
 * ink, the buttons on the right — Cancel first, then the action.
 *
 *   <naif-modal-footer description="Recorded in the audit log"> …buttons… </naif-modal-footer>
 *
 * Its look is its own, so it is the same band wherever it stands: in a
 * modal, or under a wizard on a page. Narrower than 400 px the description takes
 * a line of its own over the buttons; buttons that do not fit on one line
 * go to the next, still on the right. In a modal, an element marked
 * `naifModalFooter` (UIStruct's slot) is drawn in the same band.
 */
@Component({
  selector: 'naif-modal-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (description()) {
      <span class="naif-modal-footer__description">{{ description() }}</span>
    }
    <ng-content />`,
  host: { class: 'naif-modal-footer' },
  styles: FOOTER_STYLES,
})
export class NaifModalFooter {
  /** A short line on the left: "Recorded in the audit log". */
  readonly description = input('');
}
