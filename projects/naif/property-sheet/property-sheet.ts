import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  HostAttributeToken,
  Injector,
  Signal,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  linkedSignal,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCopy, NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifHeadingLevel, NaifSheet, NaifSheetActions } from '@akcelik/naif/sheet';

/** `null` and `undefined` open the field empty. */
const text = (value: string | number | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

/** A property value's tone: neutral, or the state it is in. */
export type NaifPropertyTone = 'neutral' | 'warning' | 'critical';

/**
 * An action at the right end of a property's row — the 28px secondary that
 * mends a troubled value:
 *
 *   <button naif-button size="sm" naifPropertyAction>Assign</button>
 */
@Directive({
  selector: '[naifPropertyAction]',
  host: { class: 'naif-property__action' },
})
export class NaifPropertyAction {}

/**
 * One property of a property sheet (spec §13): its name and its value, a
 * `dt` / `dd` pair in the sheet's `<dl>` — so it sits on a `div`:
 *
 *   <div naif-property label="Datacenter">DC2</div>
 *   <div naif-property label="Object ID" mono copy>01JDZ8K4T6R2M9V3QX5HB7C1NE</div>
 *   <div naif-property label="Cluster"><a href="/clusters/dc2-tnd-cl-01">DC2.TnD.CL.01</a></div>
 *   <div naif-property label="Storage QoS" tone="warning">
 *     None <button naif-button size="sm" naifPropertyAction>Assign</button>
 *   </div>
 *   <div naif-property label="Rebalance above" editable [value]="15" unit="pts"
 *        helper="spread now 2.0" (saved)="setSpread($event)">15 pts</div>
 *
 * The name is `text-tertiary`, the value `text-primary`. `mono` sets an
 * identifier in mono 13; `copy` adds a 28px flat button that copies the
 * value's text. A linked object's name is a link: 500, no underline. A
 * troubled value (`tone`) is `status-watch` 600, with a word for the screen
 * reader, and its mending action on the right.
 *
 * `editable` edits in place: a 28px flat pencil on the right opens the row
 * — `surface-selected`, a `line-selected` line under it — with a field in
 * focus (96px for a number, the unit after it; words take the row's room),
 * a primary Save, a quiet Cancel and a quiet helper. Outside a property
 * sheet, put the rows in a `<dl>` yourself. Enter saves, Esc cancels;
 * either way the focus comes back to the pencil. `(saved)` gives the new
 * text; the page writes it and the row shows what it is given. One row of a
 * sheet edits at a time: the other pencils say why they wait.
 */
@Component({
  selector: 'div[naif-property]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifCopy, NaifField, NaifInput],
  template: `<dt class="naif-property__label">{{ label() }}</dt>
    <dd class="naif-property__value">
      <span #shown class="naif-property__shown" [hidden]="editing()"><ng-content /></span>
      @if (toneWord() && !editing()) {
        <span class="naif-property__sr">, {{ toneWord() }}</span>
      }
      <span class="naif-property__aside" [hidden]="editing()">
        <ng-content select="[naifPropertyAction]" />
        @if (copy()) {
          <naif-copy [text]="copyText" [label]="copyLabel() || wording.copy(label())" />
        }
        @if (editable()) {
          <button
            #trigger
            naif-button
            variant="flat"
            size="sm"
            iconOnly
            icon="pencil"
            [attr.aria-label]="(editLabel() || wording.edit) + ' ' + label()"
            [disabled]="!!waitReason()"
            [disabledReason]="waitReason()"
            (click)="edit()"
          ></button>
        }
      </span>
      @if (editing()) {
        <span class="naif-property__edit">
          <naif-field
            class="naif-property__field"
            [label]="inputLabel() || label()"
            labelHidden
            [unit]="unit()"
            [hint]="helper()"
            [attr.data-naif-state]="shownState"
          >
            <input
              #input
              naif-input
              [value]="draft()"
              [attr.inputmode]="inputmode()"
              (keydown.enter)="commit($event)"
            />
          </naif-field>
          <button naif-button variant="primary" (click)="commit()">
            {{ saveLabel() || wording.save }}
          </button>
          <button naif-button variant="flat" (click)="dismiss()">
            {{ cancelLabel() || wording.cancel }}
          </button>
          @if (helper()) {
            <span class="naif-property__helper" aria-hidden="true">{{ helper() }}</span>
          }
        </span>
      }
    </dd>`,
  host: {
    class: 'naif-property',
    '[class.naif-property--mono]': 'mono()',
    '[class.naif-property--warning]': "tone() === 'warning'",
    '[class.naif-property--critical]': "tone() === 'critical'",
    '[class.naif-property--editing]': 'editing()',
    '[class.naif-property--words]': 'words()',
    '(keydown.escape)': 'onEscape($event)',
  },
  styles: [
    `
      /* A row of the sheet: the name's column, then the value's; 44px at
         least, edge to edge on the faintest line, none under the last. */
      .naif-property {
        display: grid;
        grid-template-columns: 190px minmax(0, 1fr);
        gap: 16px;
        align-items: center;
        min-height: 44px;
        padding: 6px 16px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-property:last-child {
        border-bottom: 0;
      }
      .naif-property__label {
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
      }
      .naif-property__value {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-primary);
      }
      .naif-property__shown {
        flex: 1 1 auto;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-property__shown[hidden],
      .naif-property__aside[hidden] {
        display: none;
      }
      /* An identifier: mono 13, whole and selectable. */
      .naif-property--mono .naif-property__shown {
        font: var(--nf-type-mono-m);
        letter-spacing: var(--nf-type-mono-m-tracking);
      }
      /* A linked object: its name, in the accent, 500, no underline. */
      .naif-property__shown a:not(.naif-button) {
        color: var(--nf-accent);
        font-weight: 500;
        text-decoration: none;
      }
      .naif-property__shown a:not(.naif-button):hover {
        color: var(--nf-accent-hover);
      }
      /* A troubled value: the state's colour, 600. */
      .naif-property--warning .naif-property__shown {
        color: var(--nf-status-watch);
        font-weight: 600;
      }
      .naif-property--critical .naif-property__shown {
        color: var(--nf-status-critical);
        font-weight: 600;
      }
      .naif-property__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* The right end: the mending action, the copy, the pencil. */
      .naif-property__aside {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
      }
      .naif-property__aside:empty {
        display: none;
      }

      /* Editing in place: the row takes the selection's tone and line; the
         name steps into the ink; a field in focus, Save, Cancel, a helper. */
      .naif-property--editing {
        background: var(--nf-surface-selected);
        border-bottom-color: var(--nf-line-selected);
      }
      .naif-property--editing:last-child {
        border-bottom-color: transparent;
      }
      .naif-property--editing > .naif-property__label {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      .naif-property__edit {
        display: flex;
        flex: 1 1 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 10px;
        min-width: 0;
      }
      /* A number's field is 96px; words take the room the row has. */
      .naif-property__field {
        flex: none;
        width: 96px;
      }
      .naif-property--words .naif-property__field {
        flex: 1 1 160px;
        width: auto;
        min-width: 96px;
      }
      /* The helper is said beside the field; the field's own hint carries
         it to the screen reader. */
      .naif-property__field .naif-field__hint {
        display: none;
      }
      .naif-property__helper {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      /* On the selection's tone the primary's own tint would vanish (both
         are the accent's palest step): there it stands one step deeper. */
      .naif-property--editing .naif-button--primary {
        background: var(--nf-fill-accent-plate-hover);
        --naif-button-wash: var(--nf-fill-accent-plate-pressed);
      }

      /* Under 900px the name's column narrows to 130px: the sheets' grid
         (naif-property-grid) or, without one, the window. */
      @container naif-properties (max-width: 900px) {
        .naif-property {
          grid-template-columns: 130px minmax(0, 1fr);
        }
      }
      @media (max-width: 900px) {
        .naif-property {
          grid-template-columns: 130px minmax(0, 1fr);
        }
      }

      /* Forced colours: the selection's tone is gone; the editing row says
         itself with an outline. */
      @media (forced-colors: active) {
        .naif-property {
          border-bottom-color: CanvasText;
        }
        .naif-property--editing {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifProperty {
  private readonly sheet = inject(NaifPropertySheet, { optional: true });
  private readonly injector = inject(Injector);
  /** `data-naif-state="focus"` on the row draws its field in focus — for documentation. */
  protected readonly shownState = inject(new HostAttributeToken('data-naif-state'), {
    optional: true,
  });

  /** The property's name. */
  readonly label = input.required<string>();
  /** Set the value in mono 13 — identifiers, hosts, paths. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** Add a 28px flat button that copies the value's text. */
  readonly copy = input(false, { transform: booleanAttribute });
  /** The copy button's name; unset, "Copy" and the label. */
  readonly copyLabel = input('');
  /** `warning` or `critical`: the value is troubled. */
  readonly tone = input<NaifPropertyTone>('neutral');
  /** The state's word for a screen reader; unset, the tone's own. */
  readonly toneLabel = input('');

  /** The value can be edited in place. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** The value the field opens with. */
  readonly value = input<string | number | null | undefined>(undefined);
  /** The unit after the value in the field: "pts", "GB", "%". */
  readonly unit = input('');
  /** A quiet word beside the field: "spread now 2.0". */
  readonly helper = input('');
  /** The field's accessible name; unset, the property's name. */
  readonly inputLabel = input('');
  /** The field's `inputmode`: `decimal` for a number. */
  readonly inputmode = input<string | null>(null);
  /** The pencil's word, before the property's name: "Edit Rebalance above". Empty: the words'. */
  readonly editLabel = input('');
  readonly saveLabel = input('');
  readonly cancelLabel = input('');
  protected readonly wording = inject(NAIF_TEXT);
  /** The row is being edited. Two-way: the page may open it. */
  readonly editing = model(false);

  /** The new value, as typed, when Save or Enter. */
  readonly saved = output<string>();
  /** The edit was put away, Esc or Cancel. */
  readonly canceled = output<void>();

  /** What the field opens with: the value at the moment the row opened — a live update
      does not overwrite what is being typed. */
  protected readonly draft = linkedSignal({
    source: this.editing,
    computation: (open) => (open ? untracked(() => text(this.value())) : ''),
  });
  private readonly shown = viewChild.required<ElementRef<HTMLElement>>('shown');
  private readonly trigger = viewChild<string, ElementRef<HTMLButtonElement>>('trigger', {
    read: ElementRef,
  });
  private readonly input = viewChild<string, ElementRef<HTMLInputElement>>('input', {
    read: ElementRef,
  });

  /** The value is words, not a number: the field takes the row's room. */
  protected readonly words = computed(() => {
    const mode = this.inputmode();
    return typeof this.value() === 'string' && mode !== 'decimal' && mode !== 'numeric';
  });
  protected readonly toneWord = computed(() =>
    this.tone() === 'neutral' ? '' : this.toneLabel() || this.tone(),
  );
  /** Another row of the sheet is open: this one waits, and says why. */
  protected readonly waitReason: Signal<string> = computed((): string => {
    const open: NaifProperty | null = this.sheet?.editingRow() ?? null;
    return open && open !== this ? this.wording.finishEditing(open.label()) : '';
  });

  protected readonly copyText = (): string => this.shown().nativeElement.textContent?.trim() ?? '';

  /** Open the row for editing, the field in focus with its text chosen. */
  edit(): void {
    if (this.waitReason()) return;
    this.editing.set(true);
    afterNextRender(
      () => {
        const input = this.input()?.nativeElement;
        input?.focus();
        input?.select();
      },
      { injector: this.injector },
    );
  }

  protected commit(event?: Event): void {
    event?.preventDefault();
    const text = this.input()?.nativeElement.value ?? this.draft();
    this.saved.emit(text);
    this.close();
  }

  protected dismiss(): void {
    this.canceled.emit();
    this.close();
  }

  protected onEscape(event: Event): void {
    if (!this.editing()) return;
    event.preventDefault();
    event.stopPropagation();
    this.dismiss();
  }

  /** Back to reading; the focus to the pencil, where the edit began. */
  private close(): void {
    this.editing.set(false);
    afterNextRender(() => this.trigger()?.nativeElement.focus(), { injector: this.injector });
  }
}

/**
 * A property sheet (spec §13): an object's configuration, one sheet per
 * group. A band head names the group — LABEL in `text-primary`, an `<h3>`
 * by default — with a quiet 28px "Edit" on the right; the rows are a
 * `<dl>`, edge to edge on `line-row`.
 *
 *   <naif-property-sheet heading="General" editable (editRequested)="openGeneral()">
 *     <div naif-property label="Name">DC2.TnD.VG.01</div>
 *     <div naif-property label="Object ID" mono copy>01JDZ8K4T6R2M9V3QX5HB7C1NE</div>
 *   </naif-property-sheet>
 *
 * `editable` shows the band's Edit, which asks the page (`editRequested`)
 * to edit the group as a whole. While a row edits in place the band says
 * "1 field editing" instead, and the other rows wait.
 */
@Component({
  selector: 'naif-property-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifSheet, NaifSheetActions, NaifButton],
  template: `<naif-sheet
    [heading]="heading()"
    [headingLevel]="headingLevel()"
    [note]="editingRow() ? editingNote() || wording.editingNote : ''"
  >
    @if (editable() && !editingRow()) {
      <button
        naif-button
        naifSheetActions
        variant="flat"
        size="sm"
        [attr.aria-label]="(editLabel() || wording.edit) + ' ' + heading()"
        (click)="editRequested.emit()"
      >
        {{ editLabel() || wording.edit }}
      </button>
    }
    <dl class="naif-property-sheet__list"><ng-content /></dl>
  </naif-sheet>`,
  host: { class: 'naif-property-sheet' },
  styles: [
    `
      .naif-property-sheet {
        display: block;
        min-width: 0;
      }
      .naif-property-sheet__list {
        margin: 0;
      }
    `,
  ],
})
export class NaifPropertySheet {
  /** The group's name: "General", "Capacity policy". */
  readonly heading = input.required<string>();
  /** The heading's level; `h3` by default. */
  readonly headingLevel = input<NaifHeadingLevel>(3);
  /** Show the band's quiet Edit. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** The band Edit's word; it is named "Edit General" for a screen reader. Empty: the words'. */
  readonly editLabel = input('');
  /** What the band says while a row edits. Empty: the words'. */
  readonly editingNote = input('');
  protected readonly wording = inject(NAIF_TEXT);

  /** The band's Edit was pressed: the page edits the group. */
  readonly editRequested = output<void>();

  private readonly rows = contentChildren(NaifProperty, { descendants: true });
  /** The row being edited, if one is. */
  readonly editingRow: Signal<NaifProperty | null> = computed(
    (): NaifProperty | null => this.rows().find((row) => row.editing()) ?? null,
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
