import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import { NAIF_STALE, naifCheckHostInputs, type NaifStatusExtra } from '@akcelik/naif/core';
import { NAIF_TEXT, naifMoment } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A badge's status (UIStruct's `StrctBadgeStatus`): the five status words. */
export type NaifBadgeStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/**
 * A state, said with a mark and a word (spec §9) — never colour alone:
 *
 *   <naif-badge status="success">Running</naif-badge>
 *   <naif-badge status="critical">Degraded</naif-badge>
 *   <naif-badge status="unknown" [asOf]="lastSeen">Unknown</naif-badge>
 *   <naif-badge status="critical" rollup>CL-DC2-01</naif-badge>
 *
 * The status is UIStruct's word, drawn with the spec's mapping: `success`
 * the OK dot, `accent` the accent dot, `warning` and `critical` their own
 * colours, `neutral` a grey dot. Naif's own states (`NaifStatusExtra`) are
 * drawn here too: `off` a ring — what is closed; `pending` the accent dot and
 * the accent's word; `unknown` a dashed ring — what is not known.
 *
 * A filled dot is the object itself; a ring is what is closed (`off`) or
 * what holds trouble inside (`rollup`, in the worst child's colour); a dashed
 * ring is what is not known. In the normal state the words stay neutral;
 * past a threshold (`warning`, `critical`) they take the colour and weight 500.
 * A badge that holds its own icon or status dot draws no mark of its own.
 *
 * Stale data is never green (spec §9, mandatory): with `stale`, whatever the
 * last state was, the mark turns to the dashed ring and the words go quiet.
 * Give `asOf` with it — the time of the last observation — and the badge
 * reads "… · as of 11:46", in the user's time zone, with the ISO UTC instant
 * on hover; without it, "… · out of date", so the words never read as live.
 *
 * The mark is hidden from assistive technology; the words carry the state.
 * When they do not say it ("CPU 71%"), `label` adds the state word for a
 * screen reader only.
 *
 * UIStruct's `solid` and `tone` are taken and not drawn: a badge is never a
 * filled block (K-7), and colour is state, so a colour of the app's own does
 * not reach the mark.
 */
@Component({
  selector: 'naif-badge',
  imports: [NaifTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<span class="naif-badge__mark" aria-hidden="true"></span>
    @if (label()) {
      <span class="naif-badge__sr">{{ label() }}: </span>
    }
    <span class="naif-badge__text"><ng-content /></span>
    @if (time(); as t) {
      <span class="naif-badge__as-of">
        · {{ words.asOf.head
        }}<time [attr.datetime]="t.iso" [naifTooltip]="t.iso">{{ t.local }}</time
        >{{ words.asOf.tail }}</span
      >
    } @else if (old()) {
      <span class="naif-badge__as-of"> · {{ words.outOfDate }}</span>
    }`,
  host: {
    class: 'naif-badge',
    '[class.naif-badge--neutral]': "shown() === 'neutral'",
    '[class.naif-badge--accent]': "shown() === 'accent'",
    '[class.naif-badge--success]': "shown() === 'success'",
    '[class.naif-badge--warning]': "shown() === 'warning'",
    '[class.naif-badge--critical]': "shown() === 'critical'",
    '[class.naif-badge--off]': "shown() === 'off'",
    '[class.naif-badge--pending]': "shown() === 'pending'",
    '[class.naif-badge--unknown]': "shown() === 'unknown'",
    '[class.naif-badge--rollup]': 'rollup()',
    '[class.naif-badge--stale]': 'old()',
    // UIStruct's class, a hook for UIStruct applications (K-69): the tone
    // itself is taken and not drawn.
    '[class.naif-badge--tone]': '!!tone()',
  },
  styles: [
    `
      .naif-badge {
        white-space: nowrap;
        --naif-badge-mark: var(--nf-text-tertiary);
      }
      /* The dot: 6px, a hair above the baseline, 7px before the words. */
      .naif-badge__mark {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-inline-end: 7px;
        border-radius: 50%;
        background: var(--naif-badge-mark);
        vertical-align: 1px;
      }
      /* A badge that carries its own icon or dot already says its kind; a
         mark beside it would be a second mark for the same thing. */
      .naif-badge:has(> .naif-badge__text > :is(naif-icon, svg, naif-status-dot))
        > .naif-badge__mark {
        display: none;
      }
      .naif-badge__as-of {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      .naif-badge__sr {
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

      /* neutral: a grey dot; neutral words */
      .naif-badge--neutral {
        color: var(--nf-text-primary);
      }
      /* success: the green dot; the words stay neutral */
      .naif-badge--success {
        color: var(--nf-text-primary);
        --naif-badge-mark: var(--nf-status-ok);
      }
      /* accent (info, saved): the accent dot; neutral words */
      .naif-badge--accent {
        color: var(--nf-text-primary);
        --naif-badge-mark: var(--nf-accent);
      }
      /* pending: the accent dot and the accent's word */
      .naif-badge--pending {
        color: var(--nf-accent);
        font-weight: 500;
        --naif-badge-mark: var(--nf-accent);
      }
      /* off: a ring — what is closed */
      .naif-badge--off {
        color: var(--nf-text-tertiary);
        --naif-badge-mark: var(--nf-text-tertiary);
      }
      .naif-badge--off .naif-badge__mark {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-badge-mark);
      }
      /* warning, critical: the threshold is passed; the words take the colour */
      .naif-badge--warning {
        color: var(--nf-status-watch);
        font-weight: 500;
        --naif-badge-mark: var(--nf-status-watch);
      }
      .naif-badge--critical {
        color: var(--nf-status-critical);
        font-weight: 500;
        --naif-badge-mark: var(--nf-status-critical);
      }
      /* unknown and stale: a dashed ring, quiet words — never green */
      .naif-badge--unknown {
        color: var(--nf-text-tertiary);
        font-weight: 400;
        --naif-badge-mark: var(--nf-text-tertiary);
      }
      .naif-badge--unknown .naif-badge__mark {
        background: transparent;
        border: 1px dashed var(--naif-badge-mark);
      }
      /* rollup: a ring in the worst child's colour — trouble inside, not
         here; the object's own words stay as they are, unless stale */
      .naif-badge--rollup:not(.naif-badge--stale) {
        color: inherit;
        font-weight: inherit;
      }
      .naif-badge--rollup:not(.naif-badge--unknown) .naif-badge__mark {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-badge-mark);
      }

      /* Forced colours: the mark keeps its shape — dot, ring or dashed ring —
         in the text colour; the words say the rest. What the theme greys for
         its meaning (off, unknown, stale) is the system's grey. */
      @media (forced-colors: active) {
        .naif-badge__mark {
          forced-color-adjust: none;
          --naif-badge-mark: CanvasText;
        }
        .naif-badge:is(.naif-badge--off, .naif-badge--unknown) {
          color: GrayText;
        }
        .naif-badge:is(.naif-badge--off, .naif-badge--unknown) .naif-badge__mark {
          --naif-badge-mark: GrayText;
        }
      }
    `,
  ],
})
export class NaifBadge {
  private readonly locale = inject(LOCALE_ID);

  constructor() {
    // Dev only: a component written the way a sibling is written compiles
    // and draws the default; say so (UIStruct's check). Guarded inline, so
    // a production build drops the call.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostInputs(host, 'naif-badge', {
          status: 'neutral, accent, success, warning, critical',
          tone: 'a colour of its own (taken, not drawn)',
          label: 'accessible text',
        });
    });
  }

  /**
   * The state, in UIStruct's words; the words are projected. Naif's own
   * states (`off`, `pending`, `unknown`) are taken here too.
   */
  readonly status: InputSignal<NaifBadgeStatus | NaifStatusExtra> = input<
    NaifBadgeStatus | NaifStatusExtra
  >('neutral');
  /** UIStruct's filled chip. Taken, not drawn: a badge is a dot and a word, never a block. */
  readonly solid = input(false, { transform: booleanAttribute });
  /** UIStruct's colour of the app's own. Taken, not drawn: colour is state (spec §9). */
  readonly tone = input('');
  /** A ring in the state's colour: the worst state among closed children. */
  readonly rollup = input(false, { transform: booleanAttribute });
  /** The data is older than it should be: drawn as unknown, whatever the state. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the state was last observed (a Date or an ISO 8601 string). */
  readonly asOf = input<Date | string | null | undefined>(undefined);
  /** The state word for a screen reader, when the projected words do not say it. */
  readonly label = input('');

  /** Stale: given, or inherited — a stale card's context, a grid whose refresh failed. */
  private readonly around = inject(NAIF_STALE, { optional: true });
  protected readonly old = computed(() => this.stale() || !!this.around?.());
  /** The state as drawn: stale data is never shown as it was. */
  protected readonly shown = computed<NaifBadgeStatus | NaifStatusExtra>(() =>
    this.old() ? 'unknown' : this.status(),
  );

  protected readonly words = inject(NAIF_TEXT);

  /** HH:mm in the user's time zone — with the day when not today — and the instant in UTC. */
  protected readonly time = computed(() => naifMoment(this.asOf(), this.locale));
}
