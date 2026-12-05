import { type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NAIF_TEXT, NaifText } from '@akcelik/naif/text';
import { NaifBadge } from '@akcelik/naif/badge';

/** What a live view is doing. */
export type NaifLiveState = 'live' | 'connecting' | 'reconnecting' | 'paused' | 'stale';

/** Every word the indicator says; `NaifText.live` gives them by default. */
export type NaifLiveLabels = NaifText['live'];

/**
 * Each state as spec §9 draws it: live is a sound object (the green dot,
 * neutral words); connecting is under way (the accent's dot and word); a
 * lost connection is watched; paused is closed (a ring); stale is unknown —
 * the dashed ring and quiet words, never green or amber.
 */
const STATUS: Record<NaifLiveState, NaifStatus | NaifStatusExtra> = {
  live: 'success',
  connecting: 'pending',
  reconnecting: 'warning',
  paused: 'off',
  stale: 'unknown',
};

/**
 * What a live view is doing, in one place (UIStruct `strct-live-indicator`,
 * decision K-54): "Live · updates every 5 s", "Reconnecting…", "Last
 * updated 3 min ago". A dot that is live and a dot that is merely green are
 * different facts, so the words say which.
 *
 *   <naif-live-indicator state="live" [interval]="5000" />
 *   <naif-live-indicator state="stale" [updatedAt]="lastRead" />
 *
 * - A status (spec §9): a mark and words. The mark does not pulse — Naif
 *   moves in three ways only; "Live" and the dot say it.
 * - Stale data never looks healthy: `stale` is the unknown's dashed ring,
 *   and with `updatedAt` the words carry the time it was read, in the
 *   user's time zone, its UTC in a tooltip (" · as of 11:46").
 * - `role="status"`: a change of state is said politely. The relative time
 *   is read again every 30 s, in the browser only.
 * - The words come from `NaifText.live`; `labels` overrides any of them for
 *   this indicator.
 */
@Component({
  selector: 'naif-live-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifBadge],
  template: `<naif-badge class="naif-live__status" [status]="status()" [asOf]="asOf()"
    ><span class="naif-live__text">{{ text() }}</span></naif-badge
  >`,
  host: {
    class: 'naif-live',
    role: 'status',
    'aria-live': 'polite',
    '[attr.data-state]': 'state()',
  },
  styles: [
    `
      .naif-live {
        display: inline-flex;
        align-items: center;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
    `,
  ],
})
export class NaifLiveIndicator {
  private readonly words = inject(NAIF_TEXT);

  /** What the view is doing. */
  readonly state = input<NaifLiveState>('live');
  /** How often it refreshes, in ms: "Live · updates every 5 s". */
  readonly interval = input<number | null>(null);
  /** When the data last came; `stale` says how long ago, and at what time. */
  readonly updatedAt = input<Date | number | null>(null);
  /** Words for this indicator, over `NaifText.live`. */
  readonly labels = input<Partial<NaifLiveLabels>>({});

  protected readonly status = computed(() => STATUS[this.state()]);
  private readonly L = computed<NaifLiveLabels>(() => ({ ...this.words.live, ...this.labels() }));

  /** Read again every 30 s, so "3 min ago" does not go stale on screen. */
  private readonly now = signal(Date.now());

  constructor() {
    const destroy = inject(DestroyRef);
    // In the browser only: a timer on the server would keep the page from
    // ever being stable.
    afterNextRender(() => {
      this.now.set(Date.now());
      const timer = setInterval(() => this.now.set(Date.now()), 30_000);
      destroy.onDestroy(() => clearInterval(timer));
    });
  }

  /** The time of the last read, said only while the view is stale. */
  protected readonly asOf = computed(() => {
    const at = this.updatedAt();
    if (this.state() !== 'stale' || at == null) return undefined;
    return at instanceof Date ? at : new Date(at);
  });

  protected readonly relative = computed(() => {
    const at = this.updatedAt();
    if (at == null) return '';
    const ms = this.now() - (at instanceof Date ? at.getTime() : at);
    const mins = Math.floor(ms / 60_000);
    if (mins < 1) return this.L().justNow;
    if (mins < 60) return this.L().minutesAgo(mins);
    return this.L().hoursAgo(Math.floor(mins / 60));
  });

  protected readonly text = computed(() => {
    const l = this.L();
    switch (this.state()) {
      case 'live': {
        const ms = this.interval();
        return ms ? l.liveEvery(Math.round(ms / 1000)) : l.live;
      }
      case 'connecting':
        return l.connecting;
      case 'reconnecting':
        return l.reconnecting;
      case 'paused':
        return l.paused;
      case 'stale':
        return l.stale(this.relative());
    }
  });
}
