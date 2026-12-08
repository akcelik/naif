import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { ɵnaifHeard as naifHeard } from '@akcelik/naif/core';
import { NaifButton } from '@akcelik/naif/button';
import {
  NaifDatagrid,
  NaifDatagridColumn,
  NaifDatagridId,
  NaifDatagridStatus,
} from '@akcelik/naif/datagrid';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifBadge } from '@akcelik/naif/badge';
import { NAIF_TOOLTIP_STYLES, NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifChartTime, naifChartTime } from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';

/**
 * A word that may be cut short (a long CSV name in a 190 px column): when it
 * is, the whole of it is in the Naif tooltip (K-16); when it is not, nothing.
 */
@Directive({
  selector: '[naifChartClip]',
  host: { class: 'naif-chart__clip' },
})
export class NaifChartClip {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tip = inject(NaifTooltips).attach(el, () =>
      el.scrollWidth > el.clientWidth ? el.textContent?.trim() : '',
    );
    inject(DestroyRef).onDestroy(() => tip.detach());
  }
}

/** The styles every chart shares: the frame, the band, the state, the scrub's tooltip. */
const NAIF_CHART_STYLES = `
  /* A chart is a data surface (spec §6): a sheet lifted by its shadow, a band head
     naming what it shows, the drawing under it. */
  .naif-chart-frame {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border: 1px solid transparent;
    box-shadow: var(--nf-sheet-shadow);
    background: var(--nf-surface-sheet);
    color: var(--nf-text-primary);
  }
  .naif-chart-frame--flush {
    border: 0;
    box-shadow: none;
  }
  .naif-chart__band {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    min-height: 40px;
    padding-block: 4px;
    padding-inline: 16px 12px;
    border-bottom: 1px solid var(--nf-line-frame);
    background: var(--nf-surface-band);
  }
  .naif-chart__title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
    min-width: 0;
  }
  /* The name of what is drawn: a LABEL in the primary ink, a real heading. */
  .naif-chart__heading {
    margin: 0;
    font: var(--nf-type-label);
    letter-spacing: var(--nf-type-label-tracking);
    text-transform: uppercase;
    color: var(--nf-text-primary);
  }
  .naif-chart__context {
    font: var(--nf-type-small);
    font-family: var(--nf-font-mono);
    color: var(--nf-text-tertiary);
  }
  .naif-chart__aside {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 6px 12px;
    margin-inline-start: auto;
  }
  .naif-chart__note {
    font: var(--nf-type-small);
    letter-spacing: var(--nf-type-small-tracking);
    color: var(--nf-text-tertiary);
  }
  .naif-chart__note:empty {
    display: none;
  }
  .naif-chart__body {
    position: relative;
    min-width: 0;
  }
  /* The loading line lies on the band's lower edge and takes no room
     (spec §19, K-18): nothing under it moves. */
  /* Over the drawing, taking no room (K-20): two classes, so the line's own
     position: relative never wins by load order. */
  .naif-loading-line.naif-chart__loading {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 1;
  }

  /* In place of the drawing: the state component, or the chart's own
     sentence, 13 text-tertiary, in the middle of where the lines would be. */
  .naif-chart__instead {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .naif-chart__state {
    max-width: 100%;
  }

  .naif-chart__clip {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .naif-chart__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* The value in the unit's quieter span (spec §5): 400, tertiary. */
  .naif-chart__unit {
    font-weight: 400;
    color: var(--nf-text-tertiary);
  }

  @media (forced-colors: active) {
    .naif-chart-frame,
    .naif-chart__band {
      border-color: CanvasText;
    }
  }
`;

/** The heading levels a band may take. */
const LEVELS: readonly NaifHeadingLevel[] = [2, 3, 4, 5, 6];

/**
 * The frame every chart stands in (spec §20, §19): the sheet, the band head
 * — heading, context, the chart's own band controls, "View as table" — the
 * loading line on the band's edge, and the body: the drawing, or the same
 * data as a datagrid. The charts build it; it is not used alone.
 *
 * "View as table" shows the data in place, in the same sheet under the same
 * band (the range control keeps working on it), 20 rows a page, newest
 * first; the button then reads "View as chart" and keeps the focus.
 */
@Component({
  selector: 'naif-chart-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifDatagrid, NaifLoadingLine, NaifBadge],
  template: `<div class="naif-chart__band">
      <div class="naif-chart__title">
        @switch (shownLevel()) {
          @case (2) {
            <h2 class="naif-chart__heading" [attr.lang]="text.lang">{{ title() }}</h2>
          }
          @case (4) {
            <h4 class="naif-chart__heading" [attr.lang]="text.lang">{{ title() }}</h4>
          }
          @case (5) {
            <h5 class="naif-chart__heading" [attr.lang]="text.lang">{{ title() }}</h5>
          }
          @case (6) {
            <h6 class="naif-chart__heading" [attr.lang]="text.lang">{{ title() }}</h6>
          }
          @default {
            <h3 class="naif-chart__heading" [attr.lang]="text.lang">{{ title() }}</h3>
          }
        }
        @if (context()) {
          <span class="naif-chart__context">{{ context() }}</span>
        }
      </div>
      <div class="naif-chart__aside">
        <span class="naif-chart__note" aria-live="polite">{{
          loading() && hasData() ? text.refreshing : ''
        }}</span>
        @if (asOfDate(); as at) {
          <naif-badge status="unknown" stale [asOf]="at">{{ text.stale }}</naif-badge>
        } @else if (stale()) {
          <naif-badge status="unknown">{{ text.stale }}</naif-badge>
        }
        @if (retryable() && heard.observed) {
          <button naif-button variant="flat" size="sm" icon="refresh" (click)="retry.emit()">
            {{ text.retry }}
          </button>
        }
        <ng-content select="[naifChartBand]" />
        <button
          naif-button
          variant="flat"
          size="sm"
          class="naif-chart__view"
          [attr.aria-controls]="bodyId"
          (click)="table.set(!table())"
        >
          {{ table() ? text.viewAsChart : text.viewAsTable }}
        </button>
      </div>
    </div>
    <div class="naif-chart__body" [id]="bodyId">
      <naif-loading-line
        class="naif-chart__loading"
        [active]="loading()"
        [label]="hasData() ? text.refreshingLine : text.loadingLine"
      />
      @if (table()) {
        <naif-datagrid
          class="naif-chart__table"
          [ariaLabel]="tableLabel()"
          [noun]="noun()"
          [columns]="columns()"
          [rows]="rows()"
          [rowId]="rowId()"
          [rowStatus]="rowStatus()"
          [paging]="{ pageSize: pageSize }"
          flush
          [loading]="loading()"
        />
      } @else {
        <ng-content />
      }
    </div>`,
  host: {
    class: 'naif-chart-frame',
    '[class.naif-chart-frame--flush]': 'flush()',
    // `title` is the band's heading, never the native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [NAIF_CHART_STYLES, NAIF_TOOLTIP_STYLES],
})
export class NaifChartFrame {
  private static next = 0;
  protected readonly text = inject(NAIF_CHART_TEXT);
  protected readonly bodyId = `naif-chart-${NaifChartFrame.next++}`;
  /**
   * The table's rows a page: a day in 5 min buckets is 289 rows, twelve
   * hosts 25 columns — paged, it opens at once.
   */
  protected readonly pageSize = 20;

  /** The band's name for what is drawn. */
  readonly title = input('');
  /** The heading level of `title`. */
  readonly level = input<NaifHeadingLevel>(3);
  readonly context = input('');
  /** The frame is not drawn: the chart stands in a sheet of its own. */
  readonly flush = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly hasData = input(false, { transform: booleanAttribute });
  /** Set when the data is stale: the band says "Stale · as of …". */
  readonly asOf = input<NaifChartTime | null | undefined>(null);
  /** The data is stale and its time is not known: the band says "Stale". */
  readonly stale = input(false, { transform: booleanAttribute });
  /** Two-way: the data shown as a table. */
  readonly table = model(false);
  /**
   * A refresh failed with data on screen: a quiet Retry in the band, drawn
   * only while someone listens to `(retry)`.
   */
  readonly retryable = input(false, { transform: booleanAttribute });
  readonly retry = output<void>();
  protected readonly heard = naifHeard(this.retry);
  readonly tableLabel = input('');
  readonly noun = input('points');
  // The rows are the chart's own; their type is not the frame's concern.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  readonly columns = input<readonly NaifDatagridColumn<any>[]>([]);
  readonly rows = input<readonly any[]>([]);
  /** The table's row identity, as the datagrid's `rowId`. */
  readonly rowId = input<(row: any) => NaifDatagridId>((row) => row.id);
  readonly rowStatus = input<((row: any) => NaifDatagridStatus | null | undefined) | null>(null);
  /* eslint-enable @typescript-eslint/no-explicit-any */

  protected readonly asOfDate = computed(() => {
    const t = naifChartTime(this.asOf());
    return Number.isFinite(t) ? new Date(t) : null;
  });

  protected readonly shownLevel = computed(() =>
    LEVELS.includes(this.level()) ? this.level() : 3,
  );
}
