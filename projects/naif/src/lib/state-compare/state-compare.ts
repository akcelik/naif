import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NaifButton } from '../button/button';
import { NaifDatagrid } from '../datagrid/datagrid';
import {
  NaifDatagridColumn,
  NaifDatagridId,
  NaifDatagridValue,
  naifDatagridIsEmpty,
} from '../datagrid/datagrid-model';
import {
  NaifDatagridCell,
  NaifDatagridFooter,
  NaifDatagridRowAction,
  NaifDatagridToolbar,
  NaifDatagridToolbarEnd,
} from '../datagrid/datagrid-slots';
import { NaifStatus } from '../status/status';
import { NaifDensityMode } from '../theme/theme';
import { NaifTooltip } from '../tooltip/tooltip';
import {
  NaifStateCompareAction,
  NaifStateComparison,
  NaifStateEquals,
  naifStateCompare,
  naifStateEquals,
  naifStateSummary,
} from './state-compare-model';
import { NAIF_STATE_COMPARE_TEXT } from './state-compare-text';

/**
 * One property in its three layers (spec §13): what policy asks for, what
 * has been applied, what the target reports.
 */
export interface NaifStateProperty<V = unknown> {
  /** Its identity, for live updates; the name when not given. */
  id?: NaifDatagridId;
  /** "CSV block cache". */
  name: string;
  /** The name the system knows it by, under the name in mono 12: "BlockCacheSize". */
  technical?: string | null;
  desired: V;
  configured: V;
  observed: V;
  /** After every value, in its own quieter span: "MB". */
  unit?: string | null;
  /** The values are identifiers (a policy name, host names): mono. */
  mono?: boolean;
  /** How a value reads; a `{ value, unit }` puts the unit apart. Empty says "—". */
  format?: (value: V) => string | NaifDatagridValue | null | undefined;
  /** This property's sense of sameness, over the comparison's `equals`. */
  equals?: NaifStateEquals<V>;
  /** When the drift began: "Drift · since 09:05", the UTC instant in the tooltip. */
  since?: Date | string | null;
  /** The observation is old (§9): the row is unknown and Observed goes grey. */
  stale?: boolean;
  /** When it was last observed: "Unknown · as of 11:46". */
  asOf?: Date | string | null;
  /** The row's action is running: `true`, or its progress 0–100. */
  busy?: boolean | number;
  /** The row's action is not allowed, and why — it stays, `aria-disabled`, the reason in its tooltip. */
  disabledReason?: string;
}

/** A value as a cell says it; `null` draws the quiet "—". */
interface Shown {
  text: string | null;
  unit: string | null;
  /** An identifier, in mono. What a format says for nothing ("None") is a word. */
  mono: boolean;
}

/** HH:mm in the user's time zone, and the ISO 8601 instant in UTC. */
interface Clock {
  local: string;
  iso: string;
}

/** A row of the grid: the property, what the rule says, what each cell says. */
interface Row<V> {
  id: NaifDatagridId;
  property: NaifStateProperty<V>;
  comparison: NaifStateComparison;
  desired: Shown;
  configured: Shown;
  observed: Shown;
  /** Configured holds a value of its own: said under "not applied". */
  hasConfigured: boolean;
  since: Clock | null;
}

/** The action button that last held the focus, and the rows' order then. */
interface Held {
  id: NaifDatagridId;
  order: NaifDatagridId[];
}

const ACTION = 'naif-state-compare__act';

/**
 * The state comparison (spec §13): the three-layer state model — desired,
 * configured, observed — in a datagrid variant. One row a property; the
 * comparison rule (`naifStateCompare`) gives each row its state, its
 * highlighted cell and its action.
 *
 *   <naif-state-compare label="Configuration state" [properties]="props()"
 *       [reconciledAt]="reconciled()" (apply)="apply($event)"
 *       (remediate)="remediate($event)" (reconcile)="reconcileAll()"
 *       (history)="openHistory()" />
 *
 * - Property at 500, its technical name under it in mono 12
 *   `text-tertiary`. Desired, Configured and Observed are one group: each
 *   carries a `line-row` on its left, and Status's line closes the group.
 * - desired ≠ configured: "Pending apply" (`accent` 500), Configured says
 *   "not applied" (configured's own value, if any, under it). configured ≠
 *   observed: "Drift · since 09:05" (`status-watch` 500, the UTC instant in
 *   the tooltip), Observed's value in `status-watch` 600. Both: drift, both
 *   cells highlighted, and Apply mends both. In sync: nothing highlighted,
 *   the words `text-tertiary`. A stale observation is never in sync:
 *   "Unknown · as of 11:46", Observed grey.
 * - Colour is never alone: the state's words say it, "not applied" says
 *   it, and a drifted or stale value says it to a screen reader.
 * - Action: a 28 px secondary — Apply or Remediate — at the row's end, named
 *   with the property ("Apply Storage QoS policy"). When the row comes into
 *   sync and its button goes, the focus moves to the next row's action
 *   (else the one before, else Reconcile now), never to the page.
 * - The toolbar sums it up — "1 drift · 1 pending · 4 in sync · reconciled
 *   11:40", the counts in their state's colour at 600 while above zero,
 *   politely announced when they change — with a secondary History and the
 *   primary Reconcile now. The footer band says each of the three terms in
 *   one line.
 *
 * The words come from `NAIF_STATE_COMPARE_TEXT` (`provideNaifStateCompareText()`).
 * `rowState` fixes a row's look (`hover`) for documentation.
 */
@Component({
  selector: 'naif-state-compare',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    NaifButton,
    NaifDatagrid,
    NaifDatagridCell,
    NaifDatagridFooter,
    NaifDatagridRowAction,
    NaifDatagridToolbar,
    NaifDatagridToolbarEnd,
    NaifStatus,
    NaifTooltip,
  ],
  template: `<naif-datagrid
      [label]="label()"
      [labelledby]="labelledby()"
      [noun]="text.noun"
      [columns]="columns"
      [rows]="rows()"
      [trackBy]="byId"
      [rowName]="nameOf"
      [rowState]="shownState()"
      [tools]="false"
      [density]="density()"
      [loading]="loading()"
      [framed]="framed()"
      [actionsLabel]="text.columns.action"
    >
      <span naifDatagridToolbar class="naif-state-compare__summary" aria-live="polite">
        @let s = summary();
        <span
          class="naif-state-compare__count"
          [class.naif-state-compare__count--drift]="s.drift > 0"
          >{{ text.summary.drift(number(s.drift)) }}</span
        >
        ·
        <span
          class="naif-state-compare__count"
          [class.naif-state-compare__count--pending]="s.pending > 0"
          >{{ text.summary.pending(number(s.pending)) }}</span
        >
        · {{ text.summary.inSync(number(s.inSync)) }}
        @if (s.unknown > 0) {
          · {{ text.summary.unknown(number(s.unknown)) }}
        }
        @if (reconciled(); as t) {
          · {{ text.summary.reconciled }}
          <time [attr.datetime]="t.iso" [naifTooltip]="t.iso" tabindex="0">{{ t.local }}</time>
        }
      </span>
      <div naifDatagridToolbarEnd class="naif-state-compare__tools">
        <button naif-button (click)="history.emit()">{{ text.history }}</button>
        <button
          #reconcileButton
          naif-button
          variant="primary"
          [busy]="reconciling()"
          [disabledReason]="reconcileDisabledReason()"
          (click)="reconcile.emit()"
        >
          {{ text.reconcile }}
        </button>
      </div>

      <ng-template naifDatagridCell="property" let-r>
        <span class="naif-state-compare__name">{{ r.property.name }}</span>
        @if (r.property.technical) {
          <span class="naif-state-compare__technical">{{ r.property.technical }}</span>
        }
      </ng-template>
      <ng-template naifDatagridCell="desired" let-r>
        <ng-container
          [ngTemplateOutlet]="value"
          [ngTemplateOutletContext]="{ $implicit: r.desired }"
        />
      </ng-template>
      <ng-template naifDatagridCell="configured" let-r>
        @if (r.comparison.highlight.configured) {
          <span class="naif-state-compare__not-applied">{{ text.notApplied }}</span>
          @if (r.hasConfigured) {
            <span class="naif-state-compare__now"
              >{{ text.now }}
              <ng-container
                [ngTemplateOutlet]="value"
                [ngTemplateOutletContext]="{ $implicit: r.configured }"
            /></span>
          }
        } @else {
          <ng-container
            [ngTemplateOutlet]="value"
            [ngTemplateOutletContext]="{ $implicit: r.configured }"
          />
        }
      </ng-template>
      <ng-template naifDatagridCell="observed" let-r>
        @if (r.comparison.highlight.observed) {
          <span class="naif-state-compare__drift"
            ><ng-container
              [ngTemplateOutlet]="value"
              [ngTemplateOutletContext]="{ $implicit: r.observed }"
          /></span>
          <span class="naif-state-compare__sr">, {{ text.differs }}</span>
        } @else {
          <ng-container
            [ngTemplateOutlet]="value"
            [ngTemplateOutletContext]="{ $implicit: r.observed }"
          />
          @if (r.property.stale) {
            <span class="naif-state-compare__sr">, {{ text.lastKnown }}</span>
          }
        }
      </ng-template>
      <ng-template naifDatagridCell="status" let-r>
        @switch (r.comparison.state) {
          @case ('drift') {
            <naif-status state="watch"
              >{{ text.drift }}
              @if (r.since; as t) {
                · {{ text.since }}
                <time [attr.datetime]="t.iso" [naifTooltip]="t.iso" tabindex="0">{{
                  t.local
                }}</time>
              }
            </naif-status>
          }
          @case ('pending') {
            <naif-status state="pending">{{ text.pending }}</naif-status>
          }
          @case ('unknown') {
            <naif-status state="unknown" [asOf]="r.property.asOf">{{ text.unknown }}</naif-status>
          }
          @default {
            <naif-status state="ok"
              ><span class="naif-state-compare__quiet">{{ text.inSync }}</span></naif-status
            >
          }
        }
      </ng-template>
      <ng-template naifDatagridRowAction let-r>
        @if (r.comparison.action; as action) {
          <button
            naif-button
            size="s"
            class="naif-state-compare__act"
            [attr.data-naif-row]="r.id"
            [attr.aria-label]="actionWord(action) + ' ' + r.property.name"
            [busy]="r.property.busy ?? false"
            [disabledReason]="r.property.disabledReason ?? ''"
            (click)="act(r, action)"
          >
            {{ actionWord(action) }}
          </button>
        }
      </ng-template>

      <span naifDatagridFooter
        ><span class="naif-state-compare__term">{{ text.columns.desired }}</span> —
        {{ text.terms.desired }}</span
      >
      <span naifDatagridFooter
        ><span class="naif-state-compare__term">{{ text.columns.configured }}</span> —
        {{ text.terms.configured }}</span
      >
      <span naifDatagridFooter
        ><span class="naif-state-compare__term">{{ text.columns.observed }}</span> —
        {{ text.terms.observed }}</span
      >
    </naif-datagrid>

    <ng-template #value let-v>
      @if (v.text === null) {
        <span class="naif-state-compare__empty">—</span>
      } @else {
        <span [class.naif-state-compare__mono]="v.mono">{{ v.text }}</span>
        @if (v.unit) {
          <span class="naif-state-compare__unit">{{ v.unit === '%' ? '' : ' ' }}{{ v.unit }}</span>
        }
      }
    </ng-template>`,
  host: {
    class: 'naif-state-compare',
    '[attr.lang]': 'text.lang',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    `
      .naif-state-compare {
        display: block;
        min-width: 0;
      }
      .naif-state-compare__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* The toolbar: the summary in 13, the counts in their state's colour
         at 600 while there is one; History and Reconcile now 8 px apart. */
      .naif-state-compare__summary {
        font: var(--nf-type-control);
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .naif-state-compare__count--drift {
        color: var(--nf-status-watch);
        font-weight: 600;
      }
      .naif-state-compare__count--pending {
        color: var(--nf-accent);
        font-weight: 600;
      }
      .naif-state-compare__tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      /* Property: the name at 500, the technical name under it in mono 12. */
      .naif-state-compare__name {
        font-weight: 500;
      }
      .naif-state-compare__technical {
        display: block;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--nf-text-tertiary);
      }

      /* Values: mono for identifiers, the unit quieter, a quiet dash for nothing. */
      .naif-state-compare__mono {
        font: var(--nf-type-mono);
      }
      .naif-state-compare__unit,
      .naif-state-compare__empty {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      .naif-state-compare__empty {
        font-family: var(--nf-font-sans);
      }
      /* "not applied" takes the cell's accent tone; configured's own value
         stays under it, quiet. */
      .naif-state-compare__now {
        display: block;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-state-compare__now .naif-state-compare__mono {
        font: inherit;
        font-family: var(--nf-font-mono);
      }
      /* A drifted value: the cell's watch tone at 600, its unit too. */
      .naif-state-compare__drift {
        font-weight: 600;
      }
      .naif-state-compare__drift :is(.naif-state-compare__unit, .naif-state-compare__empty) {
        color: inherit;
      }
      /* In sync is the normal state: its words stay quiet. */
      .naif-state-compare__quiet {
        color: var(--nf-text-tertiary);
      }
      /* The footer's terms. */
      .naif-state-compare__term {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      /* A 28 px secondary stands 16 px from the frame, under Reconcile now. */
      .naif-state-compare .naif-datagrid__table :is(th, td).naif-datagrid__action {
        padding-inline-end: 16px;
      }
    `,
  ],
})
export class NaifStateCompare<V = unknown> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = inject(LOCALE_ID);
  private readonly numbers = new Intl.NumberFormat(this.locale);
  private readonly clock = new Intl.DateTimeFormat(this.locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  protected readonly text = inject(NAIF_STATE_COMPARE_TEXT);

  /** The properties, one row each, in the order given. */
  readonly properties = input<readonly NaifStateProperty<V>[]>([]);
  /** When two layer values are the same; a property's own `equals` comes first. */
  readonly equals = input<NaifStateEquals<V>>(naifStateEquals);
  /** The table's accessible name ("Configuration state"). */
  readonly label = input('');
  /** Or the id of the heading that names it. */
  readonly labelledby = input('');
  /** When the last reconcile ran: "reconciled 11:40", the UTC instant in the tooltip. */
  readonly reconciledAt = input<Date | string | null | undefined>(undefined);
  /** A reconcile is running: Reconcile now shows it. */
  readonly reconciling = input(false, { transform: booleanAttribute });
  /** Reconcile now is not allowed, and why. */
  readonly reconcileDisabledReason = input('');
  /** `comfortable` or `compact`, written as `data-naif-density` on the grid; unset follows the page. */
  readonly density = input<NaifDensityMode | undefined>(undefined);
  /** The observations are being fetched: the grid's loading line, after its delay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The sheet's own frame; false when it lies in another sheet. */
  readonly framed = input(true, { transform: booleanAttribute });
  /** A row's documented state (`hover`), written as `data-naif-state`. */
  readonly rowState = input<((property: NaifStateProperty<V>) => string | null | undefined) | null>(
    null,
  );

  /** Apply desired: the row was pending (or pending and drifted). */
  readonly apply = output<NaifStateProperty<V>>();
  /** Restore the target to what is configured: the row drifted. */
  readonly remediate = output<NaifStateProperty<V>>();
  /** Reconcile now was pressed. */
  readonly reconcile = output<void>();
  /** History was pressed. */
  readonly history = output<void>();

  private readonly reconcileButton = viewChild('reconcileButton', { read: ElementRef });

  protected readonly columns: NaifDatagridColumn<Row<V>>[] = [
    {
      key: 'property',
      label: this.text.columns.property,
      width: '22%',
      value: (r) => r.property.name,
    },
    {
      key: 'desired',
      label: this.text.columns.desired,
      width: '17%',
      separated: true,
      value: (r) => r.desired.text,
    },
    {
      key: 'configured',
      label: this.text.columns.configured,
      width: '17%',
      separated: true,
      value: (r) => (r.comparison.highlight.configured ? this.text.notApplied : r.configured.text),
      tone: (r) => (r.comparison.highlight.configured ? 'accent' : null),
    },
    {
      key: 'observed',
      label: this.text.columns.observed,
      width: '17%',
      separated: true,
      value: (r) => r.observed.text,
      tone: (r) => (r.comparison.highlight.observed ? 'watch' : r.property.stale ? 'muted' : null),
    },
    {
      key: 'status',
      label: this.text.columns.status,
      // The line on Status's left closes the group of three.
      separated: true,
      value: (r) => this.stateWord(r),
    },
  ];

  /** Each property, compared and said. */
  protected readonly rows = computed<Row<V>[]>(() => {
    const equals = this.equals();
    return this.properties().map((property) => {
      const comparison = naifStateCompare(property, property.equals ?? equals);
      return {
        id: property.id ?? property.name,
        property,
        comparison,
        desired: this.show(property.desired, property),
        configured: this.show(property.configured, property),
        observed: this.show(property.observed, property),
        hasConfigured: !naifDatagridIsEmpty(property.configured),
        since: comparison.state === 'drift' ? this.clockOf(property.since) : null,
      };
    });
  });

  /** The toolbar's counts. */
  readonly summary = computed(() => naifStateSummary(this.rows().map((r) => r.comparison)));
  protected readonly reconciled = computed(() => this.clockOf(this.reconciledAt()));
  protected readonly shownState = computed(() => {
    const state = this.rowState();
    return state ? (row: Row<V>) => state(row.property) : null;
  });

  protected readonly byId = (row: Row<V>): NaifDatagridId => row.id;
  protected readonly nameOf = (row: Row<V>): string => row.property.name;

  /** The action button that holds the focus, so it can be followed when its row comes into sync. */
  private held: Held | null = null;

  constructor() {
    // After the rows are drawn anew, follow a focused action whose row came into sync.
    afterRenderEffect(() => {
      this.rows();
      this.keepFocus();
    });
  }

  protected number(n: number): string {
    return this.numbers.format(n);
  }

  protected actionWord(action: NaifStateCompareAction): string {
    return action === 'apply' ? this.text.apply : this.text.remediate;
  }

  private stateWord(row: Row<V>): string {
    const state = row.comparison.state;
    return state === 'drift'
      ? this.text.drift
      : state === 'pending'
        ? this.text.pending
        : state === 'unknown'
          ? this.text.unknown
          : this.text.inSync;
  }

  protected act(row: Row<V>, action: NaifStateCompareAction): void {
    // The pressed button is followed even where a click does not focus it (Safari).
    this.held = { id: row.id, order: this.rows().map((r) => r.id) };
    if (action === 'apply') this.apply.emit(row.property);
    else this.remediate.emit(row.property);
  }

  /** A value as its cell says it: the property's format, else numbers by locale, booleans in words. */
  private show(value: V, property: NaifStateProperty<V>): Shown {
    const unit = property.unit ?? null;
    const mono = !!property.mono && !naifDatagridIsEmpty(value);
    const none: Shown = { text: null, unit: null, mono: false };
    if (property.format) {
      const f = property.format(value);
      if (f === null || f === undefined || f === '') return none;
      if (typeof f === 'string') return { text: f, unit, mono };
      return f.value ? { text: f.value, unit: f.unit ?? unit, mono } : none;
    }
    if (naifDatagridIsEmpty(value)) return none;
    if (typeof value === 'number') return { text: this.numbers.format(value), unit, mono };
    if (typeof value === 'boolean') {
      return { text: value ? this.text.on : this.text.off, unit, mono: false };
    }
    if (Array.isArray(value)) return { text: value.join(', '), unit, mono };
    return { text: String(value), unit, mono };
  }

  private clockOf(value: Date | string | null | undefined): Clock | null {
    if (value === null || value === undefined || value === '') return null;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return {
      local: this.clock.format(date),
      iso: date.toISOString().replace(/\.000Z$/, 'Z'),
    };
  }

  // ── the focus, when a row's action goes ──

  private actionButton(id: NaifDatagridId): HTMLElement | null {
    for (const el of this.host.querySelectorAll<HTMLElement>(`.${ACTION}`)) {
      if (el.getAttribute('data-naif-row') === String(id)) return el;
    }
    return null;
  }

  protected onFocusIn(event: FocusEvent): void {
    const target = event.target;
    const button = target instanceof Element ? target.closest<HTMLElement>(`.${ACTION}`) : null;
    const id = button?.getAttribute('data-naif-row');
    if (!button || id === null || id === undefined) {
      this.held = null;
      return;
    }
    const row = this.rows().find((r) => String(r.id) === id);
    this.held = row ? { id: row.id, order: this.rows().map((r) => r.id) } : null;
  }

  protected onFocusOut(event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !this.held) return;
    // The focus went somewhere else on the page: let go.
    if (event.relatedTarget instanceof Element) {
      if (!this.host.contains(event.relatedTarget)) this.held = null;
      return;
    }
    // The focus went to nothing: a click on the page lets go; a button
    // taken out of the page (its row came into sync) is followed.
    const view = this.host.ownerDocument.defaultView;
    view?.setTimeout(() => {
      if (target.isConnected && this.host.ownerDocument.activeElement !== target) this.held = null;
    });
  }

  /**
   * The row whose action held the focus came into sync and its button went:
   * the focus moves to the next row's action, else the one before, else
   * Reconcile now — never to the page.
   */
  private keepFocus(): void {
    const held = this.held;
    if (!held || this.actionButton(held.id)) return;
    this.held = null;
    const doc = this.host.ownerDocument;
    const active = doc.activeElement;
    if (active && active !== doc.body && active.isConnected) return;
    const at = held.order.indexOf(held.id);
    const after = held.order.slice(at + 1);
    const before = held.order.slice(0, Math.max(0, at)).reverse();
    for (const id of [...after, ...before]) {
      const button = this.actionButton(id);
      if (button) {
        button.focus();
        return;
      }
    }
    (this.reconcileButton()?.nativeElement as HTMLElement | undefined)?.focus();
  }
}
