import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  untracked,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import {
  ɵnaifFocusBack as naifFocusBack,
  ɵnaifLockScroll as naifLockScroll,
  ɵnaifModalClosed as naifModalClosed,
  ɵnaifModalOpened as naifModalOpened,
  ɵnaifOnScrim as naifOnScrim,
  ɵnaifTabbables as naifTabbables,
  ɵnaifUnlockScroll as naifUnlockScroll,
  ɵnaifWrapTab as naifWrapTab,
} from '@akcelik/naif/core';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A boolean attribute that may be left unset: `undefined` stays `undefined`. */
function maybeBoolean(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}
/** Marks the drawer's footer, its actions: `<ng-container naifDrawerFooter>…</ng-container>`. */
@Directive({ selector: '[naifDrawerFooter]' })
export class NaifDrawerFooter {}

/** The edge of the window the drawer stands at; `start` and `end` follow the text direction. */
export type NaifDrawerSide = 'start' | 'end' | 'top' | 'bottom';
/** How far the drawer reaches from its edge. */
export type NaifDrawerSize = 'sm' | 'md' | 'lg';

/**
 * A drawer (UIStruct `strct-drawer`, decision K-52): a sheet at an edge of
 * the window, over the page, to look at or change one record without
 * losing the table's place — its scroll and its selection stay as they were.
 *
 *   <naif-drawer [(open)]="editing" side="end" title="SQL-PRD-01">
 *     … body …
 *     <ng-container naifDrawerFooter>
 *       <button naif-button variant="flat" (click)="editing.set(false)">Cancel</button>
 *       <button naif-button variant="primary" (click)="save()">Save</button>
 *     </ng-container>
 *   </naif-drawer>
 *
 * It is a layer (spec §17, K-9, K-79): a sheet lifted by its shadow, no edge and no line,
 * standing a mat's width in from the window's edges over the scrim — as the
 * shell's own navigator drawer does under 1080 px. It does not slide: it
 * opens and closes. A native `<dialog>` opened with `showModal()` puts it in
 * the browser's top layer and makes the page under it inert; the page does
 * not scroll while it is open.
 *
 * `side` is the edge (`end` by default: the right in a left-to-right page);
 * `size` how far it reaches — `sm` the shell's navigator, `md` and `lg` the
 * small and the middle dialog (280 · 440 · 640 px), held inside the window.
 * The head holds `title` and the ×; the body scrolls; the footer
 * (`[naifDrawerFooter]`) is the dialog's band, its buttons at the end.
 *
 * Focus goes to the first thing in it that takes focus (the ×, when there is
 * one) or to the sheet itself, goes round inside it with Tab, and goes back
 * to what had it when the drawer closes. A `dismissible` drawer (the
 * default) closes with Esc, the × and a press on the scrim; one that is not
 * has no × and stays until the page closes it — from its own footer.
 * UIStruct's `dismissable` is the same (K-62).
 *
 * `inline` draws it open in the flow of the page, not modal — for
 * documentation and tests.
 */
@Component({
  selector: 'naif-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `@if (!native && open() && !inline()) {
      <div class="naif-drawer__scrim" data-naif-scrim aria-hidden="true"></div>
    }
    <dialog
      #panel
      class="naif-layer naif-drawer naif-drawer--{{ side() }} naif-drawer--{{ size() }}"
      tabindex="-1"
      [class.naif-drawer--inline]="inline()"
      [attr.open]="inline() ? '' : null"
      [attr.aria-modal]="inline() ? null : 'true'"
      [attr.aria-label]="title() || ariaLabel() || words.panel"
      (cancel)="onCancel($event)"
      (close)="onPlatformClose()"
    >
      @if (title() || isDismissible()) {
        <div class="naif-drawer__head">
          @if (title()) {
            <h2 class="naif-drawer__title">{{ title() }}</h2>
          }
          @if (isDismissible()) {
            <button
              naif-button
              class="naif-drawer__close"
              variant="flat"
              size="sm"
              icon="close"
              iconOnly
              [attr.aria-label]="closeLabel() || words.close"
              (click)="close()"
            ></button>
          }
        </div>
      }
      <div class="naif-drawer__body"><ng-content /></div>
      @if (hasFooter()) {
        <div class="naif-drawer__foot"><ng-content select="[naifDrawerFooter]" /></div>
      }
    </dialog>`,
  host: {
    class: 'naif-drawer-host',
    // The title is the drawer's; the host keeps no native tooltip of it (K-13).
    '[attr.title]': 'null',
    '(keydown)': 'onKeydown($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'onClick($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-drawer-host {
        display: contents;
      }
      /* The sheet at its edge, a mat's width in from the window on its
         three outer sides, as the shell's drawer stands; its shadow lifts
         it off the scrim (K-79). The UA hides a closed dialog with
         display: none — flex is given only to an open one. Two classes: the
         layer's own rules may come later in the page. */
      .naif-layer.naif-drawer {
        z-index: var(--nf-z-dialog);
        max-width: none;
        max-height: none;
        margin: 0;
        flex-direction: column;
        --naif-drawer-reach: var(--nf-dialog-w-s);
      }
      .naif-layer.naif-drawer[open] {
        display: flex;
      }
      .naif-layer.naif-drawer--sm {
        --naif-drawer-reach: var(--nf-shell-nav);
      }
      .naif-layer.naif-drawer--lg {
        --naif-drawer-reach: var(--nf-dialog-w-m);
      }
      .naif-layer.naif-drawer--start,
      .naif-layer.naif-drawer--end {
        inset-block: var(--nf-overlay-mat);
        width: min(var(--naif-drawer-reach), 100vw - 2 * var(--nf-overlay-mat));
        height: auto;
      }
      .naif-layer.naif-drawer--start {
        inset-inline: var(--nf-overlay-mat) auto;
      }
      .naif-layer.naif-drawer--end {
        inset-inline: auto var(--nf-overlay-mat);
      }
      .naif-layer.naif-drawer--top,
      .naif-layer.naif-drawer--bottom {
        inset-inline: var(--nf-overlay-mat);
        width: auto;
        height: min(var(--naif-drawer-reach), 100vh - 2 * var(--nf-overlay-mat));
      }
      .naif-layer.naif-drawer--top {
        inset-block: var(--nf-overlay-mat) auto;
      }
      .naif-layer.naif-drawer--bottom {
        inset-block: auto var(--nf-overlay-mat);
      }
      .naif-layer.naif-drawer--inline {
        position: relative;
        inset: auto;
        z-index: auto;
        height: 100%;
        margin-inline-start: auto;
      }
      .naif-layer.naif-drawer--inline.naif-drawer--start {
        margin-inline-start: 0;
      }
      .naif-layer.naif-drawer--inline.naif-drawer--top,
      .naif-layer.naif-drawer--inline.naif-drawer--bottom {
        width: 100%;
        height: auto;
      }
      /* The scrim: the dialog's, no blur. The browser's backdrop where
         there is showModal, our own where not. */
      .naif-drawer::backdrop {
        background: var(--nf-overlay-scrim);
      }
      .naif-drawer__scrim {
        position: fixed;
        inset: 0;
        z-index: var(--nf-z-dialog);
        background: var(--nf-overlay-scrim);
      }

      /* Head: the title at 16/600 and the × in the corner, as the dialog's. */
      .naif-drawer__head {
        position: relative;
        flex: none;
        min-height: 20px;
        padding-block: 18px;
        padding-inline: 20px 56px;
      }
      .naif-drawer__title {
        margin: 0;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-button.naif-drawer__close {
        position: absolute;
        top: 14px;
        inset-inline-end: 14px;
      }
      /* Body: the one part that scrolls. */
      .naif-drawer__body {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        padding: 0 20px 18px;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .naif-drawer__body:first-child {
        padding-top: 18px;
      }
      .naif-drawer__body > p {
        margin: 0 0 14px;
      }
      .naif-drawer__body > :last-child {
        margin-bottom: 0;
      }
      /* Footer: the dialog's band, the buttons at the end. */
      .naif-drawer__foot {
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
    `,
  ],
})
export class NaifDrawer {
  private readonly doc = inject(DOCUMENT);
  protected readonly words = inject(NAIF_TEXT);
  /** True where the browser has `showModal()` and the top layer. */
  protected readonly native =
    typeof this.doc.defaultView?.HTMLDialogElement?.prototype.showModal === 'function';

  /** Open or closed; bind `[(open)]`, or set it. */
  readonly open = model(false);
  /** The edge it stands at; `end` by default (the right in a left-to-right page). */
  readonly side = input<NaifDrawerSide>('end');
  /** How far it reaches from its edge: `sm` 280, `md` 440, `lg` 640 px. */
  readonly size = input<NaifDrawerSize>('md');
  /** The head's title, and the drawer's name. */
  readonly title = input('');
  /** The ×, Esc and a press on the scrim close it (the default); `false`: only the page does. */
  readonly dismissible = input<boolean | undefined, unknown>(undefined, {
    transform: maybeBoolean,
  });
  /** UIStruct's name for {@link dismissible}. */
  readonly dismissable = input<boolean | undefined, unknown>(undefined, {
    transform: maybeBoolean,
  });
  protected readonly isDismissible = computed(
    () => this.dismissible() ?? this.dismissable() ?? true,
  );
  /** The drawer's name when it has no title. Empty: the words' "Panel". */
  readonly ariaLabel = input('');
  /** The ×'s name. Empty: the words' "Close". */
  readonly closeLabel = input('');
  /** Drawn open in the page, not modal: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });

  private readonly footer = contentChild(NaifDrawerFooter);
  protected readonly hasFooter = computed(() => !!this.footer());
  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private shown = false;
  private opener: HTMLElement | null = null;
  private pressOnScrim = false;

  constructor() {
    afterRenderEffect(() => {
      const open = this.open() && !this.inline();
      untracked(() => this.sync(open));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.shown) this.hide();
    });
  }

  /** Close it. */
  close(): void {
    if (!this.open() || this.inline()) return;
    this.open.set(false);
    this.sync(false);
  }

  private sync(open: boolean): void {
    if (open && !this.shown) this.show();
    else if (!open && this.shown) this.hide();
  }

  private show(): void {
    const panel = this.panel().nativeElement;
    this.shown = true;
    const active = this.doc.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    if (this.native) {
      if (!panel.open) panel.showModal();
      naifModalOpened(panel);
    } else {
      panel.setAttribute('open', '');
    }
    naifLockScroll(this.doc);
    (naifTabbables(panel)[0] ?? panel).focus();
  }

  private hide(): void {
    const panel = this.panel().nativeElement;
    this.shown = false;
    if (this.native) {
      naifModalClosed(panel);
      if (panel.open) panel.close();
    } else {
      panel.removeAttribute('open');
    }
    naifUnlockScroll(this.doc);
    const back = this.opener;
    this.opener = null;
    naifFocusBack(back, this.doc);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.shown) return;
    if (event.key === 'Escape') {
      // A field or a layer inside that used the key keeps the drawer open.
      if (event.defaultPrevented || event.isComposing) return;
      const t = event.target;
      if (t instanceof HTMLInputElement && t.type === 'search' && t.value) return;
      event.preventDefault();
      if (this.isDismissible()) this.close();
    } else if (event.key === 'Tab') {
      naifWrapTab(event, this.panel().nativeElement);
    }
  }

  /** The platform asks to close (Esc in the top layer, a back gesture). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (this.isDismissible()) this.close();
  }

  /** The platform closed it by itself (a form with method="dialog", a forced close). */
  protected onPlatformClose(): void {
    if (this.shown && this.open()) this.close();
  }

  protected onPointerDown(event: MouseEvent): void {
    this.pressOnScrim = this.shown && naifOnScrim(event, this.panel().nativeElement);
  }

  /** A press on the scrim leaves focus where it was, inside the drawer. */
  protected onMouseDown(event: MouseEvent): void {
    if (this.shown && naifOnScrim(event, this.panel().nativeElement)) event.preventDefault();
  }

  /** Only a press that began and ended on the scrim counts: a drag out of a field does not. */
  protected onClick(event: MouseEvent): void {
    const scrim = this.pressOnScrim && naifOnScrim(event, this.panel().nativeElement);
    this.pressOnScrim = false;
    if (scrim && this.isDismissible()) this.close();
  }
}
