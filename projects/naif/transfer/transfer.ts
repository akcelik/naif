import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  WritableSignal,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCheckbox } from '@akcelik/naif/checkbox';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** One item that can move between the two lists. */
export interface NaifTransferItem {
  id: string;
  label: string;
  /** A Naif icon before the words. */
  icon?: NaifIconKey;
  /** Shown, never moved. */
  disabled?: boolean;
  /**
   * Why it is never moved ("In use by 3 VMs"), said while it is `disabled`:
   * its checkbox stays focusable and `aria-disabled`, the Naif tooltip says
   * why. A reason alone never disables (K-64).
   */
  disabledReason?: string;
  data?: unknown;
}

/** A move between the lists, with the ids that moved. */
export interface NaifTransferMove {
  direction: 'assign' | 'unassign';
  ids: string[];
}

let nextTransfer = 0;

/**
 * Two lists and a move between them (UIStruct `strct-transfer`, decision
 * K-53): "assign hosts to the cluster" — every item on one side, the chosen
 * on the other, checkboxes to pick, two buttons to move, a search over each.
 *
 *   <naif-transfer [items]="hosts" [(assigned)]="clusterHosts" />
 *
 * `assigned` is the two-way list of ids; `items` stays the one list of
 * everything. An id in `assigned` that `items` does not know stays in the
 * assigned list under its id: data never disappears silently.
 *
 * Each side is a sheet lifted by its shadow (spec §6, K-80): its name and count on the
 * band, the search under it, the items on `line-row`; a picked item takes the
 * selected tone, as a datagrid row does. The moves are neutral buttons;
 * with nothing picked they stay and say why (`disabledReason`), so the focus
 * is never lost. Nothing on a side, or nothing matching its search, is said
 * in the list's place by `naif-empty-state`. Narrower than 480 px the sides stand
 * one above the other and the moves point down and up.
 */
@Component({
  selector: 'naif-transfer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    NaifButton,
    NaifCheckbox,
    NaifField,
    NaifIcon,
    NaifInput,
    NaifEmptyState,
    NaifTooltip,
  ],
  template: `<div class="naif-transfer__body">
      <ng-container
        [ngTemplateOutlet]="side"
        [ngTemplateOutletContext]="{
          name: sourceName(),
          id: id + '-source',
          shown: sourceItems(),
          query: sourceQuery,
          picked: sourceChecked,
          total: sourceTotal(),
        }"
      />
      <div class="naif-transfer__moves">
        <button
          naif-button
          icon="chev-r"
          iconOnly
          [attr.aria-label]="assignName()"
          [naifTooltip]="assignName()"
          [disabled]="!sourceChecked().size"
          [disabledReason]="sourceChecked().size ? '' : words.selectFirst"
          (click)="assign()"
        ></button>
        <button
          naif-button
          icon="chev-l"
          iconOnly
          [attr.aria-label]="unassignName()"
          [naifTooltip]="unassignName()"
          [disabled]="!targetChecked().size"
          [disabledReason]="targetChecked().size ? '' : words.selectFirst"
          (click)="unassign()"
        ></button>
      </div>
      <ng-container
        [ngTemplateOutlet]="side"
        [ngTemplateOutletContext]="{
          name: targetName(),
          id: id + '-target',
          shown: targetItems(),
          query: targetQuery,
          picked: targetChecked,
          total: assigned().length,
        }"
      />
    </div>
    <ng-template
      #side
      let-name="name"
      let-id="id"
      let-shown="shown"
      let-query="query"
      let-picked="picked"
      let-total="total"
    >
      <div class="naif-transfer__side" role="group" [attr.aria-labelledby]="id">
        <div class="naif-transfer__head">
          <span class="naif-transfer__title" [id]="id">{{ name }}</span>
          <span class="naif-transfer__count" aria-hidden="true">{{ number(shown.length) }}</span>
        </div>
        <div class="naif-transfer__search">
          <naif-field [label]="searchName()" labelHidden>
            <input
              naif-input
              type="search"
              autocomplete="off"
              spellcheck="false"
              [placeholder]="searchName()"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            />
          </naif-field>
        </div>
        @if (shown.length) {
          <ul class="naif-transfer__list" role="list" [attr.aria-label]="name">
            @for (item of shown; track item.id) {
              <li
                class="naif-transfer__item"
                [class.naif-transfer__item--picked]="picked().has(item.id)"
              >
                <naif-checkbox
                  [checked]="picked().has(item.id)"
                  [disabled]="item.disabled ?? false"
                  [disabledReason]="item.disabledReason ?? ''"
                  [aria-label]="item.label + ', ' + name"
                  (checkedChange)="toggle(picked, item.id)"
                >
                  @if (item.icon) {
                    <naif-icon [name]="item.icon" [size]="14" />
                  }
                  <span class="naif-transfer__label">{{ item.label }}</span>
                </naif-checkbox>
              </li>
            }
          </ul>
        } @else if (query().trim() && total) {
          <naif-empty-state
            [level]="null"
            class="naif-transfer__state"
            variant="no-match"
            [noun]="noun()"
            [query]="query().trim()"
            (clear)="query.set('')"
          />
        } @else if (emptyWords() !== '') {
          <naif-empty-state
            [level]="null"
            class="naif-transfer__state"
            variant="empty"
            [title]="emptyWords()"
          />
        }
      </div>
    </ng-template>`,
  host: { class: 'naif-transfer' },
  styles: [
    `
      .naif-transfer {
        display: block;
        container-type: inline-size;
      }
      .naif-transfer__body {
        display: flex;
        align-items: stretch;
        gap: 12px;
      }
      /* A side: a list of data on a sheet, lifted by its shadow (spec §6, K-80). */
      .naif-transfer__side {
        display: flex;
        flex: 1 1 0;
        flex-direction: column;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-transfer__head {
        display: flex;
        align-items: baseline;
        gap: 8px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-transfer__title {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .naif-transfer__count {
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
      .naif-transfer__search {
        padding: 12px 16px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-transfer__list {
        min-height: 120px;
        max-height: 240px;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
      }
      .naif-transfer__item {
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-transfer__item:last-child {
        border-bottom: 0;
      }
      /* A picked item takes the selected tone, as a datagrid row does. */
      .naif-transfer__item--picked {
        background: var(--nf-surface-selected);
      }
      .naif-transfer__item > .naif-checkbox {
        display: flex;
      }
      .naif-transfer__item .naif-checkbox__row {
        padding: 6px 16px;
      }
      .naif-transfer__item .naif-icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-transfer__label {
        overflow-wrap: anywhere;
      }
      .naif-transfer__state {
        min-height: 120px;
      }
      .naif-transfer__moves {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 8px;
      }
      /* Right to left the moves point the other way, at the list they fill. */
      .naif-transfer__moves .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      /* Narrow: one side above the other, the moves down and up. */
      @container (max-width: 480px) {
        .naif-transfer__body {
          flex-direction: column;
        }
        .naif-transfer__moves {
          flex-direction: row;
          justify-content: center;
        }
        .naif-transfer__moves .naif-icon,
        .naif-transfer__moves .naif-icon:dir(rtl) {
          transform: rotate(90deg);
        }
      }

      @media (forced-colors: active) {
        .naif-transfer__side,
        .naif-transfer__head {
          border-color: CanvasText;
        }
        .naif-transfer__item--picked {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifTransfer {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);
  protected readonly id = `naif-transfer-${nextTransfer++}`;

  /** Every item, once. */
  readonly items = input.required<NaifTransferItem[]>();
  /** The ids on the assigned side. */
  readonly assigned = model<string[]>([]);
  /** The first side's name. Empty: the words' "Available". */
  readonly sourceLabel = input('');
  /** The second side's name. Empty: the words' "Assigned". */
  readonly targetLabel = input('');
  /** The searches' placeholder and name. Empty: the words' "Search". */
  readonly searchPlaceholder = input('');
  /**
   * Said on a side with nothing on it. Unset: the words' "No items"; `''`:
   * nothing, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** UIStruct's name for {@link emptyText}. */
  readonly emptyLabel = input<string>();
  /** The move to the assigned side. Empty: the words' "Assign selected". */
  readonly assignLabel = input('');
  /** The move back. Empty: the words' "Unassign selected". */
  readonly unassignLabel = input('');
  /** What the items are, in the plural, for a search that finds nothing: "No hosts match …". */
  readonly noun = input('items');
  /** Items moved, either way, with their ids. */
  readonly moved = output<NaifTransferMove>();

  protected readonly sourceQuery = signal('');
  protected readonly targetQuery = signal('');
  protected readonly sourceChecked = signal<ReadonlySet<string>>(new Set());
  protected readonly targetChecked = signal<ReadonlySet<string>>(new Set());

  protected readonly sourceName = computed(() => this.sourceLabel() || this.words.available);
  protected readonly targetName = computed(() => this.targetLabel() || this.words.assigned);
  protected readonly searchName = computed(() => this.searchPlaceholder() || this.words.search);
  protected readonly emptyWords = computed(
    () => this.emptyText() ?? this.emptyLabel() ?? this.words.noItems,
  );
  protected readonly assignName = computed(() => this.assignLabel() || this.words.assignSelected);
  protected readonly unassignName = computed(
    () => this.unassignLabel() || this.words.unassignSelected,
  );

  private readonly format = computed(() => new Intl.NumberFormat(this.locale));
  private readonly assignedSet = computed(() => new Set(this.assigned()));

  /** Everything not assigned, before the search. */
  protected readonly sourceTotal = computed(
    () => this.items().filter((i) => !this.assignedSet().has(i.id)).length,
  );
  protected readonly sourceItems = computed(() =>
    this.items().filter(
      (i) => !this.assignedSet().has(i.id) && this.matches(i, this.sourceQuery()),
    ),
  );
  protected readonly targetItems = computed(() => {
    const known = new Set(this.items().map((i) => i.id));
    const shown = this.items().filter(
      (i) => this.assignedSet().has(i.id) && this.matches(i, this.targetQuery()),
    );
    // Ids `items` does not know stay, under their id: nothing vanishes silently.
    const orphans = this.assigned()
      .filter((id) => !known.has(id))
      .map((id): NaifTransferItem => ({ id, label: id }))
      .filter((i) => this.matches(i, this.targetQuery()));
    return [...shown, ...orphans];
  });

  protected number(n: number): string {
    return this.format().format(n);
  }

  private matches(item: NaifTransferItem, query: string): boolean {
    const q = query.trim().toLowerCase();
    return !q || item.label.toLowerCase().includes(q);
  }

  protected toggle(which: WritableSignal<ReadonlySet<string>>, id: string): void {
    const next = new Set(which());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    which.set(next);
  }

  /** Move the picked items to the assigned side. */
  assign(): void {
    const ids = [...this.sourceChecked()];
    if (!ids.length) return;
    this.assigned.set([...this.assigned(), ...ids]);
    this.sourceChecked.set(new Set());
    this.moved.emit({ direction: 'assign', ids });
  }

  /** Move the picked items back. */
  unassign(): void {
    const ids = new Set(this.targetChecked());
    if (!ids.size) return;
    this.assigned.set(this.assigned().filter((id) => !ids.has(id)));
    this.targetChecked.set(new Set());
    this.moved.emit({ direction: 'unassign', ids: [...ids] });
  }
}
