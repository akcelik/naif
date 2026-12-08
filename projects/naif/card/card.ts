import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  model,
  numberAttribute,
  type InputSignal,
} from '@angular/core';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A card header's look: a sentence-case `title`, or an `overline` LABEL. */
export type NaifCardHeaderVariant = 'title' | 'overline';

/** The level of a card header's title; `null` keeps it a plain span. */
export type NaifCardHeaderLevel = 2 | 3 | 4 | 5 | 6 | null;

/** What a click on a header leaves to its own target. */
const OWN =
  'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [contenteditable]';

/**
 * A card (UIStruct `strct-card`): a surface that holds one piece of a page —
 * a setting, a summary, a form — composed of a header, a block and a
 * footer.
 *
 *   <naif-card status="warning" collapsible [(collapsed)]="hidden">
 *     <naif-card-header icon="host" title="Host HV-DC2-N03" />
 *     <naif-card-block>…</naif-card-block>
 *     <naif-card-footer><button naif-button>Apply</button></naif-card-footer>
 *   </naif-card>
 *
 * - A sheet on the ground (spec §6): `surface-sheet` with no frame, set
 *   off by the sheet's short shadow (`--nf-sheet-shadow`, K-80); no rounded
 *   corner. The header
 *   is a band strip, the footer a band strip with the actions at its end.
 *   What stands for another object — identity, measures, context, actions
 *   — is the object card (`naif-object-card`).
 * - `status` is said as the state's dot before the header's title, with
 *   its word for a screen reader; `critical` lays the header on the
 *   danger's quiet plate. Colour is state: no coloured rail (K-42). A card
 *   with no header still says it: the dot stands in the leading gutter
 *   beside the first line, where UIStruct drew its rail, and its word is
 *   read first.
 * - `interactive`: the shadow deepens under the pointer — the card is
 *   clicked as a whole (wrap it in a link, or listen to its click).
 *   `selected`: the ink frame and a second ink line 3px out, as the object
 *   card's: the one line a card draws, and only for its state. Nothing
 *   moves.
 * - `dense` takes the paddings in; `fill` makes the card a column as tall
 *   as its grid cell, the footer on its bottom edge.
 * - `loading`: the 2px loading line along the top edge and `aria-busy`;
 *   the block and the footer take no pointer until it ends.
 * - `collapsible` with `[(collapsed)]`: a turning arrow at the header's end
 *   (the tree's, 140 ms) folds the card down to its header.
 *   `headerToggles` lets a click on the header itself do it too; anything
 *   in the header with a click of its own keeps it. The arrow stays the
 *   keyboard's control: a header is not a button.
 */
@Component({
  selector: 'naif-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifLoadingLine, NaifStatusDot],
  template: `@if (loading()) {
      <naif-loading-line class="naif-card__loading" active [label]="words.loading" />
    }
    @if (headless()) {
      <span class="naif-card__status"><naif-status-dot [status]="status()" /></span>
    }
    <ng-content />`,
  host: {
    class: 'naif-card',
    '[attr.data-status]': "status() === 'neutral' ? null : status()",
    '[class.naif-card--interactive]': 'interactive()',
    '[class.naif-card--selected]': 'selected()',
    '[class.naif-card--dense]': 'dense()',
    '[class.naif-card--loading]': 'loading()',
    '[class.naif-card--fill]': 'fill()',
    '[class.naif-card--collapsed]': 'collapsible() && collapsed()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
  styles: [
    `
      .naif-card {
        --naif-card-pad-x: 16px;
        --naif-card-pad-y: 16px;
        --naif-card-band-h: 40px;
        position: relative;
        display: block;
        min-width: 0;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
        box-shadow: var(--nf-sheet-shadow);
      }
      .naif-card--dense {
        --naif-card-pad-x: 12px;
        --naif-card-pad-y: 10px;
        --naif-card-band-h: var(--nf-control-m);
      }
      /* fill: as tall as the grid cell; the block takes the slack and the
         footer stands on the bottom edge, so a row of cards has its
         actions on one line. */
      .naif-card--fill {
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .naif-card--fill > .naif-card-block {
        flex: 1;
      }
      .naif-card--fill > .naif-card-footer {
        margin-top: auto;
      }
      /* No header to carry the status: its dot stands in the leading
         gutter, centred on the first line of the content, where UIStruct
         drew its rail. Nothing moves for it. */
      .naif-card__status {
        position: absolute;
        inset-block-start: var(--naif-card-pad-y);
        inset-inline-start: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--naif-card-pad-x);
        height: 1lh;
        font: var(--nf-type-body);
      }
      /* The loading line along the top edge, over the header's band. */
      .naif-card__loading {
        position: absolute;
        inset-block-start: 0;
        inset-inline: 0;
      }
      .naif-card--loading > :is(.naif-card-block, .naif-card-footer) {
        pointer-events: none;
      }
      /* Collapsed: only the header stays, and its band closes the card. */
      .naif-card--collapsed > :is(.naif-card-block, .naif-card-footer) {
        display: none;
      }
      .naif-card--collapsed > .naif-card-header,
      .naif-card-header:last-child {
        border-bottom-color: transparent;
      }

      /* interactive: the shadow deepens under the pointer (K-80). */
      .naif-card--interactive {
        cursor: pointer;
      }
      .naif-card--interactive:not(.naif-card--selected):is(:hover, [data-naif-state~='hover']) {
        box-shadow: var(--nf-sheet-shadow-hover);
      }
      /* selected: the ink frame and a second ink line 3px out. */
      .naif-card--selected {
        border-color: var(--nf-text-primary);
        outline: 1px solid var(--nf-text-primary);
        outline-offset: 3px;
      }

      /* ── The header: a band strip ─────────────────────────────────── */
      .naif-card-header {
        display: flex;
        align-items: center;
        gap: 8px 12px;
        min-height: var(--naif-card-band-h);
        padding-block: 6px;
        padding-inline: var(--naif-card-pad-x) 12px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-card[data-status='critical'] > .naif-card-header {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-card-header--toggles {
        cursor: pointer;
      }
      .naif-card-header__main,
      .naif-card-header__end {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .naif-card-header__main {
        flex: 1 1 auto;
      }
      .naif-card-header__end {
        flex: 0 1 auto;
        margin-inline-start: auto;
      }
      .naif-card-header__end:empty {
        display: none;
      }
      .naif-card-header__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-card-header__title {
        min-width: 0;
        margin: 0;
        overflow: hidden;
        font: var(--nf-type-body);
        font-weight: 600;
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-primary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-card-header--overline .naif-card-header__title {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
      }
      /* wrap: a long title takes its lines; the band grows with it. */
      .naif-card-header--wrap {
        align-items: flex-start;
      }
      .naif-card-header--wrap .naif-card-header__main {
        flex-wrap: wrap;
      }
      .naif-card-header--wrap .naif-card-header__title {
        overflow: visible;
        overflow-wrap: anywhere;
        white-space: normal;
      }
      /* The note: quiet words at the end, before the actions. */
      .naif-card-header__note {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-card-header__actions {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 8px;
      }
      /* The fold: the tree's turning arrow, in a 28px target. */
      .naif-card-header__toggle {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-control-s);
        height: var(--nf-control-s);
        margin-block: -4px;
        margin-inline-end: -6px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--nf-text-tertiary);
        cursor: pointer;
      }
      .naif-card-header__toggle:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-card-header__toggle > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-card-header__toggle:dir(rtl) > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-card-header__toggle[aria-expanded='true'] > .naif-icon {
        transform: rotate(90deg);
      }

      /* ── The block and the footer ─────────────────────────────────── */
      .naif-card-block {
        display: block;
        padding: var(--naif-card-pad-y) var(--naif-card-pad-x);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-card-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 8px 12px;
        padding-inline-start: var(--naif-card-pad-x);
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }

      /* Forced colours: the shadow is gone, so the card takes a frame in the
         text colour, and the bands' lines; the selection takes the
         highlight on the frame. */
      @media (forced-colors: active) {
        .naif-card,
        .naif-card-header,
        .naif-card-footer {
          border-color: CanvasText;
        }
        .naif-card--selected {
          border-color: Highlight;
          outline-color: CanvasText;
        }
        .naif-card--collapsed > .naif-card-header,
        .naif-card-header:last-child {
          border-bottom-color: transparent;
        }
      }
    `,
  ],
})
export class NaifCard {
  /** The card's state, said by its dot before the header's title. */
  readonly status = input<NaifStatus>('neutral');
  /** The card is clicked as a whole: the frame deepens under the pointer. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** The chosen card, in a picker: the double ink line. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** Tighter paddings, for a dashboard of many. */
  readonly dense = input(false, { transform: booleanAttribute });
  /** As tall as its grid cell: the block takes the slack, the footer the bottom edge. */
  readonly fill = input(false, { transform: booleanAttribute });
  /** The loading line along the top and `aria-busy`; the block and the footer wait. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The card folds down to its header: an arrow at the header's end. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** A click anywhere on the header folds it too, not only its arrow. */
  readonly headerToggles = input(false, { transform: booleanAttribute });
  /** Folded (two-way); only with `collapsible`. */
  readonly collapsed = model(false);

  protected readonly words = inject(NAIF_TEXT);
  /** The headers written in it: the first carries the status before its title. */
  private readonly headers = contentChildren(NaifCardHeader);
  /** A status and no header to say it: the card draws and says it itself. */
  protected readonly headless = computed(
    () => this.status() !== 'neutral' && !this.headers().length,
  );

  /** Fold it if open, open it if folded. */
  toggle(): void {
    this.collapsed.update((folded) => !folded);
  }
}

/** Leads the card's title: a drag grip, a status dot, an avatar. */
@Directive({ selector: '[naifCardHeaderLeading]' })
export class NaifCardHeaderLeading {}

/** Follows the card's title on its line: a badge, a count. */
@Directive({ selector: '[naifCardHeaderMeta]' })
export class NaifCardHeaderMeta {}

/** Quiet words at the end of the header, before the actions; cut short with an ellipsis. */
@Directive({
  selector: '[naifCardHeaderNote]',
  host: { class: 'naif-card-header__note' },
})
export class NaifCardHeaderNote {}

/** Buttons at the end of the header. */
@Directive({
  selector: '[naifCardHeaderActions]',
  host: { class: 'naif-card-header__actions' },
})
export class NaifCardHeaderActions {}

/**
 * A card's header (UIStruct `strct-card-header`): a band strip with the
 * card's title, and at its end quiet words and buttons.
 *
 *   <naif-card-header icon="host" title="Host HV-DC2-N03">
 *     <naif-badge naifCardHeaderMeta status="success">Up</naif-badge>
 *     <span naifCardHeaderNote>as of 11:46</span>
 *     <button naif-button size="sm" variant="flat" naifCardHeaderActions>Edit</button>
 *   </naif-card-header>
 *
 * - The order: leading · status dot · icon · title · meta · anything
 *   projected without a slot; at the end the note, the actions and, on a
 *   collapsible card, the arrow.
 * - `title` is a span unless `level` makes it a real heading (`h2`–`h6`):
 *   a card inside an already titled section does not grow headings it did
 *   not ask for.
 * - `variant="title"` is 14/600 in sentence case; `overline` is a LABEL in
 *   capitals — its holder carries the right `lang`.
 * - A long title ends in an ellipsis unless `wrap`.
 */
@Component({
  selector: 'naif-card-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifStatusDot],
  template: `<span class="naif-card-header__main">
      <ng-content select="[naifCardHeaderLeading]" />
      @if (card && card.status() !== 'neutral') {
        <naif-status-dot [status]="card.status()" />
      }
      @if (icon()) {
        <naif-icon class="naif-card-header__icon" [name]="icon()" [size]="16" />
      }
      @if (shownTitle()) {
        @switch (level()) {
          @case (2) {
            <h2 class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</h2>
          }
          @case (3) {
            <h3 class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</h3>
          }
          @case (4) {
            <h4 class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</h4>
          }
          @case (5) {
            <h5 class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</h5>
          }
          @case (6) {
            <h6 class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</h6>
          }
          @default {
            <span class="naif-card-header__title naif-card__htitle">{{ shownTitle() }}</span>
          }
        }
      }
      <ng-content select="[naifCardHeaderMeta]" />
      <ng-content />
    </span>
    <span class="naif-card-header__end naif-card__hend">
      <ng-content select="[naifCardHeaderNote]" />
      <ng-content select="[naifCardHeaderActions]" />
    </span>
    @if (card?.collapsible()) {
      <button
        type="button"
        class="naif-card-header__toggle naif-card__collapse"
        [attr.aria-expanded]="!card!.collapsed()"
        [attr.aria-label]="card!.collapsed() ? expandText() : collapseText()"
        (click)="card!.toggle()"
      >
        <naif-icon name="chev-r" [size]="12" />
      </button>
    }`,
  host: {
    class: 'naif-card-header',
    // `title` is the header's words, not the browser's tooltip (K-13).
    '[attr.title]': 'null',
    '[class.naif-card-header--overline]': "shownVariant() === 'overline'",
    '[class.naif-card-header--wrap]': 'wrap()',
    '[class.naif-card-header--toggles]': 'toggles()',
    '(click)': 'onClick($event)',
  },
})
export class NaifCardHeader {
  protected readonly card = inject(NaifCard, { optional: true });
  protected readonly words = inject(NAIF_TEXT);

  /** An icon before the title. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** The card's title. Empty: whatever is projected stands alone. */
  readonly title = input('');
  /** UIStruct's name for {@link title}. */
  readonly heading = input('');
  /** The look: `title`, sentence case; `overline`, a LABEL in capitals. */
  readonly variant = input<NaifCardHeaderVariant | undefined>(undefined);
  /** UIStruct's name for {@link variant}. */
  readonly appearance = input<NaifCardHeaderVariant | undefined>(undefined);
  /** The title as a real heading, `h2`–`h6`; `null` keeps a span. */
  readonly level = input<NaifCardHeaderLevel>(null);
  /** A long title takes its lines instead of an ellipsis. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** The arrow's name while the card is open. Empty: the words' "Collapse". */
  readonly collapseLabel = input('');
  /** The arrow's name while the card is folded. Empty: the words' "Expand". */
  readonly expandLabel = input('');

  protected readonly shownTitle = computed(() => this.title() || this.heading());
  protected readonly shownVariant = computed(() => this.variant() ?? this.appearance() ?? 'title');
  protected readonly collapseText = computed(() => this.collapseLabel() || this.words.collapse);
  protected readonly expandText = computed(() => this.expandLabel() || this.words.expand);

  /** Only a collapsible card that asked for it folds from its header. */
  protected toggles(): boolean {
    return !!this.card?.collapsible() && !!this.card?.headerToggles();
  }

  /**
   * Anything with a click of its own keeps it — the arrow too, whose click
   * would otherwise come here and fold the card a second time.
   */
  protected onClick(event: MouseEvent): void {
    if (!this.toggles()) return;
    const target = event.target as Element | null;
    if (target?.closest(OWN)) return;
    // Choosing the title's words is not a click on the header.
    if (typeof getSelection === 'function' && getSelection()?.toString()) return;
    this.card?.toggle();
  }
}

/** A card's body (UIStruct `strct-card-block`): its padding, the body's type. */
@Component({
  selector: 'naif-card-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: { class: 'naif-card-block' },
})
export class NaifCardBlock {}

/** A card's footer (UIStruct `strct-card-footer`): a band strip, its buttons at the end. */
@Component({
  selector: 'naif-card-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: { class: 'naif-card-footer' },
})
export class NaifCardFooter {}

/**
 * Cards side by side (spec §2, §11): a grid of equal columns, 16px of air
 * between objects — never a shared edge. Three columns by default (the
 * compact grid); two once the grid is narrower than 1100px, one under 620px.
 *
 *   <naif-card-grid> <naif-object-card variant="compact" … /> … </naif-card-grid>
 *   <naif-card-grid [columns]="4"> … </naif-card-grid>
 *
 * With no cards — none yet, none matching, not loaded — the grid holds the
 * state component in their place (spec §19), and it spans the whole row:
 *
 *   <naif-card-grid>
 *     @for (c of clusters(); track c.id) { <naif-object-card … /> }
 *     @empty { <naif-empty-state variant="empty" noun="clusters" icon="cl" … /> }
 *   </naif-card-grid>
 */
@Component({
  selector: 'naif-card-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div
    class="naif-card-grid__cells"
    [style.--naif-card-columns]="columns()"
    [style.--naif-card-columns-m]="columnsM()"
  >
    <ng-content />
  </div>`,
  host: { class: 'naif-card-grid' },
  styles: [
    `
      .naif-card-grid {
        display: block;
        container: naif-object-cards / inline-size;
      }
      .naif-card-grid__cells {
        display: grid;
        grid-template-columns: repeat(var(--naif-card-columns, 3), minmax(0, 1fr));
        gap: var(--nf-object-gap);
      }
      /* A state in the cards' place spans the row (spec §19); on the
         ground, its one-line words stand at the cards' edge. */
      .naif-card-grid__cells > .naif-empty-state {
        grid-column: 1 / -1;
        --naif-empty-state-inset: 0;
      }
      @container naif-object-cards (max-width: 1100px) {
        .naif-card-grid__cells {
          grid-template-columns: repeat(var(--naif-card-columns-m, 2), minmax(0, 1fr));
        }
      }
      @container naif-object-cards (max-width: 620px) {
        .naif-card-grid__cells {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class NaifCardGrid {
  /** Columns at full width; three by default. */
  readonly columns = input(3, { transform: numberAttribute });
  protected readonly columnsM = computed(() => Math.min(2, Math.max(1, this.columns())));
}
