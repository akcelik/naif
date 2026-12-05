import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  HostAttributeToken,
  ViewEncapsulation,
  booleanAttribute,
  contentChild,
  inject,
  input,
} from '@angular/core';

/**
 * What a row starts with — its state, its kind, its time:
 * `<naif-badge naifListLead status="critical">Critical</naif-badge>`,
 * `<naif-glyph naifListLead name="vm" />`, `<time naifListLead>11:46</time>`.
 * The leads of a list share one column, so every title starts on one line.
 */
@Directive({ selector: '[naifListLead]' })
export class NaifListLead {}

/**
 * The quiet line under a row's title — where it is, what it belongs to:
 * `<span naifListDetail mono>DS-DC2-03</span>`. `mono` sets an identifier
 * in mono.
 */
@Directive({
  selector: '[naifListDetail]',
  host: {
    class: 'naif-list-item__detail',
    '[class.naif-list-item__detail--mono]': 'mono()',
  },
})
export class NaifListDetail {
  /** An identifier, in mono. */
  readonly mono = input(false, { transform: booleanAttribute });
}

/**
 * Quiet words at the end of a row — a time, a count, a size — standing
 * at the end of their column: `<span naifListMeta>2 min ago</span>`.
 * Plain words take their own direction: a number with its unit reads left
 * to right in every language, words in a right-to-left one read in theirs.
 * A status or a progress there is laid out the page's way.
 */
@Directive({ selector: '[naifListMeta]' })
export class NaifListMeta {}

/**
 * What can be done with the row's thing, at its end — a 28px button, or
 * several in one element: `<button naif-button size="sm" naifListAction>
 * Acknowledge</button>`. Each keeps its own tab stop.
 */
@Directive({ selector: '[naifListAction]' })
export class NaifListAction {}

/**
 * The row's title as a way to the thing: an `a` that goes to it, or a
 * `button` that shows it (in a master and detail, the detail beside).
 *
 *   <a naifListLink [href]="…">DC2.TnD.CL.01</a>
 *   <button naifListLink [current]="run === shown()" (click)="show(run)">Run 412</button>
 *
 * In a list put straight in a sheet the whole row is its target: the row
 * takes the hover tone, a click anywhere on it that is not on something of
 * its own (an action, a selection of text) goes to the title, and the
 * keyboard's focus on the title turns the halo inward on the row. Elsewhere
 * — a card, a dialog, the page — the title is a linked name: the accent,
 * 500, no underline.
 *
 * `current` marks the thing that is shown now (`aria-current`): in a sheet
 * the row takes the selection's tint, elsewhere the name its ink.
 */
@Directive({
  selector: 'a[naifListLink], button[naifListLink]',
  host: {
    class: 'naif-list__link',
    '[class.naif-list__link--current]': 'current()',
    '[attr.aria-current]': "current() ? 'true' : null",
    '[attr.type]': 'type',
  },
})
export class NaifListLink {
  /** The thing shown now: `aria-current`, and the row's selection tint. */
  readonly current = input(false, { transform: booleanAttribute });

  /** A button does nothing but show: it never submits a form it is in. */
  protected readonly type = ((given: string | null) =>
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'BUTTON'
      ? (given ?? 'button')
      : given)(inject(new HostAttributeToken('type'), { optional: true }));
}

/** What a click on a row's own control lands on: it is not the row's. */
const OWN = 'a, button, input, select, textarea, label, summary, [tabindex], [contenteditable]';

/**
 * One row of a {@link NaifList}: lead · title, with its detail under it ·
 * meta · action.
 *
 *   <li naif-list-item>
 *     <naif-badge naifListLead status="critical">Critical</naif-badge>
 *     Datastore latency above 40 ms
 *     <span naifListDetail mono>DS-DC2-03</span>
 *     <span naifListMeta>11:46</span>
 *     <button naif-button size="sm" naifListAction>Acknowledge</button>
 *   </li>
 *
 * Every part but the title may be left out. The title and the detail wrap;
 * nothing ends in an ellipsis. `mono` sets the title as an identifier.
 */
@Component({
  selector: 'li[naif-list-item]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div class="naif-list-item__lead"><ng-content select="[naifListLead]" /></div>
    <div class="naif-list-item__main">
      <span class="naif-list-item__title"><ng-content /></span
      ><ng-content select="[naifListDetail]" />
    </div>
    <div class="naif-list-item__meta"><ng-content select="[naifListMeta]" /></div>
    <div class="naif-list-item__action"><ng-content select="[naifListAction]" /></div>`,
  host: {
    class: 'naif-list-item',
    '[class.naif-list-item--mono]': 'mono()',
    '[class.naif-list-item--link]': '!!link()',
    '[class.naif-list-item--current]': '!!link()?.current()',
    '(click)': 'onClick($event)',
  },
})
export class NaifListItem {
  /** The title is an identifier, in mono. */
  readonly mono = input(false, { transform: booleanAttribute });

  protected readonly link = contentChild(NaifListLink);
  private readonly linkElement = contentChild(NaifListLink, { read: ElementRef });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** In a sheet the row is the title's target; its own controls stay theirs. */
  protected onClick(event: MouseEvent): void {
    const link = this.linkElement()?.nativeElement as HTMLElement | undefined;
    const row = this.host.nativeElement;
    if (!link || event.defaultPrevented) return;
    if (!row.parentElement?.parentElement?.classList.contains('naif-sheet')) return;
    const own = (event.target as Element).closest(OWN);
    if (own && row.contains(own)) return;
    if (row.ownerDocument.getSelection()?.toString()) return;
    link.click();
  }
}

/**
 * A list of things (K-42): alarms, findings, the members of a group, the
 * objects an action will touch. A table needs columns and a header to be
 * worth its rows; a short list of things with a state needs neither.
 *
 *   <naif-sheet title="Active alarms">
 *     <ul naif-list>
 *       <li naif-list-item>…</li>
 *     </ul>
 *   </naif-sheet>
 *
 * The rows share one grid: every lead, title, meta and action stands in its
 * own column, whatever each row holds. The list draws its lines from where
 * it is (spec §6):
 *
 * - **Straight in a sheet:** rows run edge to edge, 16px in, on `line-row`,
 *   between the band and the frame; a row with a {@link NaifListLink} is a
 *   target, as a tree's row is.
 * - **In a card:** the rows start on the card's text and part on
 *   `line-divider`, which never touches the frame.
 * - **In a dialog, or a wizard:** on `line-row`, over the first row and
 *   under the last as well, as the confirmation's objects are.
 * - **On the page:** on `line-rule`, over and under too.
 *
 * A row's height is the datagrid's, in either density. Under 400px a row's
 * meta and action go under its title. With nothing to list, put the state
 * (`naif-empty-state`) in its place, not an empty list.
 */
@Component({
  selector: 'ul[naif-list], ol[naif-list]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-list',
    // Safari stops calling a list a list once its markers are gone.
    role: 'list',
  },
  styles: [
    `
      /* One grid for the list, the rows its subgrids: lead, title, meta and
         action each in their own column, whatever a row holds. */
      .naif-list {
        --naif-list-line: var(--nf-line-rule);
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        margin: 0;
        padding: 0;
        border-block: 1px solid var(--naif-list-line);
        list-style: none;
        container: naif-list / inline-size;
      }
      /* Where it is decides its line (spec §6): the page's rule; in a card
         the divider, which never reaches the frame; on a sheet, a dialog
         or a wizard the faintest row. A dialog opened from a card is a
         layer: the later rule wins. Amid text the list is closed over and
         under; in a card and straight in a sheet only its rows part, the
         card's regions and the sheet's band and frame close it. */
      :is(.naif-card, .naif-object-card) .naif-list {
        --naif-list-line: var(--nf-line-divider);
        border-block: 0;
      }
      :is(.naif-sheet, .naif-modal__body, .naif-wizard) .naif-list {
        --naif-list-line: var(--nf-line-row);
        border-block: 1px solid var(--naif-list-line);
      }
      .naif-sheet > .naif-list {
        border-block: 0;
      }

      /* A row: the datagrid's height in each density; lines only between. */
      .naif-list-item {
        display: grid;
        grid-column: 1 / -1;
        grid-template-columns: subgrid;
        align-items: center;
        padding-block: var(--nf-grid-cell-y);
        font: var(--nf-type-cell);
        color: var(--nf-text-primary);
      }
      .naif-list-item + .naif-list-item {
        border-top: 1px solid var(--naif-list-line);
      }
      /* Straight in a sheet the rows run edge to edge. */
      .naif-sheet > .naif-list > .naif-list-item {
        padding-inline: 16px;
      }

      .naif-list-item__lead,
      .naif-list-item__meta,
      .naif-list-item__action {
        display: flex;
        align-items: center;
        white-space: nowrap;
      }
      .naif-list-item__lead:empty,
      .naif-list-item__meta:empty,
      .naif-list-item__action:empty {
        display: none;
      }
      .naif-list-item__lead {
        grid-column: 1;
        gap: 8px;
        margin-inline-end: 12px;
      }
      .naif-list-item__main {
        grid-column: 2;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-list-item__title,
      .naif-list-item__detail {
        display: block;
      }
      .naif-list-item--mono .naif-list-item__title {
        font: var(--nf-type-mono-m);
        letter-spacing: var(--nf-type-mono-m-tracking);
      }
      .naif-list-item__detail {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-list-item__detail--mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      /* A time, a count: quiet, at the end of its column. */
      /* Plain words take their own direction — a number with its unit
         reads left to right in every language. A component there (a
         status, an inline progress) is laid out the page's way, as in the
         lead: its dot before its word, its line filling from the start. */
      .naif-list-item__meta > :not([class*='naif-']) {
        unicode-bidi: plaintext;
      }
      .naif-list-item__meta {
        grid-column: 3;
        justify-self: end;
        margin-inline-start: 16px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      /* A 28px button does not make the row taller: it takes the row's
         padding, as the datagrid's action cell does. */
      .naif-list-item__action {
        grid-column: 4;
        justify-content: flex-end;
        gap: 8px;
        margin-block: calc(-1 * var(--nf-grid-cell-y));
        margin-inline-start: 12px;
      }

      /* The title as a way to the thing: a linked name. */
      .naif-list__link {
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        font-weight: 500;
        letter-spacing: inherit;
        text-align: start;
        text-decoration: none;
        color: var(--nf-accent);
        cursor: pointer;
      }
      .naif-list__link:hover {
        color: var(--nf-accent-hover);
      }
      .naif-list__link--current,
      .naif-list__link--current:hover {
        color: var(--nf-text-primary);
      }

      /* Straight in a sheet, the row is the target, as a tree's row: the
         title keeps its ink, the row takes the hover tone, the current
         row the selection's tint and its title 500, and the keyboard's
         focus turns the halo inward on the row (K-14). */
      .naif-sheet > .naif-list .naif-list__link {
        font-weight: inherit;
        color: inherit;
      }
      .naif-sheet > .naif-list .naif-list__link:focus-visible {
        outline: none;
        box-shadow: none;
      }
      .naif-sheet > .naif-list > .naif-list-item--link {
        cursor: pointer;
      }
      .naif-sheet > .naif-list > .naif-list-item--link:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-sheet > .naif-list > .naif-list-item--current,
      .naif-sheet > .naif-list > .naif-list-item--current:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-selected);
      }
      .naif-sheet > .naif-list > .naif-list-item--current .naif-list-item__title {
        font-weight: 500;
      }
      .naif-sheet
        > .naif-list
        > .naif-list-item--link:is(
          :has(.naif-list__link:focus-visible),
          [data-naif-state~='focus']
        ) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      /* Narrow: the title takes the row; meta and action go under it. */
      @container naif-list (width < 400px) {
        .naif-list-item__lead {
          grid-row: 1 / span 2;
        }
        .naif-list-item__main {
          grid-column: 2 / -1;
        }
        .naif-list-item__meta {
          grid-row: 2;
          grid-column: 2;
          justify-self: start;
          margin-inline-start: 0;
        }
        .naif-list-item__action {
          grid-row: 2;
          grid-column: 3 / -1;
          margin-block: 4px 0;
        }
      }

      @media (forced-colors: active) {
        .naif-sheet > .naif-list > .naif-list-item--link:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-sheet > .naif-list > .naif-list-item--current,
        .naif-sheet > .naif-list > .naif-list-item--current:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-sheet
          > .naif-list
          > .naif-list-item--link:is(
            :has(.naif-list__link:focus-visible),
            [data-naif-state~='focus']
          ) {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
        }
      }
    `,
  ],
})
export class NaifList {}
