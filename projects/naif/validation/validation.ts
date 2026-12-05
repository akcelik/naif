import { type NaifStatus } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import { NaifIcon, NaifIconKey, type NaifIconName } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifBadge } from '@akcelik/naif/badge';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * Where a check stands (UIStruct `StrctValidationStatus`, decision K-51):
 * not asked (`idle`), under way (`checking`), and its verdict — `ok`,
 * `warning`, `error`. Two more for a line that says a fact rather than a
 * verdict: `accent` for something offered ("an update is available") and
 * `info` for a plain note.
 */
export type NaifValidationStatus =
  'idle' | 'checking' | 'ok' | 'warning' | 'error' | 'accent' | 'info';

/**
 * A check and what it found, so a page stops putting a "checking…", a mark
 * and a reason together by hand (a host's reachability, checked while it is
 * typed). `naif-field` takes it as `validationState`; a grid's cell draws it
 * with `naif-cell-status`.
 */
export interface NaifValidationState {
  status: NaifValidationStatus;
  /** Why, in words: shown beside the mark, and in the field where its hint is. */
  message?: string;
}

/**
 * The modifier a status is styled by, for a page drawing a check of its own
 * (UIStruct `strctValidationTone`): the status itself.
 */
export function naifValidationTone(status: NaifValidationStatus): string {
  return status;
}

/**
 * The icon a status leads with, for a page drawing a check of its own
 * (UIStruct `strctValidationIcon`): `success`, `warning`, `critical`,
 * `arrow-u` for `accent`, `info`; none (`''`) while idle or checking.
 */
export function naifValidationIcon(status: NaifValidationStatus): NaifIconName | '' {
  switch (status) {
    case 'ok':
      return 'success';
    case 'warning':
      return 'warning';
    case 'error':
      return 'critical';
    case 'accent':
      return 'arrow-u';
    case 'info':
      return 'info';
    default:
      return '';
  }
}

/**
 * The status mark a verdict is drawn with (spec §9: a state is a mark and a
 * word): ok the green dot, warning the amber, error the red, `accent` the
 * accent's dot. `info` and `checking` have no mark; `idle` shows nothing.
 * The library's own: the entry gives it out as `ɵnaifValidationMark`, for
 * `naif-field`.
 */
export function naifValidationMark(status: NaifValidationStatus): NaifStatus | null {
  switch (status) {
    case 'ok':
      return 'success';
    case 'warning':
      return 'warning';
    case 'error':
      return 'critical';
    case 'accent':
      return 'accent';
    default:
      return null;
  }
}

/**
 * A check's state in a cell (UIStruct `strct-cell-status`, decision K-51):
 * while it runs, its words over the 2 px loading line; then the verdict as
 * a status — a mark and the reason (spec §9). As an element or on a span:
 *
 *   <naif-cell-status [state]="probe(row)" />
 *   <span naif-cell-status [state]="probe(row)"></span>
 *
 * `idle` draws nothing. A verdict that has just arrived is said politely
 * (`announce`); a line that only says what is true is not, or every row of
 * a grid would speak as it is drawn.
 */
@Component({
  selector: 'naif-cell-status, [naif-cell-status]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifLoadingLine, NaifBadge],
  template: `@switch (shape()) {
    @case ('checking') {
      <span class="naif-cell-status__words" [attr.aria-live]="announce() ? 'polite' : null">{{
        state().message ?? ''
      }}</span>
      <naif-loading-line
        class="naif-cell-status__line"
        active
        [delayed]="false"
        [label]="loadingLabel() || words.loading"
      />
    }
    @case ('icon') {
      <naif-icon class="naif-cell-status__icon" [name]="icon()!" [size]="14" />
      <span class="naif-cell-status__words" [attr.aria-live]="announce() ? 'polite' : null">{{
        state().message ?? ''
      }}</span>
    }
    @case ('mark') {
      <naif-badge [status]="mark()!" [attr.aria-live]="announce() ? 'polite' : null">{{
        state().message ?? ''
      }}</naif-badge>
    }
    @case ('words') {
      <span class="naif-cell-status__words" [attr.aria-live]="announce() ? 'polite' : null">{{
        state().message ?? ''
      }}</span>
    }
  }`,
  host: {
    class: 'naif-cell-status',
    '[class.naif-cell-status--checking]': "shape() === 'checking'",
    '[attr.data-naif-tone]': "state().status === 'idle' ? null : state().status",
    '[hidden]': "state().status === 'idle'",
  },
  styles: [
    `
      .naif-cell-status {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        max-width: 100%;
        vertical-align: middle;
        color: var(--nf-text-secondary);
      }
      .naif-cell-status[hidden] {
        display: none;
      }
      .naif-cell-status__words {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* Under way: the words quiet, the loading line under them — the same
         2 px line as the grid's and the loading button's. */
      .naif-cell-status--checking {
        min-width: 24px;
        padding-bottom: 4px;
        color: var(--nf-text-tertiary);
      }
      .naif-cell-status__line.naif-loading-line {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
      }
      /* An icon of the page's own carries the verdict's colour; the words stay
         neutral, as a status's do, past a threshold they take it too. */
      .naif-cell-status[data-naif-tone='ok'] .naif-cell-status__icon {
        color: var(--nf-status-ok);
      }
      .naif-cell-status[data-naif-tone='accent'] .naif-cell-status__icon {
        color: var(--nf-accent);
      }
      .naif-cell-status[data-naif-tone='warning'] {
        color: var(--nf-status-watch);
      }
      .naif-cell-status[data-naif-tone='error'] {
        color: var(--nf-status-critical);
      }
      .naif-cell-status[data-naif-tone='info'] .naif-cell-status__icon {
        color: var(--nf-text-tertiary);
      }
      .naif-cell-status .naif-badge {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `,
  ],
})
export class NaifCellStatus {
  /** The check's state. */
  readonly state = input.required<NaifValidationState>();
  /** The loading line's name while the check runs; empty: the words' ("Loading"). */
  readonly loadingLabel = input('');
  /**
   * An icon of the page's own in place of the status mark — "an update is
   * available" is an arrow up, not a dot. Drawn in the verdict's colour.
   */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /**
   * The words are said when they change: true for a verdict that has just
   * arrived, false for a line that states a fact.
   */
  readonly announce = input(true, { transform: booleanAttribute });
  protected readonly words = inject(NAIF_TEXT);

  protected readonly mark = computed(() => naifValidationMark(this.state().status));
  protected readonly shape = computed(() => {
    const status = this.state().status;
    if (status === 'idle') return 'none';
    if (status === 'checking') return 'checking';
    if (this.icon()) return 'icon';
    return this.mark() ? 'mark' : 'words';
  });
}
