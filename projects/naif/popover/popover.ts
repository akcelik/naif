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
  inject,
  input,
  model,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ɵnaifFocusBack as naifFocusBack,
  ɵnaifTabbables as naifTabbables,
  ɵnaifWrapTab as naifWrapTab,
} from '@akcelik/naif/core';
import { NAIF_LAYER_STYLES, NaifLayer, NaifPlacement } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * Where the popover opens from its trigger, as UIStruct named it: below or
 * above at its start or end; `right` and `left` beside it — after and
 * before in the text direction, so a right-to-left page mirrors them (D-3).
 */
export type NaifPopoverPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left';

const PLACEMENTS: Record<NaifPopoverPlacement, NaifPlacement> = {
  'bottom-start': { side: 'below', align: 'start' },
  'bottom-end': { side: 'below', align: 'end' },
  'top-start': { side: 'above', align: 'start' },
  'top-end': { side: 'above', align: 'end' },
  right: { side: 'after', align: 'start' },
  left: { side: 'before', align: 'start' },
};

let nextId = 0;

/**
 * A popover (UIStruct `strct-popover`, decision K-52): a sheet of any
 * content laid next to the button that opened it — a short explanation,
 * the alarms behind a count, a small form.
 *
 *   <naif-popover placement="bottom-end" ariaLabel="Active alarms">
 *     <button naif-button naifPopoverTrigger>3 alarms</button>
 *     <p>Any content — text, a list, controls…</p>
 *   </naif-popover>
 *
 * `open` is a model, so the page may open and close it too:
 * `<naif-popover [(open)]="shown">`.
 *
 * It is a layer (spec §17, K-9, K-79): a sheet lifted by its shadow, no edge and no line,
 * no arrow; it stands 6 px from the trigger (K-13). It opens in the browser's
 * top layer next to its trigger (`NaifLayer`), turns at the edge of the
 * screen and follows the trigger as the page scrolls. A press outside it
 * closes it and leaves the focus where it went; Esc closes it and gives the
 * focus back to the trigger.
 *
 * It is a `dialog` named by `ariaLabel` (the words' "Details" by default),
 * not modal: opening it takes no focus, and Tab goes on from it. With
 * `trap` it holds the focus as a small modal would — on its first stop on
 * opening, round inside it with Tab, back to the trigger on closing.
 *
 * `maxWidth` (px) lets it grow past the menu's 320 px — an alarm list or a
 * drift table wants 340–360; `--naif-popover-max-w` is the same in CSS.
 * `inline` draws it open in the flow of the page — for documentation and tests.
 */
@Component({
  selector: 'naif-popover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div #trigger class="naif-popover__trigger">
      <ng-content select="[naifPopoverTrigger]" />
    </div>
    <div
      #panel
      class="naif-layer naif-popover__panel"
      role="dialog"
      tabindex="-1"
      [id]="panelId"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
      [attr.aria-label]="ariaLabel() || words.details"
      [style.--naif-popover-max-w.px]="maxWidth()"
    >
      <ng-content />
    </div>`,
  host: {
    class: 'naif-popover',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-popover {
        position: relative;
        display: inline-block;
        max-width: 100%;
      }
      .naif-popover__trigger {
        display: inline-flex;
      }
      .naif-popover__trigger:empty {
        display: none;
      }
      /* The sheet: as wide as its content, at most the menu's widest unless
         told; the body's words. Two classes, so the layer's own rules never
         undo these. */
      .naif-layer.naif-popover__panel {
        width: max-content;
        max-width: min(var(--naif-popover-max-w, var(--nf-menu-max-w)), 100vw - 16px);
        padding: 12px 16px;
      }
      /* Drawn in the page: under its trigger, the mats meeting it. */
      .naif-layer.naif-popover__panel.naif-layer--inline {
        display: block;
        /* In the page, as wide as its box allows, not the window. */
        max-width: min(var(--naif-popover-max-w, var(--nf-menu-max-w)), 100%);
        margin-block-start: var(--nf-overlay-offset);
      }
      .naif-popover__panel > :first-child {
        margin-top: 0;
      }
      .naif-popover__panel > :last-child {
        margin-bottom: 0;
      }
    `,
  ],
})
export class NaifPopover {
  private readonly doc = inject(DOCUMENT);
  protected readonly words = inject(NAIF_TEXT);
  /**
   * The panel's id, for the trigger's `aria-controls`.
   * @internal
   */
  readonly panelId = `naif-popover-${nextId++}`;

  /** Open or closed; bind `[(open)]`, or set it. */
  readonly open = model(false);
  /** Where it opens from the trigger; it turns at the edge of the screen. */
  readonly placement = input<NaifPopoverPlacement>('bottom-start');
  /** Its name. Empty: the words' "Details". */
  readonly ariaLabel = input('');
  /** How wide it may grow, in px; the menu's 320 by default. */
  readonly maxWidth = input<number | null>(null);
  /** Hold the focus while open: in on opening, round with Tab, back to the trigger on closing. */
  readonly trap = input(false, { transform: booleanAttribute });
  /** Drawn open in the flow of the page, with no layer: for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private layer: NaifLayer | null = null;
  /** Where the focus was when it opened: it goes back there on Esc, and on any close with `trap`. */
  private lastFocused: HTMLElement | null = null;

  constructor() {
    afterRenderEffect(() => {
      const open = this.open() && !this.inline();
      untracked(() => this.sync(open));
    });
    // Esc with the focus elsewhere in the page closes it too; one that
    // something else already used does not.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !this.layer?.isOpen) return;
      this.close(true);
    };
    this.doc.addEventListener('keydown', onKey);
    inject(DestroyRef).onDestroy(() => {
      this.doc.removeEventListener('keydown', onKey);
      this.layer?.destroy();
    });
  }

  /** Open it if closed, close it if open. */
  toggle(): void {
    if (this.open()) this.close();
    else this.open.set(true);
  }

  /** Close it; `restore` gives the focus back to where it was on opening, as Esc does. */
  close(restore = false): void {
    if (!this.open()) return;
    this.open.set(false);
    this.sync(false, restore || this.trap());
  }

  private sync(open: boolean, restore = false): void {
    const panel = this.panel().nativeElement;
    if (open && !this.layer?.isOpen) {
      const active = this.doc.activeElement;
      this.lastFocused = active instanceof HTMLElement && active !== this.doc.body ? active : null;
      // The layer reads the placement at each placing: it may change while open.
      const placement = () => PLACEMENTS[this.placement()];
      this.layer ??= new NaifLayer(panel, {
        anchor: () => this.trigger().nativeElement,
        get placement() {
          return placement();
        },
        dismiss: () => this.close(),
        closeOnScroll: false,
      });
      this.layer.open();
      if (this.trap()) (naifTabbables(panel)[0] ?? panel).focus();
    } else if (!open && this.layer?.isOpen) {
      const active = this.doc.activeElement;
      const held = active instanceof Node && panel.contains(active);
      this.layer.close();
      // Focus that was in it does not fall to the page.
      if (restore || held) naifFocusBack(this.lastFocused, this.doc);
      this.lastFocused = null;
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.layer?.isOpen) return;
    if (event.key === 'Escape') {
      // A layer inside it (a menu, a select) that used the key keeps it open.
      if (event.defaultPrevented || event.isComposing) return;
      // Spent here: a dialog or a drawer under it stays open.
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    } else if (event.key === 'Tab' && this.trap()) {
      const panel = this.panel().nativeElement;
      if (event.target instanceof Node && panel.contains(event.target)) naifWrapTab(event, panel);
    }
  }
}

/**
 * The popover's trigger: put it on a native `<button>` inside the
 * `naif-popover`. It opens and closes the popover — the pointer, Enter and
 * Space alike, one click each — and says so: `aria-haspopup="dialog"`,
 * `aria-expanded`, `aria-controls`.
 */
@Directive({
  selector: '[naifPopoverTrigger]',
  host: {
    '[attr.aria-haspopup]': "popover ? 'dialog' : null",
    '[attr.aria-expanded]': "popover ? (popover.open() ? 'true' : 'false') : null",
    '[attr.aria-controls]': 'popover?.panelId ?? null',
    '(click)': 'popover?.toggle()',
  },
})
export class NaifPopoverTrigger {
  protected readonly popover = inject(NaifPopover, { optional: true });
}
