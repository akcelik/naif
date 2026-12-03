import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  type InputSignal,
} from '@angular/core';
import { ɵnaifLinkParts as naifLinkParts } from '@akcelik/naif/core';
import { naifMoment } from '@akcelik/naif/text';
import { NaifCrumb } from '@akcelik/naif/breadcrumb';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine, naifDelayed } from '@akcelik/naif/loading';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NAIF_STATE_TEXT } from './state-text';

/** The nine states of data that is not simply there (spec §19). */
export type NaifStateKind =
  | 'empty'
  | 'no-match'
  | 'loading'
  | 'refreshing'
  | 'partial'
  | 'error'
  | 'stale'
  | 'forbidden'
  | 'not-found';

/**
 * A read that failed, or answered only in part (spec §19): what a holder of
 * data — a datagrid, a chart — says in the data's own place (review R-29).
 *
 * - `error`, nothing on screen: the error state stands where the data would,
 *   with Retry. Data on screen (a refresh failed): it stays, drawn stale —
 *   grey, "as of" `asOf`, never green — under a line with Retry now.
 * - `partial`: some sources did not answer; what came stays live under a
 *   watch line naming the source and since when.
 */
export interface NaifProblem {
  kind: 'error' | 'partial';
  /** What happened and what it affects, in the app's words. */
  sentence?: string;
  /** The source that failed: "HV-DC2-N05". */
  source?: string;
  /** For the code box: the kind of error, the request id. */
  errorKind?: string;
  requestId?: string;
  /** Retry can help; false hides it. True by default. */
  retryable?: boolean;
  /** `partial`: since when the source has not answered. */
  since?: Date | string | number | null;
  /** `error` with data on screen: when the data shown was last good. */
  asOf?: Date | string | number | null;
}

/** The level of the state's heading; `null` writes it as a paragraph. */
export type NaifStateHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A piece of a sentence: plain words, a source (mono) or a time (`<time>`). */
interface Part {
  text: string;
  kind: 'words' | 'source' | 'time';
}

/** A time as shown: HH:mm in the user's time zone, and the ISO 8601 instant in UTC. */
interface Moment {
  local: string;
  iso: string;
}

/**
 * A sentence cut round the source and the time it names, so each can be set
 * apart; the words are the app's, in its own order. Each mark is found once.
 */
function partsOf(sentence: string, marks: readonly { text: string; kind: Part['kind'] }[]): Part[] {
  const out: Part[] = [];
  const pending = marks.filter((m) => m.text);
  let rest = sentence;
  while (rest) {
    let best: { at: number; mark: (typeof pending)[number] } | null = null;
    for (const mark of pending) {
      const at = rest.indexOf(mark.text);
      if (at >= 0 && (!best || at < best.at)) best = { at, mark };
    }
    if (!best) {
      out.push({ text: rest, kind: 'words' });
      break;
    }
    if (best.at > 0) out.push({ text: rest.slice(0, best.at), kind: 'words' });
    out.push({ text: best.mark.text, kind: best.mark.kind });
    rest = rest.slice(best.at + best.mark.text.length);
    pending.splice(pending.indexOf(best.mark), 1);
  }
  return out;
}

/** The first line of a value: a stack trace given by mistake is cut at its first line (spec §19). */
function firstLine(value: string): string {
  return value.split(/\r?\n/, 1)[0].trim();
}

/**
 * Data that is not simply there (spec §19), said in the content's own place:
 * the sheet's frame, its band and the table's head row never go away, the
 * user always knows where they are. One component for the datagrid, the
 * tree, a list of cards and a chart. No spinner, no skeleton, no
 * illustration.
 *
 *   <naif-state state="empty" noun="virtual machines" icon="vm"
 *               sentence="VMs appear here when hosts in DC2.TnD.CL.01 report them.">
 *     <button naif-button variant="primary" icon="plus">Create VM</button>
 *     <button naif-button variant="quiet">Import from vSphere</button>
 *   </naif-state>
 *   <naif-state state="no-match" noun="VMs" query="zzz" filter="Running" (clear)="clear()" />
 *   <naif-state [state]="state()" noun="virtual machines" />        loading, then error …
 *   <naif-state state="error" noun="virtual machines" source="HV-DC2-N05"
 *               errorKind="WinRM timeout" requestId="01JE2XQ7M4R9" (retry)="load()"
 *               sentence="HV-DC2-N05 did not answer within 30 s. …" />
 *
 * - `empty`: a 48 px dashed glyph box, the heading, one sentence, at most two
 *   buttons (primary + quiet, projected), centred. When the user may not act,
 *   `whoCan` says who can, in place of the buttons.
 * - `no-match`: one line, "No VMs match “zzz” in Running." and a quiet
 *   Clear filter (`clear`); no glyph. The query is text, never markup.
 * - `loading`: the 2 px loading line on the place's upper edge (the band's
 *   lower edge) and "Loading virtual machines…" — nothing at all for a load
 *   shorter than `--nf-delay-loading` (400 ms).
 * - `refreshing`: the same line only, taking no room: the content stays and
 *   does not move. "Refreshing…" (`NAIF_STATE_TEXT.refreshing`) is the band's
 *   word — `naif-sheet`'s `note`, the datagrid's footer.
 * - `partial`, `stale`: a line above the data that stays — a `status-watch`
 *   warning, which source and since when; the dashed ring of the unknown and
 *   "as of" — with a quiet Retry now (`retry`). The stale values themselves
 *   are drawn quiet by their own components (`naif-status [stale]`, a muted
 *   row): stale never looks green.
 * - `error`: a red dot and the heading in `status-critical`, what happened
 *   and what it affects, a mono code box (kind · source · request id,
 *   selectable), Retry and Copy details. One line each: never a stack trace.
 * - `forbidden`, `not-found`: centred like empty — "You don’t have access to
 *   DC2.TnD.CL.01" and the role it needs; "SQL-PRD-01 no longer exists", the
 *   last known place and a link back to the parent (`parent`).
 *
 * The words answer three questions (spec §19): what happened, what it
 * affects, what can be done now; technical detail goes in the code box, not
 * in the sentence. Its own words come from `NAIF_STATE_TEXT`
 * (`provideNaifStateText()`); `heading` replaces the main words of any state.
 *
 * It fills the place it is given, as wide as its holder: a body under a
 * table's head, a tree panel, a chart's plot area (in a flex column, or
 * given a height, a centred state fills it and stands in its middle), a card
 * grid (it spans the row). The one-line states keep 16 px from the sides,
 * the sheet's inset; on the ground (a card grid) they keep none — a holder
 * may set `--naif-state-inset`. Changes are said politely (`aria-live`);
 * `live` false inside a holder that is a live region already.
 */
@Component({
  selector: 'naif-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, RouterLink, NaifButton, NaifIcon, NaifLoadingLine, NaifTooltip],
  template: `<ng-template #projectedTpl><ng-content /></ng-template>
    <ng-template #titleTpl>
      @if (state() === 'error') {
        <span class="naif-state__dot" aria-hidden="true"></span>
      }
      {{ main() }}
    </ng-template>
    <ng-template #headingTpl>
      @switch (headingLevel()) {
        @case (1) {
          <h1 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h1>
        }
        @case (2) {
          <h2 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h2>
        }
        @case (3) {
          <h3 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h3>
        }
        @case (4) {
          <h4 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h4>
        }
        @case (5) {
          <h5 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h5>
        }
        @case (6) {
          <h6 class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></h6>
        }
        @default {
          <p class="naif-state__heading"><ng-container [ngTemplateOutlet]="titleTpl" /></p>
        }
      }
    </ng-template>
    @switch (state()) {
      @case ('loading') {
        @if (line()) {
          <naif-loading-line
            class="naif-state__line"
            [active]="shown()"
            [delayed]="false"
            [label]="lineLabel()"
          />
        }
        @if (shown()) {
          <p class="naif-state__words">{{ main() }}</p>
        }
      }
      @case ('refreshing') {
        @if (line()) {
          <naif-loading-line
            class="naif-state__line"
            [active]="shown()"
            [delayed]="false"
            [label]="lineLabel()"
          />
        }
      }
      @case ('no-match') {
        <p class="naif-state__row">
          @if (heading()) {
            <span>{{ heading() }}</span>
          } @else {
            <span
              >{{ noMatch().head }}<b class="naif-state__query">{{ noMatch().query }}</b
              >{{ noMatch().tail }}</span
            >
          }
          <button naif-button variant="quiet" size="s" (click)="clear.emit()">
            {{ text.clearFilter }}
          </button>
        </p>
      }
      @case ('partial') {
        <naif-icon class="naif-state__warn" name="warning" [size]="14" />
        <ng-container [ngTemplateOutlet]="saidTpl" />
      }
      @case ('stale') {
        <span class="naif-state__ring" aria-hidden="true"></span>
        <ng-container [ngTemplateOutlet]="saidTpl" />
      }
      @case ('error') {
        <ng-container [ngTemplateOutlet]="headingTpl" />
        @if (sentence()) {
          <p class="naif-state__sentence">{{ sentence() }}</p>
        }
        @if (code()) {
          <p class="naif-state__code">{{ code() }}</p>
        }
        <div class="naif-state__actions">
          @if (retryable()) {
            <button naif-button icon="refresh" (click)="retry.emit()">{{ text.retry }}</button>
          }
          @if (code()) {
            <button
              naif-button
              variant="quiet"
              [icon]="copied() ? 'check' : 'copy'"
              (click)="copyDetails()"
              (blur)="copied.set(false)"
              (mouseleave)="copied.set(false)"
            >
              {{ text.copyDetails }}
            </button>
            <span class="naif-state__sr" aria-live="polite">{{ copied() ? text.copied : '' }}</span>
          }
          <ng-container [ngTemplateOutlet]="projectedTpl" />
        </div>
      }
      @default {
        <span class="naif-state__box" aria-hidden="true"
          ><naif-icon [name]="glyph()" [size]="20" weight="glyph"
        /></span>
        <ng-container [ngTemplateOutlet]="headingTpl" />
        @if (state() === 'forbidden' && requiredRole()) {
          <p class="naif-state__sentence">{{ text.forbiddenRole(requiredRole()) }}</p>
        }
        @if (state() === 'not-found' && lastKnown()) {
          <p class="naif-state__sentence">{{ text.lastKnown(lastKnown()) }}</p>
        }
        @if (sentence()) {
          <p class="naif-state__sentence">{{ sentence() }}</p>
        }
        @if (whoCan()) {
          <p class="naif-state__sentence naif-state__who">{{ whoCan() }}</p>
        } @else {
          <div class="naif-state__actions">
            @if (state() === 'not-found' && parent(); as p) {
              @if (p.link !== undefined) {
                @let to = parentLink()!;
                <a
                  naif-button
                  class="naif-state__back"
                  variant="quiet"
                  icon="arrow-l"
                  [routerLink]="to.commands"
                  [queryParams]="to.queryParams"
                  [fragment]="to.fragment"
                  >{{ text.backTo(p.label) }}</a
                >
              } @else if (p.href !== undefined) {
                <a
                  naif-button
                  class="naif-state__back"
                  variant="quiet"
                  icon="arrow-l"
                  [attr.href]="p.href"
                  >{{ text.backTo(p.label) }}</a
                >
              }
            }
            <ng-container [ngTemplateOutlet]="projectedTpl" />
          </div>
        }
      }
    }
    <ng-template #saidTpl>
      <p class="naif-state__said">
        @for (part of said(); track $index) {
          @if (part.kind === 'time') {
            <time [attr.datetime]="moment()?.iso" [naifTooltip]="moment()?.iso">{{
              part.text
            }}</time>
          } @else {
            <span [class.naif-state__source]="part.kind === 'source'">{{ part.text }}</span>
          }
        }
        @if (sentence()) {
          <span>{{ ' ' + sentence() }}</span>
        }
      </p>
      <span class="naif-state__actions">
        @if (retryable()) {
          <button naif-button variant="quiet" size="s" (click)="retry.emit()">
            {{ text.retryNow }}
          </button>
        }
        <ng-container [ngTemplateOutlet]="projectedTpl" />
      </span>
    </ng-template>`,
  host: {
    class: 'naif-state',
    '[class.naif-state--centred]':
      "state() === 'empty' || state() === 'forbidden' || state() === 'not-found'",
    '[class.naif-state--no-match]': "state() === 'no-match'",
    '[class.naif-state--loading]': "state() === 'loading'",
    '[class.naif-state--refreshing]': "state() === 'refreshing'",
    '[class.naif-state--line]': "state() === 'partial' || state() === 'stale'",
    '[class.naif-state--partial]': "state() === 'partial'",
    '[class.naif-state--stale]': "state() === 'stale'",
    '[class.naif-state--error]': "state() === 'error'",
    '[class.naif-state--waiting]': '!shown()',
    '[attr.data-naif-kind]': 'state()',
    '[attr.aria-live]': "live() ? 'polite' : null",
  },
  styles: [
    `
      /* The state stands in the content's own place, as wide as its holder;
         long names break rather than push the place wider. */
      .naif-state {
        position: relative;
        display: block;
        box-sizing: border-box;
        min-width: 0;
        max-width: 100%;
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-state__sr {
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
      .naif-state__heading {
        margin: 0;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        color: var(--nf-text-primary);
      }
      .naif-state__sentence {
        max-width: 40ch;
        margin: 6px 0 0;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-state__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      /* Right to left, the way back points right. */
      .naif-state__back .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-state__actions:empty {
        display: none;
      }

      /* Empty, forbidden, not found: centred in the place, 40 24 of air. The
         dashed glyph box says "not here": 48 px, a 20 px glyph, 1 px dashed. */
      .naif-state--centred {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 24px;
        text-align: center;
      }
      .naif-state__box {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: var(--nf-glyph-tile-l);
        height: var(--nf-glyph-tile-l);
        margin-bottom: 14px;
        border: 1px dashed var(--nf-line-dashed);
        color: var(--nf-text-secondary);
      }
      .naif-state--centred .naif-state__actions {
        justify-content: center;
        margin-top: 16px;
      }
      /* Who can act stands where the buttons would. */
      .naif-state--centred .naif-state__who {
        margin-top: 16px;
      }

      /* No match: one line under the head row, the query apart, a quiet
         Clear filter; no glyph. */
      .naif-state__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 10px;
        margin: 0;
        padding: 14px var(--naif-state-inset, 16px);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-state__query {
        font-weight: 600;
        color: var(--nf-text-primary);
      }

      /* Loading: the line on the place's upper edge — the band's lower edge
         — taking no room; the words under it, quiet. Refreshing: the line
         alone, and the place keeps no height: the content does not move. */
      .naif-state > .naif-loading-line {
        position: absolute;
        top: 0;
        right: 0;
        left: 0;
        z-index: 1;
      }
      .naif-state__words {
        margin: 0;
        padding: 14px var(--naif-state-inset, 16px);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-state--refreshing {
        height: 0;
      }

      /* Partial and stale: a line above the data that stays, on the row's
         line. Partial is a watch: the warning in its colour; stale is the
         unknown: the dashed ring (spec §9). */
      .naif-state--line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 10px;
        min-height: 44px;
        padding: 8px var(--naif-state-inset, 16px);
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
      }
      .naif-state > .naif-state__warn {
        flex: none;
        color: var(--nf-status-watch);
      }
      .naif-state__ring {
        flex: none;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border: 1px dashed var(--nf-text-tertiary);
        border-radius: 50%;
      }
      .naif-state__said {
        flex: 1 1 24ch;
        min-width: 0;
        margin: 0;
      }
      .naif-state__source {
        font: var(--nf-type-mono);
      }
      .naif-state--stale .naif-state__said time {
        color: var(--nf-text-tertiary);
      }

      /* Error: a report, left-aligned — the red dot and the heading in the
         critical ink, what happened and what it affects, the code box on
         the ground's tone (mono, selectable), Retry and Copy details. */
      .naif-state--error {
        padding: 24px;
      }
      .naif-state--error .naif-state__heading {
        color: var(--nf-status-critical);
      }
      .naif-state__dot {
        display: inline-block;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 8px;
        border-radius: 50%;
        background: var(--nf-status-critical);
        vertical-align: 2px;
      }
      .naif-state--error .naif-state__sentence {
        max-width: 72ch;
        margin-top: 8px;
      }
      .naif-state__code {
        margin: 12px 0 0;
        padding: 8px 10px;
        border: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-ground);
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-state--error .naif-state__actions {
        margin-top: 14px;
      }

      /* Forced colours: the dot keeps its shape in the text colour; the
         boxes and the ring are borders and stay. */
      @media (forced-colors: active) {
        .naif-state__dot {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-state__box,
        .naif-state__ring,
        .naif-state__code {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifState {
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = inject(NAIF_STATE_TEXT);

  /** Which state the place is in. */
  readonly state = input<NaifStateKind>('empty');
  /** What the place holds, in the plural: "Loading virtual machines…", "No VMs match …". */
  readonly noun = input('items');
  /** The main words, in place of the state's own: the heading, or the line. */
  readonly heading = input('');
  /** The heading's level (`h1`–`h6`); a paragraph by default, inside a place already named. */
  readonly headingLevel = input<NaifStateHeadingLevel | null>(null);
  /** One sentence more: what it affects, what can be done now. */
  readonly sentence = input('');
  /** The glyph in the dashed box (empty, forbidden, not found). */
  readonly icon: InputSignal<NaifIconKey | null> = input<NaifIconKey | null>(null);

  // ── no match ──
  /** The search text that found nothing; said as text, never markup. */
  readonly query = input('');
  /** The chosen filter's words, unless it filters nothing ("Running"). */
  readonly filter = input<string | null>(null);

  // ── partial, stale, error ──
  /** The source that did not answer ("HV-DC2-N05"). */
  readonly source = input('');
  /** Partial: since when it has not answered (a Date or an ISO 8601 string). */
  readonly since = input<Date | string | number | null>(null);
  /** Stale: when the data was last observed (a Date or an ISO 8601 string). */
  readonly asOf = input<Date | string | number | null>(null);
  /** Error: what kind of failure ("WinRM timeout"), for the code box. */
  readonly errorKind = input('');
  /** Error: the request's id, for the code box. */
  readonly requestId = input('');
  /** Partial, stale, error: offer Retry (`retry`). */
  readonly retryable = input(true, { transform: booleanAttribute });

  // ── forbidden, not found ──
  /** The object the user cannot see, or that is gone ("DC2.TnD.CL.01"). */
  readonly object = input('');
  /** Forbidden: the role it needs ("Compute Operator"). */
  readonly requiredRole = input('');
  /** Not found: where it was last ("DC2.TnD.CL.01, on HV-DC2-N03"). */
  readonly lastKnown = input('');
  /** Not found: the parent to go back to — a router link or an href. */
  readonly parent = input<NaifCrumb | null>(null);
  /** The parent's router link split for `routerLink`: its query and fragment kept (R-34). */
  protected readonly parentLink = computed(() => {
    const p = this.parent();
    return p?.link === undefined ? null : naifLinkParts(p.link, p.queryParams, p.fragment);
  });
  /** Empty, when the user may not act: who can, said in place of the buttons. */
  readonly whoCan = input('');

  // ── the place ──
  /** Loading: wait `--nf-delay-loading` before showing anything (the default). */
  readonly delayed = input(true, { transform: booleanAttribute });
  /** Loading, refreshing: draw the line; false when the holder draws it on its band's edge. */
  readonly line = input(true, { transform: booleanAttribute });
  /** Say changes politely (`aria-live`); false inside a holder that is a live region. */
  readonly live = input(true, { transform: booleanAttribute });

  /** No match: Clear filter was pressed. */
  readonly clear = output<void>();
  /** Partial, stale, error: Retry was pressed. */
  readonly retry = output<void>();

  protected readonly copied = signal(false);

  private readonly late = naifDelayed(
    () => this.state() === 'loading' || this.state() === 'refreshing',
  );
  /**
   * Loading or refreshing is on screen; any other state always is.
   * @internal
   */
  readonly shown = computed(() => {
    const busy = this.state() === 'loading' || this.state() === 'refreshing';
    return !busy || !this.delayed() || this.late();
  });

  /** The time the state names: since (partial) or as of (stale); its day too when not today (R-40). */
  protected readonly moment = computed<Moment | null>(() =>
    naifMoment(this.state() === 'stale' ? this.asOf() : this.since(), this.locale),
  );

  /** The state's main words: the page's `heading`, else its own. */
  protected readonly main = computed(() => {
    const own = this.heading();
    if (own) return own;
    const t = this.text;
    const noun = this.noun();
    const time = this.moment()?.local ?? '';
    switch (this.state()) {
      case 'no-match': {
        const m = this.noMatch();
        return m.head + m.query + m.tail;
      }
      case 'loading':
        return t.loading(noun);
      case 'refreshing':
        return t.refreshing;
      case 'partial':
        return t.partial(this.source(), time);
      case 'stale':
        return t.stale(time, this.source());
      case 'error':
        return t.error(noun);
      case 'forbidden':
        return t.forbidden(this.object() || noun);
      case 'not-found':
        return t.notFound(this.object() || noun);
      default:
        return t.empty(noun);
    }
  });

  protected readonly noMatch = computed(() =>
    this.text.noMatch(this.noun(), this.query().trim(), this.filter()),
  );

  /** The partial or stale line, with its source and time set apart. */
  protected readonly said = computed(() =>
    partsOf(this.main(), [
      { text: this.source(), kind: 'source' },
      { text: this.moment()?.local ?? '', kind: 'time' },
    ]),
  );

  protected readonly lineLabel = computed(() =>
    this.state() === 'refreshing'
      ? this.text.refreshingLine
      : this.heading() || this.text.loadingLine(this.noun()),
  );

  /** The glyph in the dashed box. */
  protected readonly glyph = computed(
    () => this.icon() ?? (this.state() === 'forbidden' ? 'lock' : 'folder'),
  );

  /**
   * The error's code box: kind · source · request id, one line each.
   * @internal
   */
  readonly code = computed(() =>
    [
      firstLine(this.errorKind()),
      firstLine(this.source()),
      this.requestId() ? this.text.request(firstLine(this.requestId())) : '',
    ]
      .filter(Boolean)
      .join(' · '),
  );

  /** "Copy details": the code box's line on the clipboard. */
  protected copyDetails(): void {
    navigator.clipboard?.writeText(this.code()).then(
      () => this.copied.set(true),
      () => this.copied.set(false),
    );
  }
}
