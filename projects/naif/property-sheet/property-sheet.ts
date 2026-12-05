import {
  ChangeDetectionStrategy,
  Component,
  Signal,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { ɵNaifEditGroup as NaifEditGroup } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifDesc } from '@akcelik/naif/description-list';
import { NaifHeadingLevel, NaifSheet, NaifSheetActions } from '@akcelik/naif/sheet';

/**
 * A property sheet (spec §13): an object's configuration, one sheet per
 * group. A band head names the group — LABEL in `text-primary`, an `<h3>`
 * by default — with a quiet 28px "Edit" on the right; the rows are the
 * description list's (`naifDesc`) in a `<dl>`, edge to edge on `line-row`.
 *
 *   <naif-property-sheet title="General" editable (editRequested)="openGeneral()">
 *     <div naifDesc label="Name">DC2.TnD.VG.01</div>
 *     <div naifDesc label="Object ID" mono copyable>01JDZ8K4T6R2M9V3QX5HB7C1NE</div>
 *   </naif-property-sheet>
 *
 * A row here is a property: its label in a 190px column, its value after
 * it, 44px at least, 16px in from the sides.
 *
 * `editable` shows the band's Edit, which asks the page (`editRequested`)
 * to edit the group as a whole. While a row edits in place the band says
 * "1 field editing" instead, and the other rows wait.
 */
@Component({
  selector: 'naif-property-sheet',
  providers: [{ provide: NaifEditGroup, useExisting: NaifPropertySheet }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifSheet, NaifSheetActions, NaifButton],
  template: `<naif-sheet
    [title]="title()"
    [level]="level()"
    [description]="editingRow() ? editingNote() || wording.editingNote : ''"
  >
    @if (editable() && !editingRow()) {
      <button
        naif-button
        naifSheetActions
        variant="flat"
        size="sm"
        [attr.aria-label]="(editLabel() || wording.edit) + ' ' + title()"
        (click)="editRequested.emit()"
      >
        {{ editLabel() || wording.edit }}
      </button>
    }
    <dl class="naif-property-sheet__list"><ng-content /></dl>
  </naif-sheet>`,
  // `title` is the band's heading, not the browser's tooltip (K-13).
  host: { class: 'naif-property-sheet', '[attr.title]': 'null' },
  styles: [
    `
      .naif-property-sheet {
        display: block;
        min-width: 0;
      }
      .naif-property-sheet__list {
        margin: 0;
      }
      /* A property: the label's column, then the value's; 44px at least,
         edge to edge on the faintest line, none under the last. */
      .naif-property-sheet__list > .naif-desc {
        display: grid;
        grid-template-columns: 190px minmax(0, 1fr);
        gap: 16px;
        align-items: center;
        min-height: 44px;
        padding: 6px 16px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-property-sheet__list > .naif-desc:last-child {
        border-bottom: 0;
      }
      .naif-property-sheet__list > .naif-desc > .naif-desc__label {
        max-width: none;
      }
      .naif-property-sheet__list > .naif-desc > .naif-desc__value {
        justify-content: flex-start;
        text-align: start;
      }
      .naif-property-sheet__list .naif-desc__shown {
        flex: 1 1 auto;
      }
      .naif-property-sheet__list .naif-desc__aside {
        margin-inline-start: auto;
      }
      /* Editing: the line under the row turns to the selection's. */
      .naif-property-sheet__list > .naif-desc--editing {
        box-shadow: none;
        border-bottom-color: var(--nf-line-selected);
      }
      .naif-property-sheet__list > .naif-desc--editing:last-child {
        border-bottom-color: transparent;
      }

      /* Under 900px the label's column narrows to 130px: the sheets' grid
         (naif-property-grid) or, without one, the window. */
      @container naif-properties (max-width: 900px) {
        .naif-property-sheet__list > .naif-desc {
          grid-template-columns: 130px minmax(0, 1fr);
        }
      }
      @media (max-width: 900px) {
        .naif-property-sheet__list > .naif-desc {
          grid-template-columns: 130px minmax(0, 1fr);
        }
      }
      @media (forced-colors: active) {
        .naif-property-sheet__list > .naif-desc {
          border-bottom-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifPropertySheet implements NaifEditGroup {
  /** The group's name: "General", "Capacity policy". */
  readonly title = input.required<string>();
  /** The heading's level; `h3` by default. */
  readonly level = input<NaifHeadingLevel>(3);
  /** Show the band's quiet Edit. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** The band Edit's word; it is named "Edit General" for a screen reader. Empty: the words'. */
  readonly editLabel = input('');
  /** What the band says while a row edits. Empty: the words'. */
  readonly editingNote = input('');
  protected readonly wording = inject(NAIF_TEXT);

  /** The band's Edit was pressed: the page edits the group. */
  readonly editRequested = output<void>();

  private readonly rows = contentChildren(NaifDesc, { descendants: true });
  /** The row being edited, if one is. */
  readonly editingRow: Signal<NaifDesc | null> = computed(
    (): NaifDesc | null => this.rows().find((row) => row.editing()) ?? null,
  );
}

/**
 * Property sheets side by side (spec §13): two columns, 24px apart, top
 * aligned; one column once the grid is 900px or narrower — and there the
 * rows' name column narrows to 130px.
 *
 *   <naif-property-grid>
 *     <naif-property-sheet heading="General">…</naif-property-sheet>
 *     <div class="stack"> two more sheets, 24px apart </div>
 *   </naif-property-grid>
 */
@Component({
  selector: 'naif-property-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div class="naif-property-grid__cells"><ng-content /></div>`,
  host: { class: 'naif-property-grid' },
  styles: [
    `
      .naif-property-grid {
        display: block;
        container: naif-properties / inline-size;
      }
      .naif-property-grid__cells {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      @container naif-properties (max-width: 900px) {
        .naif-property-grid__cells {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class NaifPropertyGrid {}
