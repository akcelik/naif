import { type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  NaifDatagrid,
  NaifDatagridColumn,
  NaifDatagridColumnState,
  NaifDatagridId,
  NaifDatagridSection,
  NaifDatagridValue,
  NaifDatagridEmpty,
  NaifDatagridSectionHeader,
  ɵnaifDatagridStateText as naifDatagridStateText,
} from '@akcelik/naif/datagrid';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifMeter } from '@akcelik/naif/meter';
import { NaifEmptyState, NAIF_EMPTY_STATE_TEXT } from '@akcelik/naif/empty-state';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifCellDef } from '@akcelik/naif/table';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import {
  NAIF_LEDGER_COLUMNS,
  NAIF_LEDGER_TEXT,
  NaifLedgerColumn,
  NaifLedgerEntry,
  NaifLedgerState,
  NaifLedgerText,
  naifDuration,
  naifLedgerText,
  naifLedgerDate,
  naifLedgerDays,
} from './ledger-model';

/** What a row says, worked out once per entry object. */
interface EntryView {
  /** HH:mm:ss in the user's time zone. */
  local: string;
  /** The ISO 8601 instant in UTC, for `datetime` and the tooltip (spec §9). */
  iso: string;
  /** "Running · 64%", "Succeeded". */
  words: string;
  /** The share of a running operation, 0–100; null when not known. */
  progress: number | null;
  duration: NaifDatagridValue[];
}

/** The status mark of each state that ended. */
const STATUS: Record<Exclude<NaifLedgerState, 'running'>, NaifStatus | NaifStatusExtra> = {
  done: 'success',
  failed: 'critical',
  cancelled: 'off',
};

/** Newest first: a ledger reads down from now. */
const NEWEST_FIRST: NaifDatagridColumnState = { sortKey: 'at', sortDir: 'desc' };

/**
 * The ledger (spec §12, "Ledger varyantı"): the activity history — what was
 * done, to what, by whom, how it ended — as a datagrid read down from now.
 *
 *   <naif-ledger label="Activity history" [entries]="history()" />
 *
 * It is the datagrid in one fixed reading, so the page does not write the
 * same four cell templates again: compact rows (8 14, 13 px; the ledger is
 * compact whatever the page's density), cells aligned to the top, newest
 * first, cut into days.
 *
 * - The day row: "TODAY" as a LABEL in `text-primary`, the date beside it in
 *   12.5 `text-tertiary`, 14 16 6 — Today, Yesterday, then the weekday, in
 *   the user's time zone and the app's locale (`Intl`).
 * - Time HH:mm:ss, object and initiator in mono; time and initiator
 *   quieter. The time's UTC instant is in its Naif tooltip (spec §9).
 * - A failed operation says why on a second line of its event, 12 px
 *   `status-critical`; other `detail` words are `text-tertiary`.
 * - A running operation shows a 56 px `accent` meter and "Running · 64%" in
 *   the accent; with no share known the line drifts — the loading line.
 *   Ended ones are a status: Succeeded, Failed, Cancelled.
 * - Durations are numbers with their units apart: "2 m 14 s".
 * - Live data: rows are tracked by `id`; while the pointer or the focus is
 *   in the rows a new entry waits at the end, as in the datagrid.
 *
 * `columns` chooses and orders the columns (the shell's task panel reads
 * task, object, status, started); `days` turns the day rows off. The words
 * come from `NAIF_LEDGER_TEXT` (`provideNaifLedgerText()`); `words` gives
 * one ledger its own over them.
 */
@Component({
  selector: 'naif-ledger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NaifCellDef,
    NaifDatagrid,
    NaifDatagridEmpty,
    NaifDatagridSectionHeader,
    NaifLoadingLine,
    NaifMeter,
    NaifEmptyState,
    NaifBadge,
    NaifTooltip,
  ],
  viewProviders: [{ provide: NAIF_EMPTY_STATE_TEXT, useFactory: naifDatagridStateText }],
  template: `<naif-datagrid
    dense
    verticalAlign="top"
    [columns]="gridColumns()"
    [columnState]="order()"
    [rows]="entries()"
    [rowId]="idOf"
    [rowName]="nameOf"
    [sortMark]="false"
    [sections]="days() ? dayOf() : null"
    [ariaLabel]="ariaLabel()"
    [ariaLabelledby]="ariaLabelledby()"
    [noun]="noun()"
    [loading]="loading()"
    [flush]="flush()"
    [fixedHeader]="fixedHeader()"
    [maxHeight]="maxHeight() || null"
    [minWidth]="minWidth()"
    [rowState]="rowState()"
  >
    <ng-template naifDatagridSection let-day>
      <span class="naif-ledger__day" [attr.lang]="locale">{{ day.title }}</span>
      @if (day.description) {
        <span class="naif-ledger__sr">{{ ' ' }}</span>
        <span class="naif-ledger__date">{{ day.description }}</span>
      }
    </ng-template>
    <ng-template naifCell="at" let-e>
      @let v = view(e);
      <time [attr.datetime]="v.iso || null" [naifTooltip]="v.iso">{{ v.local }}</time>
    </ng-template>
    <ng-template naifCell="event" let-e>
      <span class="naif-ledger__event">{{ e.event }}</span>
      @if (e.detail) {
        <span
          class="naif-ledger__detail"
          [class.naif-ledger__detail--failed]="e.state === 'failed'"
          >{{ e.detail }}</span
        >
      }
    </ng-template>
    <ng-template naifCell="result" let-e>
      @let v = view(e);
      @if (e.state === 'running') {
        <span class="naif-ledger__running">
          @if (v.progress !== null) {
            <naif-meter
              class="naif-ledger__meter"
              progress
              aria-hidden="true"
              [value]="v.progress"
              [showValue]="false"
            />
          } @else {
            <span class="naif-ledger__track" aria-hidden="true"
              ><naif-loading-line active [delayed]="false"
            /></span>
          }
          <span>{{ v.words }}</span>
        </span>
      } @else {
        <naif-badge [status]="statusOf(e.state)">{{ v.words }}</naif-badge>
      }
    </ng-template>
    <ng-template naifCell="duration" let-e>
      <span dir="ltr">
        @for (part of view(e).duration; track $index; let first = $first) {
          <span class="naif-ledger__value">{{ (first ? '' : ' ') + part.value }}</span><span
            class="naif-ledger__unit"
            >{{ ' ' + part.unit }}</span
          >
        } @empty {
          <span class="naif-ledger__none">—</span>
        }
      </span>
    </ng-template>
    <ng-template naifDatagridEmpty>
      <naif-empty-state
        [level]="null"
        class="naif-ledger__empty"
        variant="empty"
        icon="history"
        [noun]="noun()"
        [title]="empty()"
        [live]="false"
      />
    </ng-template>
  </naif-datagrid>`,
  host: {
    class: 'naif-ledger',
    '[attr.lang]': 'text().lang',
  },
  styles: [
    `
      .naif-ledger {
        display: block;
        min-width: 0;
      }

      /* The day: its word a LABEL in the primary text, the date after it,
         quieter (the row's padding, 14 16 6, is the datagrid's). */
      .naif-ledger__day {
        margin-inline-end: 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-primary);
      }
      .naif-ledger__date {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      /* The space between the word and the date, for whoever reads the
         text; the eye has the 8 px. */
      .naif-ledger__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: pre;
      }

      /* The event, and under it why it failed — or a few words more. */
      .naif-ledger__detail {
        display: block;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-ledger__detail--failed {
        color: var(--nf-status-critical);
      }

      /* Running: a 56 px meter in the accent, 10 px air, the words — the
         cell itself is in the accent at 500. An unknown share drifts. */
      .naif-ledger__running {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .naif-ledger__meter {
        flex: none;
        width: 56px;
      }
      .naif-ledger__track {
        position: relative;
        flex: none;
        width: 56px;
        height: var(--nf-meter);
        background: var(--nf-line-divider);
      }

      /* A duration: the numbers, each unit apart and quieter. */
      .naif-ledger__unit,
      .naif-ledger__none {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }

      /* Forced colours: the line keeps its shape in the text colour. */
      @media (forced-colors: active) {
        .naif-ledger__track {
          forced-color-adjust: none;
          background: GrayText;
        }
      }
    `,
  ],
})
export class NaifLedger {
  protected readonly locale = inject(LOCALE_ID);
  private readonly provided = inject(NAIF_LEDGER_TEXT);
  private readonly grid = viewChild(NaifDatagrid);

  /** The operations, in any order; the ledger shows them newest first. */
  readonly entries = input<readonly NaifLedgerEntry[]>([]);
  /** The table's accessible name ("Activity history"). */
  readonly ariaLabel = input('');
  /** Or the id of the heading that names it. */
  readonly ariaLabelledby = input('');
  /** What the rows are, in the plural, for the grid's words: "Loading activity…". */
  readonly noun = input('activity');
  /** The empty state's heading (spec §19), in its dashed history box; "No activity yet" by default. */
  readonly empty = input('');
  /** Which columns, in what order. */
  readonly columns = input<readonly NaifLedgerColumn[]>(NAIF_LEDGER_COLUMNS);
  /** Day rows: Today, Yesterday, the weekday, each with its date. */
  readonly days = input(true, { transform: booleanAttribute });
  /** The instant the days are counted from; the current time by default. */
  readonly now = input<Date | null>(null);
  /** Something is loading: the grid's line after the delay; the rows stay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** No frame of its own: inside another sheet or a layer. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** Hold the header and scroll the rows: `auto` over 20 rows. */
  readonly fixedHeader = input<boolean | 'auto'>('auto');
  /** The rows' height when the header is held. */
  readonly maxHeight = input('');
  /**
   * The table's own minimum width (the reference's 980 px): below it the
   * ledger scrolls sideways in its sheet rather than squeeze the event.
   */
  readonly minWidth = input('980px');
  /** A row's documented state, `hover`, written as `data-naif-state`. */
  readonly rowState = input<((entry: NaifLedgerEntry) => string | null | undefined) | null>(null);
  /**
   * Words for this ledger alone, over the provided ones: the shell's task
   * panel gives its column heads and state words here. What is not given
   * stays as `NAIF_LEDGER_TEXT` has it, a group's words one by one: the
   * panel cannot read the provided words, since it loads the ledger only
   * when it opens (K-29).
   */
  readonly words = input<{
    lang?: string;
    columns?: Partial<NaifLedgerText['columns']>;
    states?: Partial<NaifLedgerText['states']>;
    units?: Partial<NaifLedgerText['units']>;
  } | null>(null);

  protected readonly text = computed(() => {
    const words = this.words();
    return words ? naifLedgerText(words, this.provided) : this.provided;
  });

  /** The day changes at midnight even if nothing else does. */
  private readonly today = signal(new Date());
  private readonly day = computed(() =>
    naifLedgerDays({ locale: this.locale, now: this.now() ?? this.today() }),
  );
  protected readonly dayOf = computed(() => {
    const day = this.day();
    return (entry: NaifLedgerEntry): NaifDatagridSection => day(naifLedgerDate(entry.at));
  });

  protected readonly gridColumns = computed<NaifDatagridColumn<NaifLedgerEntry>[]>(() => {
    const t = this.text().columns;
    const all: Record<NaifLedgerColumn, NaifDatagridColumn<NaifLedgerEntry>> = {
      at: {
        key: 'at',
        label: t.at,
        mono: true,
        status: () => 'muted',
        value: (e) => naifLedgerDate(e.at),
      },
      event: { key: 'event', label: t.event, wrap: true },
      object: { key: 'object', label: t.object, mono: true },
      initiator: { key: 'initiator', label: t.initiator, mono: true, status: () => 'muted' },
      result: {
        key: 'result',
        label: t.result,
        value: (e) => e.state,
        status: (e) => (e.state === 'running' ? 'accent' : null),
      },
      duration: { key: 'duration', label: t.duration, align: 'end' },
    };
    const chosen = this.columns().map((key) => all[key]);
    // The order is by time: a ledger without its time column still keeps it, put away.
    if (!this.columns().includes('at')) chosen.push(all.at);
    return chosen;
  });
  /** Newest first, by the time column, which stays (put away) when the page leaves it out. */
  protected readonly order = computed<NaifDatagridColumnState>(() => ({
    ...NEWEST_FIRST,
    hidden: this.columns().includes('at') ? [] : ['at'],
  }));

  private readonly clock = new Intl.DateTimeFormat(this.locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  private readonly percent = new Intl.NumberFormat(this.locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  private views = new WeakMap<NaifLedgerEntry, EntryView>();
  private viewsOf: readonly NaifLedgerEntry[] | null = null;
  private viewsSaid: unknown = null;

  constructor() {
    // At the next local midnight Today becomes Yesterday.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(
        () => {
          this.today.set(new Date());
          schedule();
        },
        next.getTime() - now.getTime() + 1000,
      );
    };
    afterNextRender(() => schedule());
    inject(DestroyRef).onDestroy(() => {
      if (timer !== null) clearTimeout(timer);
    });
  }

  protected readonly idOf = (e: NaifLedgerEntry): NaifDatagridId =>
    e.id ?? `${naifLedgerDate(e.at).getTime()}\u0000${e.event}\u0000${e.object ?? ''}`;
  protected readonly nameOf = (e: NaifLedgerEntry): string => e.event;

  protected statusOf(state: NaifLedgerState): NaifStatus | NaifStatusExtra {
    return state === 'running' ? 'accent' : STATUS[state];
  }

  /**
   * What an entry's cells say, once per entry object and entries array: a
   * new array is a new reading, even of entries changed in place.
   */
  protected view(e: NaifLedgerEntry): EntryView {
    const entries = this.entries();
    const text = this.text();
    if (entries !== this.viewsOf || text !== this.viewsSaid) {
      this.views = new WeakMap();
      this.viewsOf = entries;
      this.viewsSaid = text;
    }
    const hit = this.views.get(e);
    if (hit) return hit;
    const at = naifLedgerDate(e.at);
    const valid = !Number.isNaN(at.getTime());
    const progress =
      e.state === 'running' && typeof e.progress === 'number' && Number.isFinite(e.progress)
        ? Math.max(0, Math.min(100, e.progress))
        : null;
    const word = text.states[e.state];
    const v: EntryView = {
      local: valid ? this.clock.format(at) : '—',
      iso: valid ? at.toISOString().replace(/\.\d{3}Z$/, 'Z') : '',
      words: progress === null ? word : `${word} · ${this.percent.format(progress / 100)}`,
      progress,
      duration:
        typeof e.duration === 'number' ? naifDuration(e.duration, this.locale, text.units) : [],
    };
    this.views.set(e, v);
    return v;
  }

  /**
   * The grid's own scroll element, for a page that focuses, restores or reads it.
   * @internal
   */
  get scrollElement(): HTMLElement | undefined {
    return this.grid()?.scrollElement;
  }
}
