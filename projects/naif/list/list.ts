import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  HostAttributeToken,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NaifTooltips } from '@akcelik/naif/tooltip';

/**
 * What a row starts with — its state, its kind, its time:
 * `<naif-badge naifListItemLeading status="critical">Critical</naif-badge>`,
 * `<naif-icon naifListItemLeading name="vm" />`, `<time naifListItemLeading>11:46</time>`.
 * The leads of a list share one column, so every title starts on one line.
 */
@Directive({ selector: '[naifListItemLeading]' })
export class NaifListItemLeading {}

/**
 * The quiet line under a row's title — where it is, what it belongs to:
 * `<span naifListItemDescription mono>DS-DC2-03</span>`. `mono` sets an
 * identifier in mono.
 */
@Directive({
  selector: '[naifListItemDescription]',
  host: {
    class: 'naif-list-item__description naif-li__desc',
    '[class.naif-list-item__description--mono]': 'mono()',
  },
})
export class NaifListItemDescription {
  /** An identifier, in mono. */
  readonly mono = input(false, { transform: booleanAttribute });
}

/**
 * Quiet words at the end of a row — a time, a count, a size — standing
 * at the end of their column: `<span naifListItemMeta>2 min ago</span>`.
 * Plain words take their own direction: a number with its unit reads left
 * to right in every language, words in a right-to-left one read in theirs.
 * A status or a progress there is laid out the page's way.
 */
@Directive({ selector: '[naifListItemMeta]' })
export class NaifListItemMeta {}

/**
 * What can be done with the row's thing, at its end — a 28px button, or
 * several in one element: `<button naif-button size="sm" naifListItemTrailing>
 * Acknowledge</button>`. Each keeps its own tab stop, apart from the row's.
 */
@Directive({ selector: '[naifListItemTrailing]' })
export class NaifListItemTrailing {}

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
 * 500, no underline. A row that acts rather than goes is `interactive`.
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
 * One row of a {@link NaifList}: leading · title, with its description
 * under it · meta · trailing.
 *
 *   <naif-list-item interactive (activated)="open(alarm)">
 *     <naif-badge naifListItemLeading status="critical">Critical</naif-badge>
 *     Datastore latency above 40 ms
 *     <span naifListItemDescription mono>DS-DC2-03</span>
 *     <span naifListItemMeta>11:46</span>
 *     <button naif-button size="sm" naifListItemTrailing>Acknowledge</button>
 *   </naif-list-item>
 *
 * Every part but the title may be left out. The title and the description
 * wrap; nothing ends in an ellipsis. `mono` sets the title as an identifier.
 *
 * `interactive` makes the row act: its leading, title and meta become one
 * native `button`, a click anywhere on the row that is not on something of
 * its own goes to it, and it emits `activated`. The trailing controls stay
 * their own tab stops, so "open this alarm" and "acknowledge it" are two
 * targets. `disabled` keeps the row's tab stop and says `aria-disabled`;
 * `disabledReason` says why in the Naif tooltip, only while it is disabled
 * (K-13, K-64).
 */
@Component({
  selector: 'naif-list-item, li[naif-list-item]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifStatusDot],
  template: `<ng-template #body
      ><span class="naif-list-item__leading">
        @if (status(); as s) {
          <naif-status-dot class="naif-list-item__status" [status]="s" />
        }
        <ng-content select="[naifListItemLeading]" /></span
      ><span class="naif-list-item__main"
        ><span class="naif-list-item__title naif-li__title"><ng-content /></span
        ><ng-content select="[naifListItemDescription]" /></span
      ><span class="naif-list-item__meta naif-li__meta"
        ><ng-content select="[naifListItemMeta]" /></span
    ></ng-template>
    @if (interactive()) {
      <button
        type="button"
        class="naif-list-item__press naif-li__main"
        [attr.aria-current]="selected() ? 'true' : null"
        [attr.aria-disabled]="disabled() ? 'true' : null"
        [attr.aria-description]="reason() || null"
        (click)="activate()"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </button>
    } @else {
      <ng-container [ngTemplateOutlet]="body" />
    }
    <span class="naif-list-item__trailing"><ng-content select="[naifListItemTrailing]" /></span>`,
  host: {
    class: 'naif-list-item',
    '[attr.role]': "element ? 'listitem' : null",
    '[class.naif-list-item--mono]': 'mono()',
    '[class.naif-list-item--wrap]': 'wrap()',
    '[class.naif-list-item--interactive]': 'interactive()',
    '[class.naif-list-item--disabled]': 'disabled()',
    '[class.naif-list-item--selected]': 'selected()',
    '[class.naif-list-item--link]': '!!link()',
    '[class.naif-list-item--current]': '!!link()?.current()',
    '[attr.data-status]': 'status()',
    '[attr.aria-current]': "selected() && !interactive() ? 'true' : null",
    '[attr.aria-disabled]': "disabled() && !interactive() ? 'true' : null",
    '(click)': 'onClick($event)',
  },
})
export class NaifListItem {
  /** The title is an identifier, in mono. */
  readonly mono = input(false, { transform: booleanAttribute });
  /**
   * The row acts on a click, Enter or Space and emits `activated`; its
   * trailing controls stay apart.
   */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * The title and description wrap and the leading stands on the title's
   * first line. A Naif row never ends in an ellipsis, so only the lead's
   * place changes; `naif-list [wrap]` does it for every row.
   */
  readonly wrap = input(false, { transform: booleanAttribute });
  /**
   * The row cannot act. It keeps its tab stop and says `aria-disabled`, so
   * that its reason can be read.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Why the row cannot act, in the Naif tooltip; only while it is `disabled`. */
  readonly disabledReason = input('');
  /** The current row: `aria-current`, and the selection's tint. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** The row's state: a dot before its leading, its word for the screen reader. */
  readonly status = input<NaifStatus | null>(null);
  /** An `interactive` row was activated. */
  readonly activated = output<void>();

  protected readonly link = contentChild(NaifListLink);
  private readonly linkElement = contentChild(NaifListLink, { read: ElementRef });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** A `naif-list-item` element says it is an item; an `li` already does. */
  protected readonly element = this.host.nativeElement.tagName !== 'LI';
  /** The reason, while there is one to give. */
  protected readonly reason = computed(() => (this.disabled() ? this.disabledReason() : ''));

  constructor() {
    const tip = inject(NaifTooltips).attach(this.host.nativeElement, () => this.reason(), 1);
    effect(() => {
      this.reason();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());
  }

  protected activate(): void {
    if (this.interactive() && !this.disabled()) this.activated.emit();
  }

  /**
   * An interactive row, or a row with a title link straight in a sheet, is
   * its target as a whole; its own controls and a selection of its text
   * stay theirs.
   */
  protected onClick(event: MouseEvent): void {
    const row = this.host.nativeElement;
    const target = this.interactive()
      ? row.querySelector<HTMLElement>(':scope > .naif-list-item__press')
      : (this.linkElement()?.nativeElement as HTMLElement | undefined);
    if (!target || event.defaultPrevented) return;
    if (!this.interactive() && !row.parentElement?.parentElement?.classList.contains('naif-sheet'))
      return;
    const own = (event.target as Element).closest(OWN);
    if (own && row.contains(own)) return;
    if (row.ownerDocument.getSelection()?.toString()) return;
    target.click();
  }
}

/**
 * A list of things (K-42): alarms, findings, the members of a group, the
 * objects an action will touch. A table needs columns and a header to be
 * worth its rows; a short list of things with a state needs neither.
 *
 *   <naif-sheet title="Active alarms">
 *     <naif-list>
 *       <naif-list-item>…</naif-list-item>
 *     </naif-list>
 *   </naif-sheet>
 *
 * It is a `naif-list` with `naif-list-item`s, or a native `ul`/`ol` with
 * `li`s. The rows share one grid: every leading, title, meta and trailing
 * stands in its own column, whatever each row holds. The list draws its
 * lines from where it is (spec §6):
 *
 * - **Straight in a sheet:** rows run edge to edge, 16px in, on `line-row`,
 *   between the band and the frame; a row with a {@link NaifListLink}, or an
 *   `interactive` one, is a target, as a tree's row is.
 * - **In a card:** the rows start on the card's text and part on
 *   `line-divider`, which never touches the frame.
 * - **In a dialog, or a wizard:** on `line-row`, over the first row and
 *   under the last as well, as the confirmation's objects are.
 * - **On the page:** on `line-rule`, over and under too.
 *
 * A row's height is the datagrid's, in the page's density; `dense` takes the
 * compact one. Under 400px a row's meta goes under its title; its trailing
 * stays at the title's end, as UIStruct's does (K-70).
 * With no rows, `emptyText` puts the empty state in their place.
 */
@Component({
  selector: 'naif-list, ul[naif-list], ol[naif-list]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifEmptyState],
  template: `<ng-content />
    @if (emptyText() && !items().length) {
      <li class="naif-list__empty">
        <naif-empty-state
          [titleLevel]="null"
          variant="empty"
          size="sm"
          [title]="emptyText()"
          [live]="false"
        />
      </li>
    }`,
  host: {
    class: 'naif-list',
    // Safari stops calling a list a list once its markers are gone.
    role: 'list',
    '[attr.aria-label]': 'name()',
    '[attr.data-naif-density]': "dense() ? 'compact' : null",
    '[class.naif-list--wrap]': 'wrap()',
    '[class.naif-list--flush]': 'flush()',
    '[class.naif-list--plain]': '!dividers()',
  },
  styles: [
    `
      /* One grid for the list, the rows its subgrids: leading, title, meta
         and trailing each in their own column, whatever a row holds. */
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
      .naif-sheet > .naif-list,
      .naif-list.naif-list--flush {
        border-block: 0;
      }
      /* Anything that is not a row spans the lot. */
      .naif-list > :not(.naif-list-item) {
        grid-column: 1 / -1;
      }
      .naif-list__empty {
        display: block;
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
      .naif-list--plain > .naif-list-item + .naif-list-item {
        border-top: 0;
      }
      /* Straight in a sheet the rows run edge to edge; flush, they start on
         the text around them. */
      .naif-sheet > .naif-list > .naif-list-item {
        padding-inline: 16px;
      }
      .naif-sheet > .naif-list.naif-list--flush > .naif-list-item {
        padding-inline: 0;
      }

      /* An interactive row: its leading, title and meta are one button. */
      .naif-list-item__press {
        display: grid;
        grid-column: 1 / 4;
        grid-template-columns: subgrid;
        align-items: inherit;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        letter-spacing: inherit;
        text-align: start;
        color: inherit;
        cursor: pointer;
      }
      .naif-list-item__press:focus-visible {
        outline: none;
        box-shadow: none;
      }

      .naif-list-item__leading,
      .naif-list-item__meta,
      .naif-list-item__trailing {
        display: flex;
        align-items: center;
        white-space: nowrap;
      }
      .naif-list-item__leading:empty,
      .naif-list-item__meta:empty,
      .naif-list-item__trailing:empty {
        display: none;
      }
      .naif-list-item__leading {
        grid-column: 1;
        gap: 8px;
        margin-inline-end: 12px;
      }
      .naif-list-item__main {
        display: block;
        grid-column: 2;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-list-item__title,
      .naif-list-item__description {
        display: block;
      }
      .naif-list-item--mono .naif-list-item__title {
        font: var(--nf-type-mono-m);
        letter-spacing: var(--nf-type-mono-m-tracking);
      }
      .naif-list-item__description {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-list-item__description--mono {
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
      .naif-list-item__trailing {
        grid-column: 4;
        justify-content: flex-end;
        gap: 8px;
        margin-block: calc(-1 * var(--nf-grid-cell-y));
        margin-inline-start: 12px;
      }

      /* wrap: the leading and the meta stand on the title's first line. */
      :is(.naif-list--wrap > .naif-list-item, .naif-list-item--wrap) {
        align-items: start;
      }
      :is(.naif-list--wrap > .naif-list-item, .naif-list-item--wrap)
        :is(.naif-list-item__leading, .naif-list-item__meta) {
        min-height: 1lh;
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
         focus turns the halo inward on the row (K-14). An interactive row
         is the target wherever it stands. */
      .naif-sheet > .naif-list .naif-list__link {
        font-weight: inherit;
        color: inherit;
      }
      .naif-sheet > .naif-list .naif-list__link:focus-visible {
        outline: none;
        box-shadow: none;
      }
      .naif-sheet > .naif-list > .naif-list-item--link,
      .naif-list-item--interactive {
        cursor: pointer;
      }
      .naif-sheet > .naif-list > .naif-list-item--link:is(:hover, [data-naif-state~='hover']),
      .naif-list-item--interactive:not(.naif-list-item--disabled):is(
          :hover,
          [data-naif-state~='hover']
        ) {
        background: var(--nf-surface-hover);
      }
      .naif-sheet > .naif-list > .naif-list-item--current,
      .naif-sheet > .naif-list > .naif-list-item--current:is(:hover, [data-naif-state~='hover']),
      .naif-list-item--selected,
      .naif-list-item--selected:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-selected);
      }
      .naif-sheet > .naif-list > .naif-list-item--current .naif-list-item__title,
      .naif-list-item--selected .naif-list-item__title {
        font-weight: 500;
      }
      .naif-sheet
        > .naif-list
        > .naif-list-item--link:is(
          :has(.naif-list__link:focus-visible),
          [data-naif-state~='focus']
        ),
      .naif-list-item--interactive:is(
        :has(> .naif-list-item__press:focus-visible),
        [data-naif-state~='focus']
      ) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* Not on offer: the disabled ink, saying why in the tooltip. */
      .naif-list-item--disabled,
      .naif-list-item--disabled .naif-list-item__press {
        cursor: default;
      }
      .naif-list-item--disabled :is(.naif-list-item__title, .naif-list-item__description) {
        color: var(--nf-text-disabled);
      }

      /* Narrow: the meta goes under the title, which takes its column; the
         trailing stays at the end of the title's line, as UIStruct's does
         (K-70). */
      @container naif-list (width < 400px) {
        .naif-list-item__press {
          grid-row: 1 / span 2;
          grid-template-rows: subgrid;
        }
        .naif-list-item__leading {
          grid-row: 1 / span 2;
        }
        .naif-list-item__main {
          grid-column: 2 / 4;
        }
        .naif-list-item__meta {
          grid-row: 2;
          grid-column: 2;
          justify-self: start;
          margin-inline-start: 0;
        }
      }

      @media (forced-colors: active) {
        .naif-sheet > .naif-list > .naif-list-item--link:is(:hover, [data-naif-state~='hover']),
        .naif-list-item--interactive:not(.naif-list-item--disabled):is(
            :hover,
            [data-naif-state~='hover']
          ) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-sheet > .naif-list > .naif-list-item--current,
        .naif-sheet > .naif-list > .naif-list-item--current:is(:hover, [data-naif-state~='hover']),
        .naif-list-item--selected,
        .naif-list-item--selected:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-sheet
          > .naif-list
          > .naif-list-item--link:is(
            :has(.naif-list__link:focus-visible),
            [data-naif-state~='focus']
          ),
        .naif-list-item--interactive:is(
          :has(> .naif-list-item__press:focus-visible),
          [data-naif-state~='focus']
        ) {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
        }
        .naif-list-item--disabled :is(.naif-list-item__title, .naif-list-item__description) {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifList {
  /** The compact rows: `data-naif-density="compact"` on the list. */
  readonly dense = input(false, { transform: booleanAttribute });
  /** Every row's leading and meta stand on its title's first line; see `naif-list-item [wrap]`. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /**
   * The list draws no lines of its own over and under, and its rows give up
   * their inline padding: a list of statements lines up with the text
   * around it.
   */
  readonly flush = input(false, { transform: booleanAttribute });
  /** A line between the rows. */
  readonly dividers = input(true, { transform: booleanAttribute });
  /** The sentence the empty state says when the list has no rows. */
  readonly emptyText = input('');
  /** The list's accessible name. */
  readonly ariaLabel = input('');
  /** UIStruct's name for {@link ariaLabel}. */
  readonly label = input('');

  protected readonly items = contentChildren(NaifListItem, { descendants: true });
  private readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  protected readonly name = computed(
    () => this.ariaLabel() || this.label() || this.ownLabel || null,
  );
}
