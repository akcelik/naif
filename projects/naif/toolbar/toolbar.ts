import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** What the arrows go round: what the Tab key would reach, in document order. */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** A control whose own keys are the caret's. */
function isTextEntry(el: HTMLElement | null): boolean {
  if (!el) return false;
  // `isContentEditable` is a rendering property: a test DOM does not have
  // it, so the attribute is read too.
  if (el.isContentEditable) return true;
  const editable = el.closest('[contenteditable]')?.getAttribute('contenteditable');
  if (editable !== null && editable !== undefined && editable !== 'false') return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  const type = (el as HTMLInputElement).type;
  return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file'].includes(
    type,
  );
}

/**
 * A quiet note on the toolbar's row, before its actions:
 *
 *   <span naifToolbarCaption>Updated 11:46</span>
 */
@Directive({ selector: '[naifToolbarCaption]' })
export class NaifToolbarCaption {}

/**
 * A row of actions over a table, a list or a card (UIStruct `strct-toolbar`,
 * decision K-55): the page's own buttons, side by side, with an optional
 * selection count and the × that clears it.
 *
 *   <naif-toolbar ariaLabel="Virtual machine actions" [selectionCount]="sel.size" (cleared)="sel.clear()">
 *     <button naif-button icon="power">Start</button>
 *     <button naif-button icon="stop">Shut down</button>
 *     <naif-toolbar-spacer />
 *     <button naif-button variant="primary" icon="plus">New VM</button>
 *   </naif-toolbar>
 *
 * - `role="toolbar"`: ← → (↑ ↓ when `orientation` is vertical) go round the
 *   controls inside it, Home and End to the ends; right to left the arrows
 *   turn. A field keeps its arrows for its caret, and a control that has
 *   opened something (a menu, a list) keeps them for what it opened.
 * - `selectionCount` above 0 puts "3 selected" first, on the selected tone,
 *   with a × that emits `cleared`; a line parts it from the actions.
 * - `naif-toolbar-spacer` sends what follows it to the end of the row.
 * - `divided` draws the page's rule under the row (beside it, vertical).
 */
@Component({
  selector: 'naif-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifTooltip],
  template: `@if (selectionCount() > 0) {
      <span class="naif-toolbar__selection">
        <span class="naif-toolbar__count" aria-live="polite">{{ selectionText() }}</span>
        <button
          naif-button
          class="naif-toolbar__clear"
          variant="flat"
          size="sm"
          icon="close"
          iconOnly
          [attr.aria-label]="clearText()"
          [naifTooltip]="clearText()"
          (click)="cleared.emit()"
        ></button>
      </span>
      <span
        class="naif-toolbar__sep"
        role="separator"
        [attr.aria-orientation]="sepOrientation()"
      ></span>
    }
    <span class="naif-toolbar__caption"><ng-content select="[naifToolbarCaption]" /></span>
    <ng-content />`,
  host: {
    class: 'naif-toolbar',
    role: 'toolbar',
    '[class.naif-toolbar--divided]': 'divided()',
    '[class.naif-toolbar--vertical]': "orientation() === 'vertical'",
    '[attr.aria-label]': 'ariaLabel() || ariaLabelAttribute() || text.toolbarLabel',
    '[attr.aria-orientation]': 'orientation()',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [
    `
      .naif-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        min-width: 0;
        padding-block: 4px;
      }
      .naif-toolbar--divided {
        border-bottom: 1px solid var(--nf-line-rule);
      }
      .naif-toolbar--vertical {
        flex-direction: column;
        flex-wrap: nowrap;
        align-items: stretch;
        padding-block: 0;
        padding-inline: 4px;
      }
      .naif-toolbar--divided.naif-toolbar--vertical {
        border-bottom: 0;
        border-inline-end: 1px solid var(--nf-line-rule);
      }
      /* The selection: the selected tone, the count in mono, its ×. */
      .naif-toolbar__selection {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 2px;
        height: var(--nf-control-m);
        padding-inline: 10px 2px;
        background: var(--nf-surface-selected);
        color: var(--nf-text-primary);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        white-space: nowrap;
      }
      .naif-toolbar__count {
        font-variant-numeric: tabular-nums;
      }
      .naif-toolbar__sep {
        align-self: stretch;
        flex: none;
        width: 0;
        margin: 4px 6px;
        border-inline-start: 1px solid var(--nf-line-divider);
      }
      .naif-toolbar--vertical > .naif-toolbar__sep {
        height: 0;
        width: auto;
        margin: 6px 4px;
        border-inline-start: 0;
        border-top: 1px solid var(--nf-line-divider);
      }
      /* A quiet note before the actions; it gives way before they wrap. */
      .naif-toolbar__caption {
        display: inline-flex;
        align-items: center;
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--nf-text-tertiary);
      }
      .naif-toolbar__caption:empty {
        display: none;
      }
      .naif-toolbar-spacer {
        display: block;
        flex: 1 1 auto;
      }
      @media (forced-colors: active) {
        .naif-toolbar__selection {
          border: 1px solid CanvasText;
        }
        .naif-toolbar__sep {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifToolbar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  protected readonly text = inject(NAIF_TEXT);

  /** The toolbar's name: "Virtual machine actions". Empty: the words' "Toolbar". */
  readonly ariaLabel = input<string | null>(null);
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input<string | null>(null, {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /** The axis the arrows go along: ← → for a row, ↑ ↓ for a column. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** How many rows or items are selected; above 0 the count and its × come first. */
  readonly selectionCount = input(0);
  /** The page's rule under the row (beside a vertical one). */
  readonly divided = input(false, { transform: booleanAttribute });
  /** The count's words from the number: "3 selected". Empty: the words'. */
  readonly selectionLabel = input<((count: number) => string) | null>(null);
  /** The ×'s name. Empty: the words' "Clear selection". */
  readonly clearLabel = input('');
  /** The × was pressed: clear the selection. */
  readonly cleared = output<void>();

  protected readonly selectionText = computed(() => {
    const count = this.selectionCount();
    const own = this.selectionLabel();
    return own ? own(count) : this.text.toolbarSelected(String(count));
  });
  protected readonly clearText = computed(() => this.clearLabel() || this.text.toolbarClear);
  protected readonly sepOrientation = computed(() =>
    this.orientation() === 'vertical' ? 'horizontal' : 'vertical',
  );

  /** The toolbar pattern's arrows, round the controls inside it. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const items = this.items();
    const active = this.doc.activeElement as HTMLElement | null;
    const at = items.indexOf(active as HTMLElement);
    if (at < 0) return;
    // A control that opened something keeps the arrows for it: a select's
    // list, a menu, a tree in a popover.
    if (active?.getAttribute('aria-expanded') === 'true') return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('[role=listbox], [role=menu], [role=dialog], [role=tree], [role=grid]'))
      return;
    // A field keeps its arrows for the caret.
    if (isTextEntry(target)) return;
    const vertical = this.orientation() === 'vertical';
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const on = vertical ? 'ArrowDown' : 'ArrowRight';
    if (event.key === back || event.key === on) {
      event.preventDefault();
      let step = event.key === on ? 1 : -1;
      // Right to left the row turns; a column does not.
      if (!vertical && this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl')
        step = -step;
      items[(at + step + items.length) % items.length].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      (event.key === 'Home' ? items[0] : items[items.length - 1]).focus();
    }
  }

  /** The controls the Tab key would reach inside the bar, in order. */
  private items(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>(FOCUSABLE));
  }
}

/** Sends what follows it to the far end of a `naif-toolbar`. */
@Component({
  selector: 'naif-toolbar-spacer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { class: 'naif-toolbar-spacer', 'aria-hidden': 'true' },
})
export class NaifToolbarSpacer {}
