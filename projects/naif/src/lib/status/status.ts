import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NAIF_STALE } from './stale';
import { NAIF_TEXT } from '../text/text';
import { naifMoment } from '../text/moment';
import { NaifTooltip } from '../tooltip/tooltip';

/** The seven states an object can be in (spec §9). */
export type NaifStatusState = 'ok' | 'info' | 'pending' | 'off' | 'watch' | 'critical' | 'unknown';

/**
 * A state, said with a mark and a word (spec §9) — never colour alone:
 *
 *   <naif-status state="ok">Running</naif-status>
 *   <naif-status state="critical">Degraded</naif-status>
 *   <naif-status state="unknown" [asOf]="lastSeen">Unknown</naif-status>
 *   <naif-status state="critical" rollup>CL-DC2-01</naif-status>
 *
 * A filled dot is the object itself; a ring is what is closed (`off`) or
 * what holds trouble inside (`rollup`, in the worst child's colour); a dashed
 * ring is what is not known. In the normal state the words stay neutral;
 * past a threshold they take the colour and weight 500.
 *
 * Stale data is never green (spec §9, mandatory): with `stale`, whatever the
 * last state was, the mark turns to the dashed ring and the words go quiet.
 * Give `asOf` with it — the time of the last observation — and the status
 * reads "… · as of 11:46", in the user's time zone, with the ISO UTC instant
 * on hover; without it, "… · out of date", so the words never read as live.
 *
 * The mark is hidden from assistive technology; the words carry the state.
 * When they do not say it ("CPU 71%"), `srLabel` adds the state word for a
 * screen reader only.
 */
@Component({
  selector: 'naif-status',
  imports: [NaifTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<span class="naif-status__mark" aria-hidden="true"></span>
    @if (srLabel()) {
      <span class="naif-status__sr">{{ srLabel() }}: </span>
    }
    <span class="naif-status__text"><ng-content /></span>
    @if (time(); as t) {
      <span class="naif-status__as-of">
        · {{ words.asOf.head
        }}<time [attr.datetime]="t.iso" [naifTooltip]="t.iso">{{ t.local }}</time
        >{{ words.asOf.tail }}</span
      >
    } @else if (old()) {
      <span class="naif-status__as-of"> · {{ words.outOfDate }}</span>
    }`,
  host: {
    class: 'naif-status',
    '[class.naif-status--ok]': "shown() === 'ok'",
    '[class.naif-status--info]': "shown() === 'info'",
    '[class.naif-status--pending]': "shown() === 'pending'",
    '[class.naif-status--off]': "shown() === 'off'",
    '[class.naif-status--watch]': "shown() === 'watch'",
    '[class.naif-status--critical]': "shown() === 'critical'",
    '[class.naif-status--unknown]': "shown() === 'unknown'",
    '[class.naif-status--rollup]': 'rollup()',
    '[class.naif-status--stale]': 'old()',
  },
  styles: [
    `
      .naif-status {
        white-space: nowrap;
        --naif-status-mark: var(--nf-text-tertiary);
      }
      /* The dot: 6px, a hair above the baseline, 7px before the words. */
      .naif-status__mark {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 7px;
        border-radius: 50%;
        background: var(--naif-status-mark);
        vertical-align: 1px;
      }
      .naif-status__as-of {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      .naif-status__sr {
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

      /* ok: the green dot; the words stay neutral */
      .naif-status--ok {
        color: var(--nf-text-primary);
        --naif-status-mark: var(--nf-status-ok);
      }
      /* info, saved: the accent dot; neutral words */
      .naif-status--info {
        color: var(--nf-text-primary);
        --naif-status-mark: var(--nf-accent);
      }
      /* pending: the accent dot and the accent's word */
      .naif-status--pending {
        color: var(--nf-accent);
        font-weight: 500;
        --naif-status-mark: var(--nf-accent);
      }
      /* off: a ring — what is closed */
      .naif-status--off {
        color: var(--nf-text-tertiary);
        --naif-status-mark: var(--nf-text-tertiary);
      }
      .naif-status--off .naif-status__mark {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-status-mark);
      }
      /* watch, critical: the threshold is passed; the words take the colour */
      .naif-status--watch {
        color: var(--nf-status-watch);
        font-weight: 500;
        --naif-status-mark: var(--nf-status-watch);
      }
      .naif-status--critical {
        color: var(--nf-status-critical);
        font-weight: 500;
        --naif-status-mark: var(--nf-status-critical);
      }
      /* unknown and stale: a dashed ring, quiet words — never green */
      .naif-status--unknown {
        color: var(--nf-text-tertiary);
        font-weight: 400;
        --naif-status-mark: var(--nf-text-tertiary);
      }
      .naif-status--unknown .naif-status__mark {
        background: transparent;
        border: 1px dashed var(--naif-status-mark);
      }
      /* rollup: a ring in the worst child's colour — trouble inside, not
         here; the object's own words stay as they are, unless stale */
      .naif-status--rollup:not(.naif-status--stale) {
        color: inherit;
        font-weight: inherit;
      }
      .naif-status--rollup:not(.naif-status--unknown) .naif-status__mark {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-status-mark);
      }

      /* Forced colours: the mark keeps its shape — dot, ring or dashed ring —
         in the text colour; the words say the rest. What the theme greys for
         its meaning (off, unknown, stale) is the system's grey. */
      @media (forced-colors: active) {
        .naif-status__mark {
          forced-color-adjust: none;
          --naif-status-mark: CanvasText;
        }
        .naif-status:is(.naif-status--off, .naif-status--unknown) {
          color: GrayText;
        }
        .naif-status:is(.naif-status--off, .naif-status--unknown) .naif-status__mark {
          --naif-status-mark: GrayText;
        }
      }
    `,
  ],
})
export class NaifStatus {
  private readonly locale = inject(LOCALE_ID);

  /** The object's state; the words are projected. */
  readonly state = input<NaifStatusState>('ok');
  /** A ring in the state's colour: the worst state among closed children. */
  readonly rollup = input(false, { transform: booleanAttribute });
  /** The data is older than it should be: drawn as unknown, whatever the state. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the state was last observed (a Date or an ISO 8601 string). */
  readonly asOf = input<Date | string | null | undefined>(undefined);
  /** The state word for a screen reader, when the projected words do not say it. */
  readonly srLabel = input('');

  /** Stale: given, or inherited — a stale card's context, a grid whose refresh failed. */
  private readonly around = inject(NAIF_STALE, { optional: true });
  protected readonly old = computed(() => this.stale() || !!this.around?.());
  /** The state as drawn: stale data is never shown as it was. */
  protected readonly shown = computed<NaifStatusState>(() =>
    this.old() ? 'unknown' : this.state(),
  );

  protected readonly words = inject(NAIF_TEXT);

  /** HH:mm in the user's time zone — with the day when not today — and the instant in UTC. */
  protected readonly time = computed(() => naifMoment(this.asOf(), this.locale));
}
