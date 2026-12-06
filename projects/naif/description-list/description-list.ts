import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  HostAttributeToken,
  Injector,
  LOCALE_ID,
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
  type InputSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Params, QueryParamsHandling, RouterLink } from '@angular/router';
import {
  type NaifRouterLink,
  type NaifStatus,
  ɵNaifEditGroup as NaifEditGroup,
  ɵnaifLinkParts as naifLinkParts,
} from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCopy } from '@akcelik/naif/copy';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NaifStatusDot } from '@akcelik/naif/status-dot';

/** One row of a {@link NaifDescriptionList} given by its `items`. */
export interface NaifDescItem {
  label: string;
  /** A number is written for the locale; a string as given. */
  value?: string | number;
  /** The value in mono: an identifier, an address. */
  mono?: boolean;
  /** The value in the quiet ink: secondary information. */
  muted?: boolean;
}

/**
 * Where the values stand in a stacked list: `between`, at the row's end;
 * `start`, right after the label; `grid`, on one line under each other,
 * past a label column as wide as the longest label (or `labelWidth`).
 */
export type NaifDescAlign = 'between' | 'start' | 'grid';

/** `null` and `undefined` open the field empty. */
const text = (value: string | number | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

/**
 * What can be done with a row's value, at its right end — the 28px
 * secondary that mends a troubled value:
 *
 *   <button naif-button size="sm" naifDescActions>Assign</button>
 */
@Directive({
  selector: '[naifDescActions]',
  host: { class: 'naif-desc__action' },
})
export class NaifDescActions {}

/**
 * One row of a description list (UIStruct `strct-desc`): a label and its
 * value, a `dt` / `dd` pair. In a `<dl>` a row sits on a `div` — a `dl`
 * holds only `dt` / `dd` pairs or the `div`s that wrap them — so write
 * `<div naifDesc>` in a list; `<naif-desc>` is for a row on its own.
 *
 *   <div naifDesc label="Datacenter">DC2</div>
 *   <div naifDesc label="Object ID" mono copyable>01JDZ8K4T6R2M9V3QX5HB7C1NE</div>
 *   <div naifDesc label="Cluster" href="/clusters/dc2-tnd-cl-01">DC2.TnD.CL.01</div>
 *   <div naifDesc label="Agent" status="success" description="last seen 12 s ago">connected</div>
 *   <div naifDesc label="Storage QoS" status="warning">
 *     None <button naif-button size="sm" naifDescActions>Assign</button>
 *   </div>
 *   <div naifDesc label="Rebalance above" editable [value]="15" unit="pts"
 *        hint="spread now 2.0" (saved)="setSpread($event)">15 pts</div>
 *
 * - The label is `text-tertiary`, the value `text-primary`; `mono` sets an
 *   identifier in mono 13, `muted` the value in the quiet ink.
 * - `status` puts the state's dot before the label, with its word for a
 *   screen reader (`statusLabel`, else the state's own). A `warning` or
 *   `critical` value takes the state's colour, 600 (spec §13), and its
 *   mending action goes on the right.
 * - `href`, or `routerLink` with its `queryParams` and `fragment`, makes the
 *   value a link: the accent, 500, no underline. `target="_blank"` brings
 *   the safe `rel` with it.
 * - `description` is a quiet second line under the value.
 * - `copyable` adds a 28px flat button that copies the value's text.
 * - `editable` edits in place: a 28px flat pencil on the right opens the
 *   row — `surface-selected`, a `line-selected` line under it — with a
 *   field in focus (96px for a number, the unit after it; words take the
 *   row's room), a primary Save, a quiet Cancel and a quiet hint. Enter
 *   saves, Esc cancels; either way the focus comes back to the pencil.
 *   `(saved)` gives the new text; the page writes it and the row shows what
 *   it is given. One row of a list or a property sheet edits at a time:
 *   the other pencils say why they wait.
 */
@Component({
  selector: 'naif-desc, div[naifDesc]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    NaifButton,
    NaifCopy,
    NaifField,
    NaifInput,
    NaifIcon,
    NaifStatusDot,
  ],
  template: `<dt class="naif-desc__label">
      @if (status()) {
        <naif-status-dot size="sm" [status]="status()!" [label]="statusLabel()" />
      }
      @if (icon()) {
        <naif-icon class="naif-desc__icon" [name]="icon()" [size]="14" />
      }
      <span class="naif-desc__label-text">{{ label() }}</span>
    </dt>
    <!-- A space between the term and its value, for the text read whole
         ("Where Gold-01"), as UIStruct's was (K-69); a flex row draws none. -->
    &ngsp;
    <dd class="naif-desc__value">
      <ng-template #value><ng-content /></ng-template>
      <span #shown class="naif-desc__shown" [hidden]="editing()">
        @if (route(); as to) {
          <a
            class="naif-desc__link"
            [routerLink]="to.commands"
            [queryParams]="to.queryParams"
            [queryParamsHandling]="queryParamsHandling()"
            [fragment]="to.fragment"
            [attr.target]="target() || null"
            [attr.rel]="rel()"
            ><ng-container *ngTemplateOutlet="value"
          /></a>
        } @else if (href()) {
          <a
            class="naif-desc__link"
            [href]="href()"
            [attr.target]="target() || null"
            [attr.rel]="rel()"
            ><ng-container *ngTemplateOutlet="value"
          /></a>
        } @else {
          <ng-container *ngTemplateOutlet="value" />
        }
      </span>
      <span class="naif-desc__aside" [hidden]="editing()">
        <ng-content select="[naifDescActions]" />
        @if (copyable()) {
          <naif-copy [text]="copyText" [ariaLabel]="copyLabel() || wording.copy(label())" />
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
        <span class="naif-desc__edit">
          <naif-field
            class="naif-desc__field"
            [label]="inputLabel() || label()"
            labelHidden
            [unit]="unit()"
            [hint]="hint()"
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
          @if (hint()) {
            <span class="naif-desc__hint" aria-hidden="true">{{ hint() }}</span>
          }
        </span>
      }
      @if (descriptionText() && !editing()) {
        <span class="naif-desc__description">{{ descriptionText() }}</span>
      }
    </dd>`,
  host: {
    class: 'naif-desc',
    '[class.naif-desc--mono]': 'mono()',
    '[class.naif-desc--muted]': 'muted()',
    '[class.naif-desc--warning]': "status() === 'warning'",
    '[class.naif-desc--critical]': "status() === 'critical'",
    '[class.naif-desc--editing]': 'editing()',
    '[class.naif-desc--words]': 'words()',
    '(keydown.escape)': 'onEscape($event)',
  },
  styles: [
    `
      /* A row: the label at the start, the value at the end; a list
         parts its rows on the line of where it stands. */
      .naif-desc {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
        padding-block: 6px;
      }
      .naif-desc__label {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 6px;
        max-width: 50%;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-desc__label-text {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-desc__icon {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-desc__value {
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 2px 8px;
        min-width: 0;
        margin: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-primary);
        text-align: end;
      }
      .naif-desc__value:empty {
        display: none;
      }
      .naif-desc__shown {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-desc__shown[hidden],
      .naif-desc__aside[hidden] {
        display: none;
      }
      /* An identifier: mono 13, whole and selectable. */
      .naif-desc--mono .naif-desc__shown {
        font: var(--nf-type-mono-m);
        letter-spacing: var(--nf-type-mono-m-tracking);
      }
      .naif-desc--muted .naif-desc__shown {
        color: var(--nf-text-tertiary);
      }
      /* A linked object: its name, in the accent, 500, no underline. */
      .naif-desc__link,
      .naif-desc__shown a:not(.naif-button) {
        color: var(--nf-accent);
        font-weight: 500;
        text-decoration: none;
      }
      .naif-desc__link:hover,
      .naif-desc__shown a:not(.naif-button):hover {
        color: var(--nf-accent-hover);
      }
      /* A troubled value: the state's colour, 600. */
      .naif-desc--warning .naif-desc__shown {
        color: var(--nf-status-watch);
        font-weight: 600;
      }
      .naif-desc--critical .naif-desc__shown {
        color: var(--nf-status-critical);
        font-weight: 600;
      }
      /* The quiet second line under the value. */
      .naif-desc__description {
        flex-basis: 100%;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      /* The right end: the mending action, the copy, the pencil. */
      .naif-desc__aside {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 4px;
      }
      .naif-desc__aside:empty {
        display: none;
      }
      .naif-desc__action {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      /* Editing in place: the row takes the selection's tone and line; the
         label steps into the ink; a field in focus, Save, Cancel, a hint. */
      .naif-desc--editing {
        background: var(--nf-surface-selected);
        box-shadow: inset 0 -1px 0 var(--nf-line-selected);
      }
      .naif-desc--editing > .naif-desc__label {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      .naif-desc__edit {
        display: flex;
        flex: 1 1 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 10px;
        min-width: 0;
      }
      /* A number's field is 96px; words take the room the row has. */
      .naif-desc__field {
        flex: none;
        width: 96px;
      }
      .naif-desc--words .naif-desc__field {
        flex: 1 1 160px;
        width: auto;
        min-width: 96px;
      }
      /* The hint is said beside the field; the field's own hint carries it
         to the screen reader. */
      .naif-desc__field .naif-field__hint {
        display: none;
      }
      .naif-desc__hint {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      /* On the selection's tone the primary's own tint would vanish (both
         are the accent's palest step): there it stands one step deeper. */
      .naif-desc--editing .naif-button--primary {
        background: var(--nf-fill-accent-plate-hover);
        --naif-button-wash: var(--nf-fill-accent-plate-pressed);
      }

      /* ── The list ─────────────────────────────────────────────────── */
      .naif-description-list {
        --naif-description-list-line: var(--nf-line-rule);
        display: block;
        min-width: 0;
      }
      /* Where it is decides its line (spec §6), as for the list (K-42): on
         the page the rule; in a card the divider, which never reaches the
         frame; on a sheet, a dialog or a wizard the faintest row. */
      :is(.naif-card, .naif-object-card) .naif-description-list {
        --naif-description-list-line: var(--nf-line-divider);
      }
      :is(.naif-sheet, .naif-modal__body, .naif-wizard) .naif-description-list {
        --naif-description-list-line: var(--nf-line-row);
      }
      .naif-description-list__list {
        display: flex;
        flex-direction: column;
        min-width: 0;
        margin: 0;
        padding: 0;
      }
      .naif-description-list:not(.naif-description-list--inline)
        .naif-description-list__list
        > .naif-desc
        + .naif-desc {
        border-top: 1px solid var(--naif-description-list-line);
      }
      /* Straight in a sheet the rows run edge to edge, 16px in. */
      .naif-sheet > .naif-description-list .naif-description-list__list > .naif-desc {
        padding-inline: 16px;
      }
      .naif-description-list--start .naif-desc {
        justify-content: flex-start;
      }
      .naif-description-list--start .naif-desc__value {
        justify-content: flex-start;
        text-align: start;
      }

      /* grid: one label column, every value on one line. The rows step
         aside (display: contents) so their dt and dd are the grid's own;
         the line moves onto them for the same reason. */
      .naif-description-list--grid .naif-description-list__list {
        display: grid;
        grid-template-columns: var(--naif-description-list-label-w, max-content) minmax(0, 1fr);
        column-gap: 16px;
      }
      .naif-description-list--grid .naif-desc {
        display: contents;
      }
      .naif-description-list--grid .naif-desc__label {
        max-width: none;
      }
      .naif-description-list--grid .naif-desc__label,
      .naif-description-list--grid .naif-desc__value {
        padding-block: 6px;
        justify-content: flex-start;
        text-align: start;
      }
      .naif-description-list--grid .naif-desc + .naif-desc > .naif-desc__label,
      .naif-description-list--grid .naif-desc + .naif-desc > .naif-desc__value {
        border-top: 1px solid var(--naif-description-list-line);
      }

      /* inline: the pairs side by side, each label over its value. */
      .naif-description-list--inline .naif-description-list__list {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 12px 24px;
      }
      .naif-description-list--inline .naif-desc {
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        padding-block: 0;
      }
      .naif-description-list--inline .naif-desc__label {
        max-width: none;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
      }
      .naif-description-list--inline .naif-desc__value {
        justify-content: flex-start;
        text-align: start;
      }

      /* Forced colours: the selection's tone is gone; the editing row says
         itself with an outline. */
      @media (forced-colors: active) {
        .naif-description-list .naif-desc + .naif-desc,
        .naif-description-list--grid .naif-desc + .naif-desc > * {
          border-color: CanvasText;
        }
        .naif-desc--editing {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifDesc {
  private readonly group = inject(NaifEditGroup, { optional: true });
  private readonly injector = inject(Injector);
  /** `data-naif-state="focus"` on the row draws its field in focus — for documentation. */
  protected readonly shownState = inject(new HostAttributeToken('data-naif-state'), {
    optional: true,
  });

  /** The row's label. */
  readonly label = input.required<string>();
  /** Set the value in mono 13 — identifiers, hosts, paths. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** Set the value in the quiet ink: secondary information. */
  readonly muted = input(false, { transform: booleanAttribute });
  /**
   * The row's state: its dot before the label. `warning` and `critical`
   * colour the value too — it is troubled.
   */
  readonly status = input<NaifStatus | null>(null);
  /** The dot's word for a screen reader; empty, the state's own. */
  readonly statusLabel = input('');
  /** An icon before the label. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** A quiet second line under the value: "last seen 12 s ago". */
  readonly description = input('');
  /** UIStruct's name for {@link description}. */
  readonly note = input('');
  /** The value is a destination outside the app: the whole value is the link. */
  readonly href = input('');
  /** The same, routed — what `[routerLink]` takes; a `?query` or `#fragment` in a string is read as one. */
  readonly routerLink = input<NaifRouterLink | null>(null);
  /** The routed destination's query: `{ action: 'updates' }`. */
  readonly queryParams = input<Params | null>(null);
  /** What happens to the query already on the page. */
  readonly queryParamsHandling = input<QueryParamsHandling | null>(null);
  /** The routed destination's `#fragment`. */
  readonly fragment = input('');
  /** `_blank` opens a new tab; the safe `rel` comes with it. */
  readonly target = input('');

  /** Add a 28px flat button that copies the value's text. */
  readonly copyable = input(false, { transform: booleanAttribute });
  /** The copy button's name; unset, "Copy" and the label. */
  readonly copyLabel = input('');

  /** The value can be edited in place. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** The value the field opens with. */
  readonly value = input<string | number | null | undefined>(undefined);
  /** The unit after the value in the field: "pts", "GB", "%". */
  readonly unit = input('');
  /** A quiet word beside the field: "spread now 2.0". */
  readonly hint = input('');
  /** The field's accessible name; unset, the row's label. */
  readonly inputLabel = input('');
  /** The field's `inputmode`: `decimal` for a number. */
  readonly inputmode = input<string | null>(null);
  /** The pencil's word, before the row's label: "Edit Rebalance above". Empty: the words'. */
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

  protected readonly descriptionText = computed(() => this.description() || this.note());
  /** The routed link, split for `routerLink`. */
  protected readonly route = computed(() => {
    const link = this.routerLink();
    return link === null || link === undefined
      ? null
      : naifLinkParts(link, this.queryParams(), this.fragment() || null);
  });
  /** A new tab never gets a handle on the opener. */
  protected readonly rel = computed(() =>
    this.target() === '_blank' ? 'noopener noreferrer' : null,
  );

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
  /** Another row of the group is open: this one waits, and says why. */
  protected readonly waitReason: Signal<string> = computed((): string => {
    const open = this.group?.editingRow() ?? null;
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
 * A description list (UIStruct `strct-description-list`): `label · value`
 * rows in a `<dl>`, for the facts of a thing — its address, its version,
 * where it runs. Give it `items`, or write its rows, so a value can hold a
 * status, a link or a button:
 *
 *   <naif-description-list>
 *     <div naifDesc label="IPv4" mono>172.16.75.100/24</div>
 *     <div naifDesc label="IPv6"><naif-badge status="success">Enabled</naif-badge></div>
 *   </naif-description-list>
 *
 *   <naif-description-list [items]="[{ label: 'Gateway', value: '172.16.75.2', mono: true }]" />
 *
 * - Stacked by default: the value at the row's end (`align="between"`),
 *   right after its label (`start`), or past one label column so every
 *   value starts on one line (`grid`, `labelWidth` to fix the column).
 * - `inline` lays the pairs side by side, each label over its value.
 * - It draws no frame. Its rows part on the line of where it stands
 *   (spec §6), as the list's do (K-42): the page's rule; in a card the
 *   divider; on a sheet, a dialog or a wizard the faintest row — and
 *   straight in a sheet the rows run edge to edge. An object's settings,
 *   in groups under a band, are a property sheet.
 * - One of its rows edits in place at a time.
 */
@Component({
  selector: 'naif-description-list',
  providers: [{ provide: NaifEditGroup, useExisting: NaifDescriptionList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<dl class="naif-description-list__list">
    @for (item of items(); track $index) {
      <div
        class="naif-desc"
        [class.naif-desc--mono]="item.mono"
        [class.naif-desc--muted]="item.muted"
      >
        <dt class="naif-desc__label">
          <span class="naif-desc__label-text">{{ item.label }}</span>
        </dt>
        <dd class="naif-desc__value">
          @if (shown(item.value); as value) {
            <span class="naif-desc__shown">{{ value }}</span>
          }
        </dd>
      </div>
    }
    <ng-content />
  </dl>`,
  host: {
    class: 'naif-description-list',
    '[class.naif-description-list--inline]': 'inline()',
    '[class.naif-description-list--start]': "!inline() && align() === 'start'",
    '[class.naif-description-list--grid]': "!inline() && align() === 'grid'",
    '[style.--naif-description-list-label-w]': 'labelWidth()',
  },
})
export class NaifDescriptionList implements NaifEditGroup {
  private readonly locale = inject(LOCALE_ID);

  /** Rows, in place of written `naifDesc` rows (or before them). */
  readonly items = input<readonly NaifDescItem[]>([]);
  /** The pairs side by side, each label over its value, in place of stacked rows. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Where the values stand in stacked rows. */
  readonly align = input<NaifDescAlign>('between');
  /** The label column of `align="grid"`: `'160px'`. Unset, the longest label's width. */
  readonly labelWidth = input<string | null>(null);

  private readonly rows = contentChildren(NaifDesc, { descendants: true });
  /** The row being edited, if one is. */
  readonly editingRow: Signal<NaifDesc | null> = computed(
    (): NaifDesc | null => this.rows().find((row) => row.editing()) ?? null,
  );

  private readonly number = computed(() => new Intl.NumberFormat(this.locale));
  /** A number for the locale; a string as given; nothing for no value. */
  protected shown(value: string | number | undefined): string {
    if (value === undefined || value === null || value === '') return '';
    return typeof value === 'number' ? this.number().format(value) : value;
  }
}
