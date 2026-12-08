import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  type InputSignal,
} from '@angular/core';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';

/** Stands at the end, over the actions: a tag, a status, a time. */
@Directive({ selector: '[naifHeroMeta]' })
export class NaifHeroMeta {}

/** Stands at the end, under the meta: the hero's buttons. */
@Directive({ selector: '[naifHeroActions]' })
export class NaifHeroActions {}

const ICON: Record<NaifStatus, NaifIconKey> = {
  neutral: 'info',
  accent: 'info',
  success: 'success',
  warning: 'warning',
  critical: 'critical',
};

let next = 0;

/**
 * A page's verdict in one place (UIStruct `strct-hero`, decision K-54):
 * "High availability is on", "All hosts in sync", "Backup is failing" — an
 * icon in its tile, a heading, a sentence or two, and at the end what
 * belongs with it (`[naifHeroMeta]`) and what can be done (`[naifHeroActions]`).
 *
 *   <naif-hero status="success" icon="shield" title="High availability is on">
 *     The standby node takes over if this one fails.
 *     <naif-tag naifHeroMeta>HA on</naif-tag>
 *     <button naif-button naifHeroActions size="sm">Switch over</button>
 *   </naif-hero>
 *
 * - A sheet on the page, lifted by its shadow (K-80), 18 px in. Not
 *   an alert (that is `naif-alert`, the state component or a toast).
 * - The state is the icon's: its glyph tile, 1 px frame, the icon in the
 *   state's colour. `critical` lays the hero on the danger's quiet plate
 *   (`fill-critical-quiet`), as the sign-in page's critical band. There is
 *   no tinted plate for the other states, and no coloured rail: colour is
 *   state, and the icon carries it with its shape.
 * - `accent` draws as the info state (the accent dot of spec §9).
 * - The heading is an `h2` and names the hero (`aria-labelledby`).
 *   `critical` is an `alert`; `live` makes any hero a polite `status`
 *   (`live="polite"`: a verdict a page renders as it opens should not
 *   interrupt), or an `alert` (`live="assertive"`).
 * - Where the hero is narrow the end wraps under the words.
 */
@Component({
  selector: 'naif-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `
    <span class="naif-hero__chip" aria-hidden="true">
      <naif-icon [name]="resolvedIcon()" [size]="dense() ? 15 : 24" />
    </span>
    <div class="naif-hero__text">
      <h2 class="naif-hero__title naif-hero__heading" [id]="headingId">{{ shownTitle() }}</h2>
      <div class="naif-hero__desc"><ng-content /></div>
    </div>
    <div class="naif-hero__aside">
      <div class="naif-hero__meta"><ng-content select="[naifHeroMeta]" /></div>
      <div class="naif-hero__actions"><ng-content select="[naifHeroActions]" /></div>
    </div>
  `,
  host: {
    class: 'naif-hero',
    '[attr.data-status]': 'status()',
    '[class.naif-hero--dense]': 'dense()',
    '[attr.role]': 'liveRole()',
    '[attr.aria-labelledby]': 'headingId',
    // The title is the hero's words, never a native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      .naif-hero {
        --naif-hero-ink: var(--nf-text-secondary);
        container: naif-hero / inline-size;
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 12px 16px;
        padding: 18px var(--nf-card-pad-x);
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-hero--dense {
        gap: 8px 12px;
        padding: 12px 16px;
      }
      .naif-hero[data-status='accent'] {
        --naif-hero-ink: var(--nf-accent);
      }
      .naif-hero[data-status='success'] {
        --naif-hero-ink: var(--nf-status-ok);
      }
      .naif-hero[data-status='warning'] {
        --naif-hero-ink: var(--nf-status-watch);
      }
      .naif-hero[data-status='critical'] {
        --naif-hero-ink: var(--nf-status-critical);
        background: var(--nf-fill-critical-quiet);
      }
      /* The glyph tile: a square closed by the frame's line, the state's icon in it. */
      .naif-hero__chip {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-glyph-tile-l);
        height: var(--nf-glyph-tile-l);
        border: 1px solid var(--nf-line-frame);
        color: var(--naif-hero-ink);
      }
      .naif-hero--dense .naif-hero__chip {
        width: var(--nf-glyph-tile);
        height: var(--nf-glyph-tile);
      }
      .naif-hero__text {
        display: flex;
        flex: 1 1 280px;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .naif-hero__title {
        margin: 0;
        font: var(--nf-type-section);
        letter-spacing: var(--nf-type-section-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-hero--dense .naif-hero__title {
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
      }
      .naif-hero__desc {
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-hero__desc:empty {
        display: none;
      }
      /* The end: meta over actions; under the words where there is no room. */
      .naif-hero__aside {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        margin-inline-start: auto;
      }
      .naif-hero__meta,
      .naif-hero__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
      }
      .naif-hero__meta:empty,
      .naif-hero__actions:empty {
        display: none;
      }
      .naif-hero__aside:not(:has(> :not(:empty))) {
        display: none;
      }
      @container naif-hero (width < 560px) {
        .naif-hero__aside {
          align-items: stretch;
          width: 100%;
          margin-inline-start: 0;
        }
        .naif-hero__meta,
        .naif-hero__actions {
          justify-content: flex-start;
        }
      }
      @media (forced-colors: active) {
        .naif-hero,
        .naif-hero__chip {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifHero {
  /** The verdict's state: the icon's colour, and the plate when critical. */
  readonly status = input<NaifStatus>('neutral');
  /** The icon; each state has its own when none is given. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** The verdict: the heading, and the hero's name. */
  readonly title = input<string | undefined>(undefined);
  /** UIStruct's name for {@link title}. */
  readonly heading = input<string | undefined>(undefined);
  /** Tighter, for a hero that is not the first thing on the page. */
  readonly dense = input(false, { transform: booleanAttribute });
  /**
   * How it says itself. `true` makes a hero that is not critical a polite
   * `status`, for content that changes after the page opens. `'polite'` and
   * `'assertive'` say it outright, whatever the state: a verdict a page
   * renders as it opens wants `'polite'`, so a critical hero does not
   * interrupt every visit.
   */
  readonly live = input<boolean | 'assertive' | 'polite'>(false, {
    transform: (v: unknown) =>
      v === 'assertive' || v === 'polite' ? v : booleanAttribute(v as string | boolean),
  });

  protected readonly headingId = `naif-hero-${next++}`;
  protected readonly shownTitle = computed(() => this.title() ?? this.heading() ?? '');
  protected readonly resolvedIcon = computed<NaifIconKey>(() => this.icon() || ICON[this.status()]);
  protected readonly liveRole = computed(() => {
    const live = this.live();
    if (live === 'polite') return 'status';
    if (live === 'assertive') return 'alert';
    return this.status() === 'critical' ? 'alert' : live ? 'status' : null;
  });
}
