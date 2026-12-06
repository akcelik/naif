import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { naifCheckHostInputs, type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A dot's size (UIStruct's `StrctStatusDotSize`): `sm` for dense rows, `md` standalone. */
export type NaifStatusDotSize = 'sm' | 'md';

/**
 * A state's mark alone (spec §9): the badge's dot without its words, for an
 * avatar, a menu row, a tile — anywhere a bare dot would otherwise carry the
 * meaning. It never relies on colour alone: the state is also written for a
 * screen reader, `ariaLabel` (UIStruct's `label`) or the state's own word
 * ("Warning").
 *
 *   <naif-status-dot status="success" />
 *   <naif-status-dot status="critical" size="sm" ariaLabel="Node unreachable" />
 *   <naif-status-dot status="warning" variant="ring" ariaLabel="Inconclusive" />
 *
 * `variant="ring"` moves the colour from the fill to the edge: a state that
 * is not an outcome ("Not applicable") reads apart from one without colour.
 * Naif's own states draw as in the badge: `off` a ring, `unknown` a dashed
 * ring, `pending` the accent dot.
 *
 * Both sizes are the one 6 px dot Naif has, and `pulse` adds no motion: the
 * library moves only what it must (spec §5). They are taken, so a page
 * written for UIStruct still compiles.
 */
@Component({
  selector: 'naif-status-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<span class="naif-status-dot__mark" aria-hidden="true"></span
    ><span class="naif-status-dot__sr naif-dot__sr">{{ text() }}</span>`,
  host: {
    class: 'naif-status-dot',
    '[attr.aria-label]': 'null',
    '[class.naif-status-dot--accent]': "status() === 'accent'",
    '[class.naif-status-dot--success]': "status() === 'success'",
    '[class.naif-status-dot--warning]': "status() === 'warning'",
    '[class.naif-status-dot--critical]': "status() === 'critical'",
    '[class.naif-status-dot--off]': "status() === 'off'",
    '[class.naif-status-dot--pending]': "status() === 'pending'",
    '[class.naif-status-dot--unknown]': "status() === 'unknown'",
    '[class.naif-status-dot--sm]': "size() === 'sm'",
    '[class.naif-status-dot--ring]': "variant() === 'ring'",
    '[class.naif-status-dot--pulse]': 'pulse()',
    // UIStruct's classes, as hooks for UIStruct applications (K-69).
    '[class.naif-dot--accent]': "status() === 'accent'",
    '[class.naif-dot--success]': "status() === 'success'",
    '[class.naif-dot--warning]': "status() === 'warning'",
    '[class.naif-dot--critical]': "status() === 'critical'",
  },
  styles: [
    `
      .naif-status-dot {
        display: inline-flex;
        flex: none;
        align-items: center;
        line-height: 0;
        vertical-align: 1px;
        --naif-status-dot-mark: var(--nf-text-tertiary);
      }
      .naif-status-dot__mark {
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-status-dot-mark);
      }
      .naif-status-dot--success {
        --naif-status-dot-mark: var(--nf-status-ok);
      }
      .naif-status-dot:is(.naif-status-dot--accent, .naif-status-dot--pending) {
        --naif-status-dot-mark: var(--nf-accent);
      }
      .naif-status-dot--warning {
        --naif-status-dot-mark: var(--nf-status-watch);
      }
      .naif-status-dot--critical {
        --naif-status-dot-mark: var(--nf-status-critical);
      }
      /* A ring: the state's colour on the edge — what is closed, or a state
         that is not an outcome. */
      .naif-status-dot:is(.naif-status-dot--ring, .naif-status-dot--off) .naif-status-dot__mark {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-status-dot-mark);
      }
      /* unknown: a dashed ring — never green */
      .naif-status-dot--unknown .naif-status-dot__mark {
        background: transparent;
        box-shadow: none;
        border: 1px dashed var(--naif-status-dot-mark);
      }
      .naif-status-dot__sr {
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

      /* Forced colours: the mark keeps its shape — dot, ring or dashed ring —
         in the text colour; what the theme greys is the system's grey. */
      @media (forced-colors: active) {
        .naif-status-dot__mark {
          forced-color-adjust: none;
          --naif-status-dot-mark: CanvasText;
        }
        .naif-status-dot:is(.naif-status-dot--off, .naif-status-dot--unknown)
          .naif-status-dot__mark {
          --naif-status-dot-mark: GrayText;
        }
      }
    `,
  ],
})
export class NaifStatusDot {
  private readonly words = inject(NAIF_TEXT);

  constructor() {
    // Dev only: a component written the way a sibling is written compiles
    // and draws the default; say so (UIStruct's check). Guarded inline, so
    // a production build drops the call.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostInputs(host, 'naif-status-dot', {
          status: 'neutral, accent, success, warning, critical',
          size: 'sm, md',
          variant: 'solid, ring',
          label: 'accessible text',
        });
    });
  }

  /** The state, in UIStruct's words; Naif's own states are taken too. */
  readonly status = input<NaifStatus | NaifStatusExtra>('neutral');
  /** The state for a screen reader; empty says the state's own word ("Warning"). */
  readonly ariaLabel = input('');
  /** The same words written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input('', {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /** UIStruct's name for {@link ariaLabel}. */
  readonly label = input('');
  /** UIStruct's two sizes; both draw Naif's one 6 px dot. */
  readonly size = input<NaifStatusDotSize>('md');
  /** Something happening now. Taken; no motion is added (spec §5). */
  readonly pulse = input(false, { transform: booleanAttribute });
  /** `solid` is an outcome; `ring` a state that is not one (inconclusive, not applicable). */
  readonly variant = input<'solid' | 'ring'>('solid');

  protected readonly text = computed(
    () =>
      this.ariaLabel() ||
      this.ariaLabelAttribute() ||
      this.label() ||
      this.words.statusLabel[this.status()] ||
      '',
  );
}
