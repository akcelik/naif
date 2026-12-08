import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  computed,
  contentChild,
  inject,
  input,
  model,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifIcon } from '@akcelik/naif/icon';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifStatusDot } from '@akcelik/naif/status-dot';

/** How a panel stands on its own: UIStruct's `boxed` (framed) or `quiet` (a fold in text). */
export type NaifAccordionPanelVariant = 'boxed' | 'quiet';

/**
 * A stack of panels (K-47): one row for each, a line between them, the
 * line taken from where the stack stands — the list's rule (K-42). On the
 * page the rule, over and under it too; in a card the divider, which never
 * reaches the frame; in a dialog or a wizard the faintest row, over and
 * under; straight in a sheet the faintest row, edge to edge, and there the
 * whole title row is the target. It draws no frame of its own: a stack
 * that should be closed goes on a sheet.
 *
 *   <naif-accordion>
 *     @for (disk of disks; track disk.id) {
 *       <naif-accordion-panel [title]="disk.name">…</naif-accordion-panel>
 *     }
 *   </naif-accordion>
 *
 * Each panel opens on its own; any number can be open. A panel in a stack is a row, whatever its variant.
 */
@Component({
  selector: 'naif-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content />`,
  host: { class: 'naif-accordion' },
})
export class NaifAccordion {}

let nextPanel = 0;

/**
 * What stands beside a panel's title (K-47): a status, a tag, a small
 * button. It sits outside the title's button — the button is named by
 * the title alone, and a button cannot hold another — and describes it.
 *
 *   <naif-tag naifAccordionPanelMeta>Changed</naif-tag>
 */
@Directive({
  selector: '[naifAccordionPanelMeta]',
  host: { class: 'naif-accordion-panel__meta-item' },
})
export class NaifAccordionPanelMeta {}

/**
 * Something that folds away (K-47): a title that opens and closes what
 * follows it. On its own it is a framed row (`boxed`), or a fold in running
 * text (`quiet`) — how a thing works, the earlier versions, the raw request;
 * in a `naif-accordion` it is one of a stack of rows, whatever its variant.
 *
 *   <naif-accordion-panel variant="quiet" title="How deliveries are signed">…</naif-accordion-panel>
 *   <naif-accordion-panel title="Disk 2 · data.vhdx" [(expanded)]="open">
 *     <naif-tag naifAccordionPanelMeta>Changed</naif-tag>
 *     …
 *   </naif-accordion-panel>
 *
 * The title is a real heading (`level`, h3 by default) holding a button:
 * `aria-expanded`, `aria-controls` (WAI-ARIA's accordion). Its arrow is the
 * tree's — the same turning arrow, the same 140 ms, still under reduced
 * motion; it is no new motion. What stands beside the title — the
 * `status`'s dot and word, `[naifAccordionPanelMeta]` — is outside the
 * button and describes it.
 *
 * Closed, the content stays in the page, `hidden="until-found"`: the
 * browser's find in page reaches it and opens the panel. Its controls keep
 * what was typed in them.
 */
@Component({
  selector: 'naif-accordion-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifStatusDot, NgTemplateOutlet],
  template: `<ng-template #press>
      <button
        type="button"
        class="naif-accordion-panel__toggle naif-acc__head"
        [id]="headId"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="bodyId"
        [attr.aria-describedby]="meta() || dot() ? metaId : null"
        (click)="toggle()"
      >
        <span class="naif-accordion-panel__twist"><naif-icon name="chev-r" [size]="12" /></span>
        <span class="naif-accordion-panel__words">{{ shownTitle() }}</span>
      </button>
    </ng-template>
    <div class="naif-accordion-panel__head">
      @switch (level()) {
        @case (2) {
          <h2 class="naif-accordion-panel__heading"><ng-container *ngTemplateOutlet="press" /></h2>
        }
        @case (4) {
          <h4 class="naif-accordion-panel__heading"><ng-container *ngTemplateOutlet="press" /></h4>
        }
        @case (5) {
          <h5 class="naif-accordion-panel__heading"><ng-container *ngTemplateOutlet="press" /></h5>
        }
        @case (6) {
          <h6 class="naif-accordion-panel__heading"><ng-container *ngTemplateOutlet="press" /></h6>
        }
        @default {
          <h3 class="naif-accordion-panel__heading"><ng-container *ngTemplateOutlet="press" /></h3>
        }
      }
      <span class="naif-accordion-panel__meta" [id]="metaId">
        @if (dot(); as s) {
          <naif-status-dot class="naif-accordion-panel__status" [status]="s" />
        }
        <ng-content select="[naifAccordionPanelMeta]"
      /></span>
    </div>
    <div
      class="naif-accordion-panel__body"
      [id]="bodyId"
      [attr.hidden]="expanded() ? null : 'until-found'"
      (beforematch)="expanded.set(true)"
    >
      <div class="naif-accordion-panel__content"><ng-content /></div>
    </div>`,
  host: {
    class: 'naif-accordion-panel',
    '[class.naif-accordion-panel--open]': 'expanded()',
    '[class.naif-accordion-panel--boxed]': "!stack && shownVariant() === 'boxed'",
    '[class.naif-accordion-panel--quiet]': "shownVariant() === 'quiet'",
    '[attr.data-status]': 'dot()',
    // The title is the panel's words, never a native tooltip (K-13).
    '[attr.title]': 'null',
  },
  // The stack's rules too: a panel always comes with them, a stack never
  // comes without a panel.
  styles: [
    `
      /* ── A panel ─────────────────────────────────────────────────── */
      .naif-accordion-panel {
        display: block;
        min-width: 0;
      }
      .naif-accordion-panel__head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .naif-accordion-panel__heading {
        display: flex;
        flex: 1 1 auto;
        min-width: 0;
        margin: 0;
        font: inherit;
      }
      /* On its own, a fold in running text: the arrow and the words, as
         wide as they are; the words quiet until the hand comes. */
      .naif-accordion-panel__toggle {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        font-weight: 500;
        color: var(--nf-text-secondary);
        text-align: start;
        cursor: pointer;
      }
      .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      /* The tree's turning arrow (spec §14): 12px in a 16px box. */
      .naif-accordion-panel__twist {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        color: var(--nf-text-tertiary);
      }
      .naif-accordion-panel__twist > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-accordion-panel:dir(rtl) .naif-accordion-panel__twist > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-accordion-panel--open
        > .naif-accordion-panel__head
        .naif-accordion-panel__twist
        > .naif-icon,
      .naif-accordion-panel--open:dir(rtl)
        > .naif-accordion-panel__head
        .naif-accordion-panel__twist
        > .naif-icon {
        transform: rotate(90deg);
      }
      .naif-accordion-panel__words {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-accordion-panel__meta {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
      }
      .naif-accordion-panel__meta:empty {
        display: none;
      }
      /* The content starts under the words, past the arrow. The body
         itself has no box: closed (until-found) it takes no room. */
      .naif-accordion-panel__content {
        padding-block-start: 8px;
        padding-inline-start: 24px;
      }

      /* ── Boxed, on its own: a row lifted by the sheet's shadow (K-80) ── */
      .naif-accordion-panel--boxed {
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
      }
      .naif-accordion-panel--boxed > .naif-accordion-panel__head {
        align-items: stretch;
        padding-inline-end: 16px;
      }
      .naif-accordion-panel--boxed
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle {
        display: flex;
        flex: 1 1 auto;
        padding-block: var(--nf-grid-cell-y);
        padding-inline-start: 16px;
        font: var(--nf-type-cell);
        font-weight: 500;
        color: var(--nf-text-primary);
      }
      .naif-accordion-panel--boxed
        > .naif-accordion-panel__head:has(
          > .naif-accordion-panel__heading
            > .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover'])
        ) {
        background: var(--nf-surface-hover);
      }
      .naif-accordion-panel--boxed
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle:focus-visible {
        outline: 0;
        box-shadow: none;
      }
      .naif-accordion-panel--boxed
        > .naif-accordion-panel__head:has(
          > .naif-accordion-panel__heading
            > .naif-accordion-panel__toggle:is(:focus-visible, [data-naif-state~='focus'])
        ) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-accordion-panel--boxed > .naif-accordion-panel__body {
        font: var(--nf-type-cell);
      }
      .naif-accordion-panel--boxed > .naif-accordion-panel__body > .naif-accordion-panel__content {
        padding-block: 0 var(--nf-grid-cell-y);
        padding-inline: 40px 16px;
      }

      /* ── A stack ─────────────────────────────────────────────────── */
      .naif-accordion {
        --naif-accordion-line: var(--nf-line-rule);
        display: block;
        min-width: 0;
        border-block: 1px solid var(--naif-accordion-line);
      }
      /* Where it is decides its line (spec §6), as for the list (K-42). */
      :is(.naif-card, .naif-object-card) .naif-accordion {
        --naif-accordion-line: var(--nf-line-divider);
        border-block: 0;
      }
      :is(.naif-sheet, .naif-modal__body, .naif-wizard) .naif-accordion {
        --naif-accordion-line: var(--nf-line-row);
        border-block: 1px solid var(--naif-accordion-line);
      }
      .naif-sheet > .naif-accordion {
        border-block: 0;
      }
      .naif-accordion > .naif-accordion-panel + .naif-accordion-panel {
        border-block-start: 1px solid var(--naif-accordion-line);
      }
      /* A row: the datagrid's height in each density, the whole width the
         button; a 28px button beside it does not make the row taller. */
      .naif-accordion > .naif-accordion-panel > .naif-accordion-panel__head {
        align-items: stretch;
      }
      .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle {
        display: flex;
        flex: 1 1 auto;
        padding-block: var(--nf-grid-cell-y);
        font: var(--nf-type-cell);
        font-weight: 500;
        color: var(--nf-text-primary);
      }
      .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover'])
        .naif-accordion-panel__twist {
        color: var(--nf-text-secondary);
      }
      .naif-accordion > .naif-accordion-panel > .naif-accordion-panel__body {
        font: var(--nf-type-cell);
      }
      .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__body
        > .naif-accordion-panel__content {
        padding-block: 0 var(--nf-grid-cell-y);
      }

      /* Straight in a sheet: rows edge to edge, the heading row the
         target — the hover's tone, and the focus turned inward (K-14). */
      .naif-sheet > .naif-accordion > .naif-accordion-panel > .naif-accordion-panel__head {
        padding-inline-end: 16px;
      }
      .naif-sheet
        > .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle {
        padding-inline-start: 16px;
      }
      .naif-sheet
        > .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__body
        > .naif-accordion-panel__content {
        padding-inline: 40px 16px;
      }
      .naif-sheet
        > .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head:has(
          > .naif-accordion-panel__heading
            > .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover'])
        ) {
        background: var(--nf-surface-hover);
      }
      .naif-sheet
        > .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head
        > .naif-accordion-panel__heading
        > .naif-accordion-panel__toggle:focus-visible {
        outline: 0;
        box-shadow: none;
      }
      .naif-sheet
        > .naif-accordion
        > .naif-accordion-panel
        > .naif-accordion-panel__head:has(
          > .naif-accordion-panel__heading
            > .naif-accordion-panel__toggle:is(:focus-visible, [data-naif-state~='focus'])
        ) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      @media (forced-colors: active) {
        .naif-accordion-panel--boxed
          > .naif-accordion-panel__head:has(
            > .naif-accordion-panel__heading
              > .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover'])
          ),
        .naif-sheet
          > .naif-accordion
          > .naif-accordion-panel
          > .naif-accordion-panel__head:has(
            > .naif-accordion-panel__heading
              > .naif-accordion-panel__toggle:is(:hover, [data-naif-state~='hover'])
          ) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-accordion-panel--boxed {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifAccordionPanel {
  /** The title: what folds away. */
  readonly title = input<string | undefined>(undefined);
  /** UIStruct's name for {@link title}. */
  readonly heading = input<string | undefined>(undefined);
  /** The title's heading level; `h3` by default. */
  readonly level = input<NaifHeadingLevel>(3);
  /** The result of what the panel reports: a dot and its word beside the title. */
  readonly status = input<NaifStatus>('neutral');
  /** Open (two-way). */
  readonly expanded = model(false);
  /** On its own: `boxed`, a framed row; `quiet`, a fold in running text. */
  readonly variant = input<NaifAccordionPanelVariant | undefined>(undefined);
  /** UIStruct's name for {@link variant}. */
  readonly appearance = input<NaifAccordionPanelVariant | undefined>(undefined);

  /** Whatever stands beside the title, so the button can be described by it. */
  protected readonly meta = contentChild(NaifAccordionPanelMeta);
  /** In a stack every panel is a row; the stack draws it. */
  protected readonly stack = inject(NaifAccordion, { optional: true }) !== null;
  protected readonly shownTitle = computed(() => this.title() ?? this.heading() ?? '');
  protected readonly shownVariant = computed(() => this.variant() ?? this.appearance() ?? 'boxed');
  /** The state worth a dot: anything but neutral. */
  protected readonly dot = computed(() => (this.status() === 'neutral' ? null : this.status()));

  protected readonly bodyId = `naif-accordion-panel-${nextPanel++}`;
  protected readonly headId = `${this.bodyId}-head`;
  protected readonly metaId = `${this.bodyId}-meta`;

  /** Open it if closed, close it if open. */
  toggle(): void {
    this.expanded.update((open) => !open);
  }
}
