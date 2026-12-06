import { naifCheckHostDisplay, type NaifStatus } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';

/**
 * Controls at the ribbon's end: a live indicator, a "Read now" button.
 * `naifRibbonActions` is UIStruct's name for the same slot.
 */
@Directive({ selector: '[naifStateRibbonActions], [naifRibbonActions]' })
export class NaifStateRibbonActions {}

/** Where the ribbon's words start: on the content's column, or at the window's edge. */
export type NaifStateRibbonAlign = 'content' | 'full';

/** Each status as a status mark (spec §9); neutral has none. */
const MARK: Record<NaifStatus, NaifStatus | null> = {
  neutral: null,
  accent: 'accent',
  success: 'success',
  warning: 'warning',
  critical: 'critical',
};

/**
 * A condition the whole frame is in, on one strip between the bar and the
 * body (UIStruct `strct-state-ribbon`, decision K-54): "Read-only",
 * "Maintenance", "Not current · the appliance has not answered since 15:56".
 *
 *   <naif-shell>
 *     <header naif-shell-bar product="Console">…</header>
 *     <naif-state-ribbon status="critical" state="Not current" pulse>
 *       The appliance has not answered since 15:56.
 *       <ng-container naifStateRibbonActions>
 *         <naif-live-indicator state="reconnecting" />
 *         <button naif-button size="sm">Read now</button>
 *       </ng-container>
 *     </naif-state-ribbon>
 *     …
 *   </naif-shell>
 *
 * - **Not an alert:** a condition that lasts, already being retried, with
 *   nothing to act on. It speaks at the frame's volume and stays legible
 *   the whole time it is true.
 * - **Part of the frame:** in a shell it is the row under the bar, across
 *   every column, parted from the body by the frame's line as the regions
 *   are. Its words start on the content's column (`align="content"`) and
 *   at the content's own padding, under the page's title; `full` starts
 *   them at the window's edge. `--naif-ribbon-gutter`, set on the ribbon
 *   or above it, gives that padding where the content's own differs.
 *   Outside a shell it is one plain strip with the frame's line above and
 *   below.
 * - **The status:** the band's surface, the state said by a status mark and
 *   its word (spec §9). `critical` lays the strip on the danger's quiet
 *   plate, as the sign-in page's critical band. No tint and no coloured
 *   rail: colour is state, and the mark carries it.
 * - `pulse`, a condition still being retried: the 2 px loading line runs
 *   along the strip's foot — work under way, one of Naif's three motions.
 * - **Not a live region:** a named `group`. A change of status or state is
 *   said once, politely, by a hidden line of its own; a live indicator
 *   inside keeps its own `status`.
 */
@Component({
  selector: 'naif-state-ribbon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifBadge, NaifLoadingLine],
  template: `
    <div class="naif-state-ribbon__body">
      @if (state()) {
        @if (mark(); as m) {
          <naif-badge class="naif-state-ribbon__state" [status]="m">{{ state() }}</naif-badge>
        } @else {
          <span class="naif-state-ribbon__state">{{ state() }}</span>
        }
        <span class="naif-state-ribbon__sep" aria-hidden="true"></span>
      } @else if (mark(); as m) {
        <naif-badge class="naif-state-ribbon__state" [status]="m" />
      }
      <span class="naif-state-ribbon__detail"><ng-content /></span>
      <span class="naif-state-ribbon__actions"
        ><ng-content select="[naifStateRibbonActions], [naifRibbonActions]"
      /></span>
    </div>
    @if (pulse()) {
      <naif-loading-line class="naif-state-ribbon__line" active [delayed]="false" />
    }
    <span class="naif-state-ribbon__said" aria-live="polite">{{ said() }}</span>
  `,
  host: {
    class: 'naif-state-ribbon naif-ribbon',
    role: 'group',
    '[attr.aria-label]': 'label() || words.systemState',
    '[attr.data-status]': 'statusWord()',
    '[class.naif-state-ribbon--full]': "align() === 'full'",
    // `naif-ribbon` and its tones: UIStruct's classes for the same strip
    // and its status, hooks for the apps written on it (K-69); no style
    // reads them.
    '[class.naif-ribbon--accent]': "statusWord() === 'accent'",
    '[class.naif-ribbon--success]': "statusWord() === 'success'",
    '[class.naif-ribbon--warning]': "statusWord() === 'warning'",
    '[class.naif-ribbon--critical]': "statusWord() === 'critical'",
  },
  styles: [
    `
      .naif-state-ribbon {
        position: relative;
        display: flex;
        align-items: stretch;
        min-height: var(--nf-control-m);
        border-block: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        color: var(--nf-text-primary);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-state-ribbon[data-status='critical'] {
        background: var(--nf-fill-critical-quiet);
      }
      /* In a shell: the row under the bar, which already draws the line
         above. The columns are the shell's own, so the words can start on
         the content's column, at the content's own padding. */
      .naif-shell__grid > .naif-state-ribbon {
        display: grid;
        grid-template-columns: subgrid;
        border-top: 0;
      }
      .naif-shell__grid > .naif-state-ribbon > .naif-state-ribbon__body {
        grid-column: 3;
      }
      .naif-shell__grid > .naif-state-ribbon--full > .naif-state-ribbon__body {
        grid-column: 1 / -1;
      }
      .naif-state-ribbon__body {
        display: flex;
        flex: 1 1 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        min-width: 0;
        padding: 4px var(--naif-ribbon-gutter, 16px);
      }
      .naif-shell__grid > .naif-state-ribbon > .naif-state-ribbon__body {
        padding-inline: var(--naif-ribbon-gutter, clamp(16px, 3cqi, 28px));
      }
      .naif-state-ribbon__state {
        font-weight: 600;
        white-space: nowrap;
      }
      .naif-state-ribbon__sep {
        flex: none;
        height: 12px;
        border-inline-start: 1px solid var(--nf-line-frame);
      }
      .naif-state-ribbon__detail {
        min-width: 0;
        color: var(--nf-text-secondary);
      }
      .naif-state-ribbon__detail:empty {
        display: none;
      }
      /* At the end; it keeps its place when the detail wraps. */
      .naif-state-ribbon__actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-inline-start: auto;
      }
      .naif-state-ribbon__actions:empty {
        display: none;
      }
      .naif-state-ribbon__line {
        position: absolute;
        inset-inline: 0;
        bottom: -1px;
      }
      .naif-state-ribbon__said {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .naif-state-ribbon {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifStateRibbon {
  protected readonly words = inject(NAIF_TEXT);

  /** The condition's status: the status mark, and the danger's plate when critical. */
  readonly status = input<NaifStatus | undefined>(undefined);
  /** UIStruct's name for {@link status}. */
  readonly tone = input<NaifStatus | undefined>(undefined);
  protected readonly statusWord = computed<NaifStatus>(
    () => this.status() ?? this.tone() ?? 'neutral',
  );
  /**
   * The short headline: "Not current", "Read-only", "Maintenance". A word or
   * two: it is read at arm's length, and said when the state changes.
   */
  readonly state = input('');
  /** The condition is still being retried: the loading line runs along the foot. */
  readonly pulse = input(false, { transform: booleanAttribute });
  /** `content` starts the words on the content's column; `full` at the window's edge. */
  readonly align = input<NaifStateRibbonAlign>('content');
  /** The group's name; empty, the words' "System state". */
  readonly label = input('');
  /** Say a change of state or status, politely. */
  readonly announce = input(true, { transform: booleanAttribute });

  protected readonly mark = computed(() => MARK[this.statusWord()]);

  /** What the hidden line says: the state, once per change, in the browser. */
  protected readonly said = signal('');
  private readonly drawn = signal(false);
  private last = '';

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      this.drawn.set(true);
      // Dev only (UIStruct's check): a display set on the ribbon breaks it.
      // In the shell's grid it is a row of that grid.
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostDisplay(
          host,
          'naif-state-ribbon',
          host.parentElement?.classList.contains('naif-shell__grid') ? 'grid' : 'flex',
        );
    });
    effect(() => {
      const message = this.state().trim();
      const key = `${this.statusWord()}|${message}`;
      if (!this.drawn() || !this.announce() || !message || key === this.last) return;
      this.last = key;
      // The same words in a new status are said again: the line empties first.
      this.said.set('');
      queueMicrotask(() => this.said.set(message));
    });
  }
}
