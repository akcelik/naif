import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  contentChild,
  inject,
  input,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifTree } from './tree';
import { NAIF_TREE_TEXT } from './tree-text';

/**
 * The tree panel (spec §14 "Panel"): a sheet lifted by its shadow round a tree (K-80),
 * for a tree outside the shell — the shell's navigator
 * (`nav[naif-shell-nav]`) is the same panel, beside the rail. A band head
 * — the view's name as a LABEL, then "reveal selected object" and
 * "collapse all" — a filter field (10 12 of margin), the tree's own scroll
 * area under a `line-row`, and a footer band with the summary:
 *
 *   <naif-tree-panel title="Hosts & clusters"
 *                    summary="6 clusters · 46 hosts" total="1,284 VMs">
 *     <naif-tree ariaLabel="Hosts and clusters" [nodes]="inventory"
 *                [(selectedId)]="selected" [(expandedIds)]="open" />
 *   </naif-tree-panel>
 *
 * The panel works its tree: the field writes the tree's `filter` (bind
 * `[(filter)]` on the tree to hold it too), ↓ in the field goes into the
 * tree, and the two tools call `reveal(selectedId, { focus: true })` and
 * `collapseAll()`. Give the panel a height (or a flex parent's rest): the
 * tree takes what the band, the field and the footer leave.
 */
@Component({
  selector: 'naif-tree-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifField, NaifInput, NaifTooltip],
  template: `<div class="naif-tree-panel__band">
      <span class="naif-tree-panel__heading">{{ title() }}</span>
      <span class="naif-tree-panel__tools" [attr.lang]="text.lang">
        <button
          naif-button
          variant="flat"
          size="sm"
          icon="target"
          iconOnly
          [attr.aria-label]="text.reveal"
          [naifTooltip]="text.reveal"
          (click)="revealSelected()"
        ></button>
        <button
          naif-button
          variant="flat"
          size="sm"
          icon="collapse"
          iconOnly
          [attr.aria-label]="text.collapseAll"
          [naifTooltip]="text.collapseAll"
          (click)="tree()?.collapseAll()"
        ></button>
      </span>
    </div>
    <naif-field class="naif-tree-panel__filter" [label]="text.filter" labelHidden>
      <input
        naif-input
        type="search"
        autocomplete="off"
        spellcheck="false"
        [placeholder]="text.filterPlaceholder"
        [value]="tree()?.filter() ?? ''"
        (input)="onFilter($event)"
        (keydown)="onFilterKey($event)"
      />
    </naif-field>
    <div class="naif-tree-panel__body"><ng-content /></div>
    @if (summary() || total()) {
      <div class="naif-tree-panel__foot">
        <span class="naif-tree-panel__summary">{{ summary() }}</span>
        <span class="naif-tree-panel__total">{{ total() }}</span>
      </div>
    }`,
  host: { class: 'naif-tree-panel', '[attr.title]': 'null' },
  styles: [
    `
      /* A sheet, lifted by its shadow; no line round it (K-80). */
      .naif-tree-panel {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      /* The band head: the view's name, the two flat tools. */
      .naif-tree-panel__band {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-height: 40px;
        padding-block: 0;
        padding-inline: 14px 6px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-tree-panel__heading {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--nf-text-primary);
      }
      .naif-tree-panel__tools {
        display: flex;
        flex: none;
        gap: 2px;
      }
      .naif-tree-panel__filter {
        flex: none;
        margin: 10px 12px;
      }
      /* The tree's place: it scrolls on its own, under the faintest line. */
      .naif-tree-panel__body {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-height: 0;
        border-top: 1px solid var(--nf-line-row);
      }
      .naif-tree-panel__foot {
        display: flex;
        flex: none;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 14px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-tree-panel__summary {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-tree-panel__total {
        font-family: var(--nf-font-mono);
      }
      @media (forced-colors: active) {
        .naif-tree-panel,
        .naif-tree-panel__band,
        .naif-tree-panel__body,
        .naif-tree-panel__foot {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifTreePanel {
  protected readonly text = inject(NAIF_TREE_TEXT);
  /** The tree the panel holds. */
  protected readonly tree = contentChild(NaifTree);

  /** The view's name, as the band's LABEL: "Hosts & clusters". */
  readonly title = input('');
  /** The footer's words on the left: "6 clusters · 46 hosts". */
  readonly summary = input('');
  /** The footer's count on the right, in mono: "1,284 VMs". */
  readonly total = input('');

  protected revealSelected(): void {
    const tree = this.tree();
    const id = tree?.selectedId();
    if (tree && id !== null && id !== undefined) tree.reveal(id, { focus: true });
  }

  protected onFilter(event: Event): void {
    this.tree()?.filter.set((event.target as HTMLInputElement).value);
  }

  /** ↓ goes from the filter into the tree. */
  protected onFilterKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' || event.altKey || event.ctrlKey || event.metaKey) return;
    const tree = this.tree();
    if (!tree) return;
    event.preventDefault();
    tree.focus();
  }
}
