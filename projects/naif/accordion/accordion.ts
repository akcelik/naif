import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  contentChild,
  input,
  model,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NaifIcon } from '@akcelik/naif/icon';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';

let nextPanel = 0;

/**
 * What stands beside a panel's heading (K-47): a status, a tag, a small
 * button. It sits outside the heading's button — the button is named by
 * the heading alone, and a button cannot hold another — and describes it.
 *
 *   <naif-tag naifAccordionMeta>Changed</naif-tag>
 */
@Directive({
  selector: '[naifAccordionMeta]',
  host: { class: 'naif-accordion-panel__meta-item' },
})
export class NaifAccordionMeta {}

/**
 * Something that folds away (K-47): a heading that opens and closes what
 * follows it. On its own it is a fold in running text — how a thing works,
 * the earlier versions, the raw request; in a `naif-accordion` it is one of
 * a stack of rows.
 *
 *   <naif-accordion-panel heading="How deliveries are signed">…</naif-accordion-panel>
 *   <naif-accordion-panel heading="Disk 2 · data.vhdx" [(expanded)]="open">
 *     <naif-tag naifAccordionMeta>Changed</naif-tag>
 *     …
 *   </naif-accordion-panel>
 *
 * The heading is a real heading (`headingLevel`, h3 by default) holding a
 * button: `aria-expanded`, `aria-controls` (WAI-ARIA's accordion). Its arrow
 * is the tree's — the same turning arrow, the same 140 ms, still under
 * reduced motion; it is no new motion. What stands beside the heading
 * (`[naifAccordionMeta]`) is outside the button and describes it.
 *
 * Closed, the content stays in the page, `hidden="until-found"`: the
 * browser's find in page reaches it and opens the panel. Its controls keep
 * what was typed in them.
 */
@Component({
  selector: 'naif-accordion-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NgTemplateOutlet],
  template: `<ng-template #press>
      <button
        type="button"
        class="naif-accordion-panel__toggle"
        [id]="headId"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="bodyId"
        [attr.aria-describedby]="meta() ? metaId : null"
        (click)="toggle()"
      >
        <span class="naif-accordion-panel__twist"><naif-icon name="chev-r" [size]="12" /></span>
        <span class="naif-accordion-panel__words">{{ heading() }}</span>
      </button>
    </ng-template>
    <div class="naif-accordion-panel__head">
      @switch (headingLevel()) {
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
      <span class="naif-accordion-panel__meta" [id]="metaId"
        ><ng-content select="[naifAccordionMeta]"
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
      }
    `,
  ],
})
export class NaifAccordionPanel {
  /** The heading: what folds away. */
  readonly heading = input.required<string>();
  /** The heading's level; `h3` by default. */
  readonly headingLevel = input<NaifHeadingLevel>(3);
  /** Open (two-way). */
  readonly expanded = model(false);

  /** Whatever stands beside the heading, so the button can be described by it. */
  protected readonly meta = contentChild(NaifAccordionMeta);

  protected readonly bodyId = `naif-accordion-panel-${nextPanel++}`;
  protected readonly headId = `${this.bodyId}-head`;
  protected readonly metaId = `${this.bodyId}-meta`;

  /** Open it if closed, close it if open. */
  toggle(): void {
    this.expanded.update((open) => !open);
  }
}

/**
 * A stack of panels (K-47): one row for each, a line between them, the
 * line taken from where the stack stands — the list's rule (K-42). On the
 * page the rule, over and under it too; in a card the divider, which never
 * reaches the frame; in a dialog or a wizard the faintest row, over and
 * under; straight in a sheet the faintest row, edge to edge, and there the
 * whole heading row is the target. It draws no frame of its own: a stack
 * that should be closed goes on a sheet.
 *
 *   <naif-accordion>
 *     @for (disk of disks; track disk.id) {
 *       <naif-accordion-panel [heading]="disk.name">…</naif-accordion-panel>
 *     }
 *   </naif-accordion>
 *
 * Each panel opens on its own; any number can be open.
 */
@Component({
  selector: 'naif-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content />`,
  host: { class: 'naif-accordion' },
})
export class NaifAccordion {}
