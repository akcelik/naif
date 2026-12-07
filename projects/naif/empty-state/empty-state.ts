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
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { NaifStatus, ɵnaifLinkParts as naifLinkParts } from '@akcelik/naif/core';
import { naifMoment } from '@akcelik/naif/text';
import { NaifCrumb } from '@akcelik/naif/breadcrumb';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine, naifDelayed } from '@akcelik/naif/loading-line';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NAIF_EMPTY_STATE_TEXT } from './empty-state-text';

/**
 * The empty state's presets (UIStruct's `StrctEmptyVariant`): nothing yet,
 * no access, a failed read, an object that is gone, a first load.
 */
export type NaifEmptyVariant = 'empty' | 'denied' | 'error' | 'notfound' | 'loading';

/**
 * Naif's own states of data that is not simply there (spec §19), beside
 * UIStruct's five: a search that found nothing, a refresh under way, sources
 * that did not all answer, data that is out of date. Only the empty state's
 * `variant` takes them.
 */
export type NaifEmptyVariantExtra = 'no-match' | 'refreshing' | 'partial' | 'stale';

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
  description?: string;
  /** The source that failed: "HV-DC2-N05". */
  source?: string;
  /** For the code box: the kind of error, the request id. */
  errorKind?: string;
  requestId?: string;
  /** Retry can help; false hides it. True by default; drawn only while the holder's `(retry)` is heard. */
  retryable?: boolean;
  /** `partial`: since when the source has not answered. */
  since?: Date | string | number | null;
  /** `error` with data on screen: when the data shown was last good. */
  asOf?: Date | string | number | null;
}

/** The glyph each centred preset draws when the page names none (UIStruct's). */
const GLYPH: Record<'empty' | 'denied' | 'notfound', NaifIconKey> = {
  empty: 'folder',
  denied: 'lock',
  notfound: 'search',
};

/** The tones the glyph takes: status words; anything else is not drawn. */
const TONES: readonly string[] = ['accent', 'success', 'warning', 'critical'];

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
 * Data that is not simply there (spec §19), said in the content's own place
 * (UIStruct's `strct-empty-state`): the sheet's frame, its band and the
 * table's head row never go away, the user always knows where they are. One
 * component for the datagrid, the tree, a list of cards and a chart. No
 * spinner, no skeleton, no illustration.
 *
 *   <naif-empty-state variant="empty" noun="virtual machines" icon="vm"
 *               description="VMs appear here when hosts in DC2.TnD.CL.01 report them.">
 *     <button naif-button variant="primary" icon="plus">Create VM</button>
 *     <button naif-button variant="flat">Import from vSphere</button>
 *   </naif-empty-state>
 *   <naif-empty-state variant="denied" title="Insufficient privileges"
 *               description="You don't have access to this cluster." />
 *   <naif-empty-state variant="no-match" noun="VMs" query="zzz" filter="Running" (clear)="clear()" />
 *   <naif-empty-state [variant]="state()" noun="virtual machines" />    loading, then error …
 *   <naif-empty-state variant="error" noun="virtual machines" source="HV-DC2-N05"
 *               errorKind="WinRM timeout" requestId="01JE2XQ7M4R9" (retry)="load()"
 *               description="HV-DC2-N05 did not answer within 30 s. …" />
 *
 * `variant` takes UIStruct's five (`NaifEmptyVariant`) and Naif's own four
 * (`NaifEmptyVariantExtra`). The title is an `h3` unless `level` says
 * otherwise; `null` writes it as a paragraph, as a state inside a place
 * already named wants.
 *
 * - `empty`: a 48 px dashed glyph box, the title, one sentence, at most two
 *   buttons (primary + flat, projected), centred. When the user may not act,
 *   `whoCan` says who can, in place of the buttons.
 * - `no-match`: one line, "No VMs match “zzz” in Running." and a quiet
 *   Clear filter (`clear`); no glyph. The query is text, never markup.
 * - `loading`: the 2 px loading line on the place's upper edge (the band's
 *   lower edge) and "Loading virtual machines…" — nothing at all for a load
 *   shorter than `--nf-delay-loading` (400 ms).
 * - `refreshing`: the same line only, taking no room: the content stays and
 *   does not move. "Refreshing…" (`NAIF_EMPTY_STATE_TEXT.refreshing`) is the band's
 *   word — `naif-sheet`'s `note`, the datagrid's footer.
 * - `partial`, `stale`: a line above the data that stays — a `status-watch`
 *   warning, which source and since when; the dashed ring of the unknown and
 *   "as of" — with a quiet Retry now (`retry`). The stale values themselves
 *   are drawn quiet by their own components (`naif-badge [stale]`, a muted
 *   row): stale never looks green.
 * - `error`: a red dot and the title in `status-critical`, what happened
 *   and what it affects, a mono code box (kind · source · request id,
 *   selectable), Retry and Copy details. One line each: never a stack trace.
 * - `denied`, `notfound`: centred like empty — "You don’t have access to
 *   DC2.TnD.CL.01" and the role it needs; "SQL-PRD-01 no longer exists", the
 *   last known place and a link back to the parent (`parent`).
 *
 * The words answer three questions (spec §19): what happened, what it
 * affects, what can be done now; technical detail goes in the code box, not
 * in the sentence. Its own words come from `NAIF_EMPTY_STATE_TEXT`
 * (`provideNaifEmptyStateText()`); `title` replaces the main words of any variant.
 *
 * `size="sm"` is the row a narrow frame wants: the glyph without its box,
 * on the title's line, the description and the buttons under it. `status`
 * colours the glyph with a status word (warning, critical, accent, success);
 * any other colour is not drawn, for colour is state.
 *
 * It fills the place it is given, as wide as its holder: a body under a
 * table's head, a tree panel, a chart's plot area (in a flex column, or
 * given a height, a centred state fills it and stands in its middle), a card
 * grid (it spans the row). The one-line states keep 16 px from the sides,
 * the sheet's inset; on the ground (a card grid) they keep none — a holder
 * may set `--naif-empty-state-inset`. Changes are said politely (`aria-live`);
 * `live` false inside a holder that is a live region already.
 */
@Component({
  selector: 'naif-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, RouterLink, NaifButton, NaifIcon, NaifLoadingLine, NaifTooltip],
  template: `<ng-template #projectedTpl><ng-content /></ng-template>
    <ng-template #titleTpl>
      @if (variant() === 'error') {
        <span class="naif-empty-state__dot" aria-hidden="true"></span>
      }
      {{ main() }}
    </ng-template>
    <ng-template #headingTpl>
      @switch (headingLevel()) {
        @case (2) {
          <h2 class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </h2>
        }
        @case (3) {
          <h3 class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </h3>
        }
        @case (4) {
          <h4 class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </h4>
        }
        @case (5) {
          <h5 class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </h5>
        }
        @case (6) {
          <h6 class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </h6>
        }
        @default {
          <p class="naif-empty-state__title naif-empty__title">
            <ng-container [ngTemplateOutlet]="titleTpl" />
          </p>
        }
      }
    </ng-template>
    @switch (variant()) {
      @case ('loading') {
        @if (line()) {
          <naif-loading-line
            class="naif-empty-state__line"
            [active]="shown()"
            [delayed]="false"
            [label]="lineLabel()"
          />
        }
        @if (shown()) {
          <p class="naif-empty-state__words">{{ main() }}</p>
        }
      }
      @case ('refreshing') {
        @if (line()) {
          <naif-loading-line
            class="naif-empty-state__line"
            [active]="shown()"
            [delayed]="false"
            [label]="lineLabel()"
          />
        }
      }
      @case ('no-match') {
        <p class="naif-empty-state__row">
          @if (title()) {
            <span>{{ title() }}</span>
          } @else {
            <span
              >{{ noMatch().head }}<b class="naif-empty-state__query">{{ noMatch().query }}</b
              >{{ noMatch().tail }}</span
            >
          }
          <button naif-button variant="flat" size="sm" (click)="clear.emit()">
            {{ text.clearFilter }}
          </button>
        </p>
      }
      @case ('partial') {
        <naif-icon class="naif-empty-state__warn" name="warning" [size]="14" />
        <ng-container [ngTemplateOutlet]="saidTpl" />
      }
      @case ('stale') {
        <span class="naif-empty-state__ring" aria-hidden="true"></span>
        <ng-container [ngTemplateOutlet]="saidTpl" />
      }
      @case ('error') {
        <ng-container [ngTemplateOutlet]="headingTpl" />
        @if (description()) {
          <p class="naif-empty-state__description naif-empty__desc">{{ description() }}</p>
        }
        @if (code()) {
          <p class="naif-empty-state__code">{{ code() }}</p>
        }
        <div class="naif-empty-state__actions">
          @if (offersRetry()) {
            <button naif-button icon="refresh" (click)="retried.next()">{{ text.retry }}</button>
          }
          @if (code()) {
            <button
              naif-button
              variant="flat"
              [icon]="copied() ? 'check' : 'copy'"
              (click)="copyDetails()"
              (blur)="copied.set(false)"
              (mouseleave)="copied.set(false)"
            >
              {{ text.copyDetails }}
            </button>
            <span class="naif-empty-state__sr" aria-live="polite">{{
              copied() ? text.copied : ''
            }}</span>
          }
          <ng-container [ngTemplateOutlet]="projectedTpl" />
        </div>
      }
      @default {
        <span class="naif-empty-state__box" aria-hidden="true"
          ><naif-icon [name]="glyph()" [size]="size() === 'sm' ? 16 : 20" weight="glyph"
        /></span>
        <ng-container [ngTemplateOutlet]="headingTpl" />
        @if (variant() === 'denied' && requiredRole()) {
          <p class="naif-empty-state__description">{{ text.deniedRole(requiredRole()) }}</p>
        }
        @if (variant() === 'notfound' && lastKnown()) {
          <p class="naif-empty-state__description">{{ text.lastKnown(lastKnown()) }}</p>
        }
        @if (description()) {
          <p class="naif-empty-state__description naif-empty__desc">{{ description() }}</p>
        }
        @if (whoCan()) {
          <p class="naif-empty-state__description naif-empty-state__who">{{ whoCan() }}</p>
        } @else {
          <div class="naif-empty-state__actions">
            @if (variant() === 'notfound' && parent(); as p) {
              @if (p.link !== undefined) {
                @let to = parentLink()!;
                <a
                  naif-button
                  class="naif-empty-state__back"
                  variant="flat"
                  icon="arrow-l"
                  [routerLink]="to.commands"
                  [queryParams]="to.queryParams"
                  [fragment]="to.fragment"
                  >{{ text.backTo(p.label) }}</a
                >
              } @else if (p.href !== undefined) {
                <a
                  naif-button
                  class="naif-empty-state__back"
                  variant="flat"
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
      <p class="naif-empty-state__said">
        @for (part of said(); track $index) {
          @if (part.kind === 'time') {
            <time [attr.datetime]="moment()?.iso" [naifTooltip]="moment()?.iso">{{
              part.text
            }}</time>
          } @else {
            <span [class.naif-empty-state__source]="part.kind === 'source'">{{ part.text }}</span>
          }
        }
        @if (description()) {
          <span>{{ ' ' + description() }}</span>
        }
      </p>
      <span class="naif-empty-state__actions">
        @if (offersRetry()) {
          <button naif-button variant="flat" size="sm" (click)="retried.next()">
            {{ text.retryNow }}
          </button>
        }
        <ng-container [ngTemplateOutlet]="projectedTpl" />
      </span>
    </ng-template>`,
  host: {
    class: 'naif-empty-state',
    '[class.naif-empty-state--centred]':
      "variant() === 'empty' || variant() === 'denied' || variant() === 'notfound'",
    '[class.naif-empty-state--no-match]': "variant() === 'no-match'",
    '[class.naif-empty-state--loading]': "variant() === 'loading'",
    '[class.naif-empty-state--refreshing]': "variant() === 'refreshing'",
    '[class.naif-empty-state--line]': "variant() === 'partial' || variant() === 'stale'",
    '[class.naif-empty-state--partial]': "variant() === 'partial'",
    '[class.naif-empty-state--stale]': "variant() === 'stale'",
    '[class.naif-empty-state--error]': "variant() === 'error'",
    '[class.naif-empty-state--waiting]': '!shown()',
    '[class.naif-empty-state--sm]': "size() === 'sm'",
    // UIStruct's class, a hook for UIStruct applications (K-69).
    '[class.naif-empty--sm]': "size() === 'sm'",
    '[attr.data-naif-variant]': 'variant()',
    '[attr.data-naif-tone]': 'toneShown()',
    '[attr.aria-live]': "live() ? 'polite' : null",
    '[attr.aria-busy]': "variant() === 'loading' ? 'true' : null",
    // The title is the state's own words, never the native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      /* The state stands in the content's own place, as wide as its holder;
         long names break rather than push the place wider. */
      .naif-empty-state {
        position: relative;
        display: block;
        box-sizing: border-box;
        min-width: 0;
        max-width: 100%;
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-empty-state__sr {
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
      .naif-empty-state__title {
        margin: 0;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        color: var(--nf-text-primary);
      }
      .naif-empty-state__description {
        max-width: 40ch;
        margin: 6px 0 0;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-empty-state__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      /* Right to left, the way back points right. */
      .naif-empty-state__back .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-empty-state__actions:empty {
        display: none;
      }

      /* Empty, denied, notfound: centred in the place, 40 24 of air. The
         dashed glyph box says "not here": 48 px, a 20 px glyph, 1 px dashed. */
      .naif-empty-state--centred {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 24px;
        text-align: center;
      }
      .naif-empty-state__box {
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
      .naif-empty-state--centred .naif-empty-state__actions {
        justify-content: center;
        margin-top: 16px;
      }
      /* Who can act stands where the buttons would. */
      .naif-empty-state--centred .naif-empty-state__who {
        margin-top: 16px;
      }
      /* A tone is a status word, and only the glyph takes it: the words and
         the box stay as they are. */
      .naif-empty-state[data-naif-tone='accent'] .naif-empty-state__box {
        color: var(--nf-accent);
      }
      .naif-empty-state[data-naif-tone='success'] .naif-empty-state__box {
        color: var(--nf-status-ok);
      }
      .naif-empty-state[data-naif-tone='warning'] .naif-empty-state__box {
        color: var(--nf-status-watch);
      }
      .naif-empty-state[data-naif-tone='critical'] .naif-empty-state__box {
        color: var(--nf-status-critical);
      }

      /* sm: the row a narrow frame wants — the glyph without its box on the
         title's line, the rest under the title, from the start. */
      .naif-empty-state--sm.naif-empty-state--centred {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        justify-content: start;
        gap: var(--nf-space-2) var(--nf-space-8);
        padding: var(--nf-space-12) var(--naif-empty-state-inset, var(--nf-space-16));
        text-align: start;
      }
      .naif-empty-state--sm .naif-empty-state__box {
        width: auto;
        height: auto;
        margin: 0;
        border: 0;
      }
      .naif-empty-state--sm.naif-empty-state--centred .naif-empty-state__title {
        font: var(--nf-type-control);
        font-weight: 600;
        letter-spacing: var(--nf-type-control-tracking);
      }
      .naif-empty-state--sm.naif-empty-state--centred
        > :not(.naif-empty-state__box, .naif-empty-state__title) {
        grid-column: 2;
        max-width: none;
        margin-top: 0;
      }
      .naif-empty-state--sm.naif-empty-state--centred .naif-empty-state__actions {
        justify-content: start;
        margin-top: var(--nf-space-6);
      }
      .naif-empty-state--sm.naif-empty-state--error {
        padding: var(--nf-space-12) var(--naif-empty-state-inset, var(--nf-space-16));
      }

      /* No match: one line under the head row, the query apart, a quiet
         Clear filter; no glyph. */
      .naif-empty-state__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 10px;
        margin: 0;
        padding: 14px var(--naif-empty-state-inset, 16px);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-empty-state__query {
        font-weight: 600;
        color: var(--nf-text-primary);
      }

      /* Loading: the line on the place's upper edge — the band's lower edge
         — taking no room; the words under it, quiet. Refreshing: the line
         alone, and the place keeps no height: the content does not move. */
      .naif-empty-state > .naif-loading-line {
        position: absolute;
        top: 0;
        right: 0;
        left: 0;
        z-index: 1;
      }
      .naif-empty-state__words {
        margin: 0;
        padding: 14px var(--naif-empty-state-inset, 16px);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-empty-state--refreshing {
        height: 0;
      }

      /* Partial and stale: a line above the data that stays, on the row's
         line. Partial is a watch: the warning in its colour; stale is the
         unknown: the dashed ring (spec §9). */
      .naif-empty-state--line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 10px;
        min-height: 44px;
        padding: 8px var(--naif-empty-state-inset, 16px);
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
      }
      .naif-empty-state > .naif-empty-state__warn {
        flex: none;
        color: var(--nf-status-watch);
      }
      .naif-empty-state__ring {
        flex: none;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border: 1px dashed var(--nf-text-tertiary);
        border-radius: 50%;
      }
      .naif-empty-state__said {
        flex: 1 1 24ch;
        min-width: 0;
        margin: 0;
      }
      .naif-empty-state__source {
        font: var(--nf-type-mono);
      }
      .naif-empty-state--stale .naif-empty-state__said time {
        color: var(--nf-text-tertiary);
      }

      /* Error: a report, left-aligned — the red dot and the title in the
         critical ink, what happened and what it affects, the code box on
         the ground's tone (mono, selectable), Retry and Copy details. */
      .naif-empty-state--error {
        padding: 24px;
      }
      .naif-empty-state--error .naif-empty-state__title {
        color: var(--nf-status-critical);
      }
      .naif-empty-state__dot {
        display: inline-block;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 8px;
        border-radius: 50%;
        background: var(--nf-status-critical);
        vertical-align: 2px;
      }
      .naif-empty-state--error .naif-empty-state__description {
        max-width: 72ch;
        margin-top: 8px;
      }
      .naif-empty-state__code {
        margin: 12px 0 0;
        padding: 8px 10px;
        border: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-ground);
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-empty-state--error .naif-empty-state__actions {
        margin-top: 14px;
      }

      /* Forced colours: the dot keeps its shape in the text colour; the
         boxes and the ring are borders and stay. */
      @media (forced-colors: active) {
        .naif-empty-state__dot {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-empty-state__box,
        .naif-empty-state__ring,
        .naif-empty-state__code {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifEmptyState {
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = inject(NAIF_EMPTY_STATE_TEXT);

  /** Which state the place is in: UIStruct's five presets, or Naif's own four. */
  readonly variant = input<NaifEmptyVariant | NaifEmptyVariantExtra>('empty');
  /** What the place holds, in the plural: "Loading virtual machines…", "No VMs match …". */
  readonly noun = input('items');
  /** The main words, in place of the variant's own: the title, or the line. */
  readonly title = input('');
  /**
   * The title's heading level, 3 when unset; `null` writes it as a paragraph
   * — what a state inside a place already named wants, so the outline gains
   * no heading. Typed in full so the declarations print the levels in their
   * order.
   */
  readonly level: InputSignal<2 | 3 | 4 | 5 | 6 | null | undefined> = input<
    2 | 3 | 4 | 5 | 6 | null | undefined
  >(undefined);
  /** UIStruct's name for {@link level}. */
  readonly titleLevel: InputSignal<2 | 3 | 4 | 5 | 6 | null | undefined> = input<
    2 | 3 | 4 | 5 | 6 | null | undefined
  >(undefined);
  /** One sentence more: what it affects, what can be done now. */
  readonly description = input('');
  /** The glyph in the dashed box (empty, denied, notfound); empty takes the variant's own. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /**
   * The glyph's colour, a status word: `warning`, `critical`, `accent`,
   * `success`; `neutral` or unset is the quiet ink. Any other colour is not
   * drawn — colour is state (spec §9).
   */
  readonly status: InputSignal<NaifStatus | undefined> = input<NaifStatus | undefined>(undefined);
  /** UIStruct's name for {@link status}. */
  readonly tone = input('');
  /** `sm`: the row a narrow frame wants, the glyph on the title's line; `md` the page's. */
  readonly size = input<'md' | 'sm'>('md');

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
  /**
   * Partial, stale, error: offer Retry (`retry`). It is drawn only while
   * someone listens to `(retry)`: a button that does nothing is not offered.
   */
  readonly retryable = input(true, { transform: booleanAttribute });

  // ── denied, notfound ──
  /** The object the user cannot see, or that is gone ("DC2.TnD.CL.01"). */
  readonly object = input('');
  /** Denied: the role it needs ("Compute Operator"). */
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
  protected readonly retried = new Subject<void>();
  readonly retry = outputFromObservable(this.retried);
  /**
   * Retry is drawn: it can help, and someone will hear it. Read at each
   * check, not memoised: listeners are bound before the first one.
   */
  protected offersRetry(): boolean {
    return this.retryable() && this.retried.observed;
  }

  protected readonly copied = signal(false);

  private readonly late = naifDelayed(
    () => this.variant() === 'loading' || this.variant() === 'refreshing',
  );
  /**
   * Loading or refreshing is on screen; any other state always is.
   * @internal
   */
  readonly shown = computed(() => {
    const busy = this.variant() === 'loading' || this.variant() === 'refreshing';
    return !busy || !this.delayed() || this.late();
  });

  /** The time the state names: since (partial) or as of (stale); its day too when not today (R-40). */
  protected readonly moment = computed<Moment | null>(() =>
    naifMoment(this.variant() === 'stale' ? this.asOf() : this.since(), this.locale),
  );

  /** The state's main words: the page's `title`, else its own. */
  protected readonly main = computed(() => {
    const own = this.title();
    if (own) return own;
    const t = this.text;
    const noun = this.noun();
    const time = this.moment()?.local ?? '';
    switch (this.variant()) {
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
      case 'denied':
        return t.denied(this.object() || noun);
      case 'notfound':
        return t.notfound(this.object() || noun);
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
    this.variant() === 'refreshing'
      ? this.text.refreshingLine
      : this.title() || this.text.loadingLine(this.noun()),
  );

  /** The glyph in the dashed box. */
  protected readonly glyph = computed<NaifIconKey>(
    () => this.icon() || GLYPH[this.variant() as 'empty' | 'denied' | 'notfound'] || 'folder',
  );

  /** The heading level as written: `level`, else UIStruct's `titleLevel`, else 3. */
  protected readonly headingLevel = computed(() => {
    const level = this.level();
    if (level !== undefined) return level;
    const titleLevel = this.titleLevel();
    return titleLevel !== undefined ? titleLevel : 3;
  });

  /** The status as drawn: a status word, or nothing. */
  protected readonly toneShown = computed(() => {
    const tone = this.status() ?? this.tone();
    return TONES.includes(tone) ? tone : null;
  });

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
