import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { NaifDatagridColumn } from '@akcelik/naif/datagrid';
import { NaifProblem, NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifChartClip, NaifChartFrame } from './chart-frame';
import { NaifChartState } from './chart-state';
import { ChartFormat, chartGridTone } from './chart-format';
import { NaifChartStatus, NaifChartTime } from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';

/** One bar of a ranking: a name and its percentage; `id` when names repeat. */
export interface NaifBarItem {
  id?: string;
  name: string;
  value: number | null;
}

/** A bar as drawn. */
interface Bar {
  key: string;
  name: string;
  value: number | null;
  text: string;
  unit: string;
  width: number;
  over: boolean;
}

/**
 * A ranked comparison (spec §20): HTML rows, not SVG — the name in mono, an
 * 8 px bar, the value — sorted by value, highest first.
 *
 *   <naif-bar-ranking title="CSV utilization" context="all clusters" noun="volumes"
 *       [items]="csvs" [limit]="80" />
 *
 * - Rows on a grid `minmax(0, 190px) 1fr 48px`, 32 px high; the bar's track
 *   `line-divider`, its fill `text-secondary`. Only a bar past the limit
 *   takes `status-watch` (`status-critical` with `limitStatus="critical"`), and
 *   its value with it — colour and words together.
 * - The limit is policy data (§9): a 1px dashed `text-tertiary` line through
 *   every row, "limit 80%" in the band.
 * - Values are percentages, 0–100 fixed, right-aligned and tabular; the `%`
 *   is its own quieter span. A value above zero is never thinner than 2 px.
 * - Stale (`stale` with `asOf`): the bars are dashed outlines, the values
 *   grey, the band "Stale · as of …" — never healthy, never a breach.
 * - The rows together are `role="img"` named by a summary sentence; they
 *   take the focus, and ↑ ↓ (or ← →, Home, End) move along them, each said
 *   politely with its place. "View as table" shows them as a datagrid.
 *
 * States (spec §19): `loading`, "No data in this range.", or anything
 * projected with `naifChartState`, in place of the rows; the frame and band
 * stay.
 */
@Component({
  selector: 'naif-bar-ranking',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifChartFrame, NaifChartClip, NaifEmptyState],
  template: `<naif-chart-frame
    [title]="title()"
    [level]="level()"
    [context]="context()"
    [flush]="flush()"
    [loading]="loading()"
    [hasData]="bars().length > 0"
    [asOf]="old() ? (asOf() ?? problem()?.asOf ?? null) : null"
    [stale]="old()"
    [retryable]="failed() && (problem()?.retryable ?? true) && retryHeard()"
    (retry)="retried.next()"
    [(table)]="table"
    [tableLabel]="tableLabel()"
    [noun]="noun()"
    [columns]="columns()"
    [rows]="bars()"
    [rowId]="rowId"
    [rowStatus]="rowStatus"
  >
    @if (limitAt() !== null) {
      <span naifChartBand class="naif-chart__note">{{ text.limit(limitText()) }}</span>
    }
    <div class="naif-bar-ranking__figure">
      @if (instead(); as why) {
        <div class="naif-bar-ranking__instead">
          @if (why === 'state') {
            <ng-content select="[naifChartState]" />
          } @else if (why === 'error') {
            @let p = problem()!;
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="error"
              [noun]="noun()"
              [description]="p.description ?? ''"
              [source]="p.source ?? ''"
              [errorKind]="p.errorKind ?? ''"
              [requestId]="p.requestId ?? ''"
              [retryable]="(p.retryable ?? true) && retryHeard()"
              [live]="false"
              (retry)="retried.next()"
            />
          } @else if (why === 'empty') {
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="empty"
              icon="chart"
              [title]="text.noData"
              [line]="false"
            />
          } @else {
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="loading"
              [title]="text.loading"
              [line]="false"
            />
          }
        </div>
      } @else {
        <div
          class="naif-bar-ranking__rows"
          role="img"
          tabindex="0"
          [attr.aria-label]="label()"
          (keydown)="onKeydown($event)"
          (blur)="onBlur()"
        >
          @for (b of bars(); track b.key) {
            <div
              class="naif-bar-ranking__row"
              [class.naif-bar-ranking__row--active]="b.key === active()"
            >
              <span class="naif-bar-ranking__name" naifChartClip>{{ b.name }}</span>
              <span class="naif-bar-ranking__track">
                <span
                  class="naif-bar-ranking__fill"
                  [class.naif-bar-ranking__fill--some]="b.width > 0"
                  [class.naif-bar-ranking__fill--accent]="b.over && limitStatus() === 'accent'"
                  [class.naif-bar-ranking__fill--success]="b.over && limitStatus() === 'success'"
                  [class.naif-bar-ranking__fill--warning]="b.over && limitStatus() === 'warning'"
                  [class.naif-bar-ranking__fill--critical]="b.over && limitStatus() === 'critical'"
                  [class.naif-bar-ranking__fill--stale]="old()"
                  [style.width.%]="b.width"
                ></span>
                @if (limitAt() !== null) {
                  <span
                    class="naif-bar-ranking__limit"
                    [style.inset-inline-start.%]="limitAt()"
                  ></span>
                }
              </span>
              <span
                class="naif-bar-ranking__value"
                [class.naif-bar-ranking__value--accent]="b.over && limitStatus() === 'accent'"
                [class.naif-bar-ranking__value--success]="b.over && limitStatus() === 'success'"
                [class.naif-bar-ranking__value--warning]="b.over && limitStatus() === 'warning'"
                [class.naif-bar-ranking__value--critical]="b.over && limitStatus() === 'critical'"
                [class.naif-bar-ranking__value--stale]="old()"
                dir="ltr"
                >{{ b.text }}<span class="naif-chart__unit">{{ b.unit }}</span></span
              >
            </div>
          }
        </div>
      }
      <div class="naif-chart__sr" aria-live="polite">{{ said() }}</div>
    </div>
  </naif-chart-frame>`,
  host: {
    class: 'naif-bar-ranking',
    // `title` is the band's heading, never the native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      .naif-bar-ranking {
        display: block;
        min-width: 0;
      }
      .naif-bar-ranking__figure {
        position: relative;
      }
      .naif-bar-ranking__rows {
        padding: 8px 0 12px;
      }
      .naif-bar-ranking__rows:focus-visible,
      .naif-bar-ranking[data-naif-state~='focus'] .naif-bar-ranking__rows {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* name mono · bar · value, 32 px a row (spec §20). */
      .naif-bar-ranking__row {
        display: grid;
        grid-template-columns: minmax(0, 190px) minmax(0, 1fr) 48px;
        align-items: center;
        column-gap: 12px;
        height: 32px;
        padding: 0 16px;
      }
      .naif-bar-ranking__row:hover,
      .naif-bar-ranking__row--active {
        background: var(--nf-surface-hover);
      }
      .naif-bar-ranking__name {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-primary);
      }
      .naif-bar-ranking__track {
        position: relative;
        height: 8px;
        background: var(--nf-line-divider);
      }
      .naif-bar-ranking__fill {
        display: block;
        max-width: 100%;
        height: 100%;
        background: var(--nf-text-secondary);
      }
      .naif-bar-ranking__fill--some {
        min-width: 2px;
      }
      .naif-bar-ranking__fill--accent {
        background: var(--nf-accent);
      }
      .naif-bar-ranking__fill--success {
        background: var(--nf-status-ok);
      }
      .naif-bar-ranking__fill--warning {
        background: var(--nf-status-watch);
      }
      .naif-bar-ranking__fill--critical {
        background: var(--nf-status-critical);
      }
      /* Stale: an outline of what was, dashed like the unknown ring (§9). */
      .naif-bar-ranking__fill--stale {
        border: 1px dashed var(--nf-text-tertiary);
        background: transparent;
      }
      /* The limit runs through every row: each row draws its own stretch,
         the full height of the row. */
      .naif-bar-ranking__limit {
        position: absolute;
        top: -12px;
        bottom: -12px;
        width: 0;
        border-inline-start: 1px dashed var(--nf-text-tertiary);
      }
      .naif-bar-ranking__value {
        font: var(--nf-type-control);
        font-weight: 600;
        text-align: end;
        white-space: nowrap;
        color: var(--nf-text-primary);
      }
      .naif-bar-ranking__value--accent {
        color: var(--nf-accent);
      }
      .naif-bar-ranking__value--success {
        color: var(--nf-status-ok);
      }
      .naif-bar-ranking__value--warning {
        color: var(--nf-status-watch);
      }
      .naif-bar-ranking__value--critical {
        color: var(--nf-status-critical);
      }
      .naif-bar-ranking__value--stale {
        color: var(--nf-text-tertiary);
      }
      .naif-bar-ranking__instead {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 128px;
        padding: 16px;
      }

      /* Forced colours: the track keeps its edge, the fill the text colour,
         a bar past the limit the highlight — and its value in words. */
      @media (forced-colors: active) {
        .naif-bar-ranking__track,
        .naif-bar-ranking__fill,
        .naif-bar-ranking__limit {
          forced-color-adjust: none;
        }
        .naif-bar-ranking__track {
          outline: 1px solid GrayText;
          background: Canvas;
        }
        .naif-bar-ranking__fill {
          background: CanvasText;
        }
        .naif-bar-ranking__fill--warning,
        .naif-bar-ranking__fill--critical {
          background: Highlight;
        }
        .naif-bar-ranking__fill--stale {
          border-color: GrayText;
          background: Canvas;
        }
        .naif-bar-ranking__limit {
          border-inline-start-color: CanvasText;
        }
        .naif-bar-ranking__row--active {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifBarRanking {
  protected readonly text = inject(NAIF_CHART_TEXT);
  private readonly format = new ChartFormat(inject(LOCALE_ID));

  /** The band's name for what is ranked ("CSV utilization"); also the summary's subject. */
  readonly title = input('');
  /** The heading level of `title`. */
  readonly level = input<NaifHeadingLevel>(3);
  /** Where from, mono after the heading ("all clusters"). */
  readonly context = input('');
  /** The bars: names and percentages, in any order — drawn highest first. */
  readonly items = input<readonly NaifBarItem[]>([]);
  /** The limit, a percentage: policy data from the API (spec §9). */
  readonly limit = input<number | null>(null);
  /** Past a `critical` limit the bar is red, past a `warning` one amber. */
  readonly limitStatus = input<NaifChartStatus>('warning');
  /** What the bars are, in the plural, for the summary and the table ("volumes"). */
  readonly noun = input('items');
  /** The summary sentence, when the page says it better. */
  readonly summary = input('');
  /** The frame is not drawn: the chart stands in a sheet of its own. */
  readonly flush = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  /** The values are old: dashed outlines, grey values, "Stale · as of" in the band. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the values were observed; said in the band while `stale`. */
  readonly asOf = input<NaifChartTime | null>(null);
  /** Two-way: the bar the keyboard is on (its `id`, else its name). */
  readonly active = model<string | null>(null);
  /** Two-way: the data shown as a table. */
  readonly table = model(false);

  /**
   * A read that failed (spec §19, review R-29): with nothing to draw the
   * error stands in the plot's place; with data on screen it is drawn
   * stale — "as of" `asOf` — and the band offers Retry. `(retry)` asks
   * again; Retry is offered only while the page listens to it.
   */
  readonly problem = input<NaifProblem | null>(null);
  protected readonly retried = new Subject<void>();
  readonly retry = outputFromObservable(this.retried);
  /** The page listens to `(retry)`; read at each check, listeners come before it. */
  protected retryHeard(): boolean {
    return this.retried.observed;
  }
  /** A refresh failed with data on screen. */
  protected readonly failed = computed(
    () => this.problem()?.kind === 'error' && this.items().length > 0,
  );
  /** Stale: said so, or a refresh failed. */
  protected readonly old = computed(() => this.stale() || this.failed());
  private readonly stateSlot = contentChild(NaifChartState);
  protected readonly said = signal('');
  protected readonly rowId = (b: Bar) => b.key;
  protected readonly rowStatus = () => (this.old() ? 'muted' : null);

  private readonly threshold = computed(() => {
    const l = this.limit();
    return typeof l === 'number' && Number.isFinite(l) ? l : null;
  });
  protected readonly limitAt = computed(() => {
    const l = this.threshold();
    return l === null ? null : Math.min(Math.max(l, 0), 100);
  });
  protected readonly limitText = computed(() => {
    const l = this.threshold();
    return l === null ? '' : this.format.limit(l, 'percent');
  });

  /** Highest first; equal values keep the order they came in, no value goes last. */
  protected readonly bars = computed<Bar[]>(() => {
    const limit = this.threshold();
    const stale = this.old();
    // A value that is not a number — null, or undefined and NaN from JSON —
    // is no value before the sort, so it goes last and the order holds.
    return this.items()
      .map((item, i) => ({
        item,
        i,
        v: typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : null,
      }))
      .sort((a, b) => {
        if (a.v === null || b.v === null) return a.v === b.v ? a.i - b.i : a.v === null ? 1 : -1;
        return b.v - a.v || a.i - b.i;
      })
      .map(({ item, v }) => {
        return {
          key: item.id ?? item.name,
          name: item.name,
          value: v,
          text: v === null ? '—' : this.format.value(v, 'percent').value,
          unit: v === null ? '' : '%',
          width: v === null ? 0 : Math.min(Math.max(v, 0), 100),
          over: !stale && v !== null && limit !== null && v > limit,
        };
      });
  });

  protected readonly instead = computed<'state' | 'error' | 'loading' | 'empty' | null>(() => {
    if (this.stateSlot()) return 'state';
    if (this.problem()?.kind === 'error' && !(this.bars().length > 0) && !this.loading())
      return 'error';
    if (this.bars().length) return null;
    return this.loading() ? 'loading' : 'empty';
  });

  protected readonly label = computed(() => {
    const given = this.summary().trim();
    if (given) return given;
    const t = this.text;
    const bars = this.bars();
    const words = [
      t.ranking(this.title(), this.context(), this.format.count(bars.length), this.noun()),
    ];
    const top = bars[0];
    if (top && top.value !== null)
      words.push(t.highest(top.name, this.format.said(top.value, 'percent')));
    if (this.threshold() !== null && !this.old()) {
      const over = bars.filter((b) => b.over).length;
      words.push(t.overLimit(over, this.format.count(over), this.limitText()));
    }
    if (this.old()) {
      const d = new Date(this.asOf() ?? this.problem()?.asOf ?? Number.NaN);
      words.push(
        Number.isNaN(d.getTime())
          ? t.staleUnknown
          : t.staleSince(this.format.moment(d.getTime(), false)),
      );
    }
    words.push(t.keys);
    return words.join(' ');
  });

  protected readonly tableLabel = computed(() =>
    [this.title(), this.context()].filter(Boolean).join(' · '),
  );

  protected readonly columns = computed<NaifDatagridColumn<Bar>[]>(() => {
    const level = chartGridTone(this.limitStatus());
    return [
      { key: 'name', label: this.text.name, mono: true, sortable: true, value: (b) => b.name },
      {
        key: 'value',
        label: this.text.value,
        numeric: true,
        sortable: true,
        value: (b) => b.value,
        format: (v) => (typeof v === 'number' ? this.format.value(v, 'percent') : null),
        status: (b) => (b.over ? level : null),
        description: (b) => (b.over ? this.text.aboveLimit : null),
      },
    ];
  });

  // ── reading ──
  protected onKeydown(event: KeyboardEvent): void {
    const bars = this.bars();
    if (!bars.length) return;
    const last = bars.length - 1;
    const at = bars.findIndex((b) => b.key === this.active());
    let i: number;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        i = at < 0 ? 0 : Math.max(0, at - 1);
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        i = at < 0 ? 0 : Math.min(last, at + 1);
        break;
      case 'Home':
        i = 0;
        break;
      case 'End':
        i = last;
        break;
      case 'Escape':
        if (this.active() === null) return;
        event.preventDefault();
        this.active.set(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    const b = bars[i];
    this.active.set(b.key);
    const value =
      b.value === null
        ? this.text.noValue
        : this.format.said(b.value, 'percent') +
          (b.over ? ` ${this.text.aboveLimit}` : this.old() ? ` ${this.text.staleValue}` : '');
    const place = this.text.position(this.format.count(i + 1), this.format.count(bars.length));
    this.said.set(this.text.point(b.name, `${value}, ${place}`));
  }

  protected onBlur(): void {
    this.active.set(null);
    this.said.set('');
  }
}
