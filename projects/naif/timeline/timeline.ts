import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** Where an entry stands: still to come, where things are now, or how it ended. */
export type NaifTimelineState = 'default' | 'current' | 'success' | 'warning' | 'critical';

/**
 * A run of steps in time, read down (UIStruct `strct-timeline`, decision
 * K-53): a rail with a mark at each entry, the entry's title and its words.
 * A `naif-timeline` with `naif-timeline-item`s, as UIStruct writes it, or a
 * native list:
 *
 *   <ol naif-timeline>
 *     <li naif-timeline-item title="Deployed to production" state="success">14:02 · ops-compute</li>
 *     <li naif-timeline-item title="Running smoke tests" state="current">Started 14:05</li>
 *     <li naif-timeline-item title="Build queued">Waiting for an agent</li>
 *   </ol>
 *
 * Not the ledger (`naif-ledger`), which is the record of what was done; a
 * timeline is a few steps of one thing — a rollout, an incident, a change
 * window — and where it stands.
 */
@Component({
  selector: 'naif-timeline, ol[naif-timeline], ul[naif-timeline]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-timeline',
    // Safari stops reading a list whose markers are gone as a list.
    role: 'list',
  },
  styles: [
    `
      .naif-timeline {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* An entry: the rail's column (the mark on the title's line, the line
         down to the next mark), then the title and the words. */
      .naif-timeline-item {
        display: grid;
        grid-template-columns: var(--nf-dot) minmax(0, 1fr);
        column-gap: 12px;
        font: var(--nf-type-body);
      }
      .naif-timeline-item__rail {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      /* The mark is a status dot (spec §9): filled is what happened, a ring
         what is still to come; the current one is the accent's. */
      .naif-timeline-item__mark {
        flex: none;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        /* On the title's line: half its line-height down, less half the dot. */
        margin-block-start: calc(0.5lh - var(--nf-dot) / 2);
        border-radius: 50%;
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--nf-text-tertiary);
      }
      .naif-timeline-item__line {
        flex: 1;
        width: 1px;
        margin-block: 6px;
        background: var(--nf-line-rule);
      }
      .naif-timeline-item:last-child .naif-timeline-item__line {
        display: none;
      }
      .naif-timeline-item__content {
        min-width: 0;
        padding-block-end: 18px;
      }
      .naif-timeline-item:last-child .naif-timeline-item__content {
        padding-block-end: 0;
      }
      .naif-timeline-item__title {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      .naif-timeline-item__body {
        margin-block-start: 2px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-timeline-item__body:empty {
        display: none;
      }
      .naif-timeline-item--current .naif-timeline-item__mark {
        background: var(--nf-accent);
        box-shadow: none;
      }
      .naif-timeline-item--success .naif-timeline-item__mark {
        background: var(--nf-status-ok);
        box-shadow: none;
      }
      .naif-timeline-item--warning .naif-timeline-item__mark {
        background: var(--nf-status-watch);
        box-shadow: none;
      }
      .naif-timeline-item--critical .naif-timeline-item__mark {
        background: var(--nf-status-critical);
        box-shadow: none;
      }
      /* Past a threshold the words take the colour too (spec §9). */
      .naif-timeline-item--warning .naif-timeline-item__title {
        color: var(--nf-status-watch);
      }
      .naif-timeline-item--critical .naif-timeline-item__title {
        color: var(--nf-status-critical);
      }
      .naif-timeline-item__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Forced colours: the dot keeps its shape in the text colour, the ring
         an edge; the line is the text's. */
      @media (forced-colors: active) {
        .naif-timeline-item__mark {
          forced-color-adjust: none;
          border: 1px solid CanvasText;
          box-shadow: none;
        }
        .naif-timeline-item:not(.naif-timeline-item--default) .naif-timeline-item__mark {
          background: CanvasText;
        }
        .naif-timeline-item__line {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifTimeline {}

/**
 * One entry of a `naif-timeline`: its mark on the rail, its title, and the
 * words projected under it. `state` colours the mark — and the title, past a
 * threshold; a screen reader hears it as a word on the title's line, with
 * the entry's own words ("Root CA, done", "Leaf, failed"), never a state's
 * key and never apart from its entry — an entry with no title says its word
 * alone, before the words under it. The current entry is
 * `aria-current="step"`.
 */
@Component({
  selector: 'naif-timeline-item, li[naif-timeline-item]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<span class="naif-timeline-item__rail" aria-hidden="true">
      <span class="naif-timeline-item__mark"></span>
      <span class="naif-timeline-item__line"></span>
    </span>
    <div class="naif-timeline-item__content">
      <!-- The title in a span of its own: the space between it and the word goes. -->
      <div class="naif-timeline-item__title">
        <span>{{ title() }}</span>
        @if (said(); as s) {
          <span class="naif-timeline-item__sr">{{ s }}</span>
        }
      </div>
      <div class="naif-timeline-item__body"><ng-content /></div>
    </div>`,
  host: {
    class: 'naif-timeline-item',
    // A naif-timeline-item element says it is an item; an li already does.
    '[attr.role]': "element ? 'listitem' : null",
    // The title is an input, not the element's own tooltip (no native title, K-13).
    '[attr.title]': 'null',
    '[attr.aria-current]': "state() === 'current' ? 'step' : null",
    '[class.naif-timeline-item--default]': "state() === 'default'",
    '[class.naif-timeline-item--current]': "state() === 'current'",
    '[class.naif-timeline-item--success]': "state() === 'success'",
    '[class.naif-timeline-item--warning]': "state() === 'warning'",
    '[class.naif-timeline-item--critical]': "state() === 'critical'",
  },
})
export class NaifTimelineItem {
  private readonly words = inject(NAIF_TEXT);
  protected readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName !== 'LI';

  /** The entry's title. */
  readonly title = input.required<string>();
  /** Where it stands. */
  readonly state = input<NaifTimelineState>('default');

  protected readonly stateWord = computed(() => {
    const state = this.state();
    return state === 'success' || state === 'warning' || state === 'critical'
      ? this.words.timeline[state]
      : '';
  });
  /**
   * The state's word as it follows the title, joined to it with no space
   * between (", done"); alone where there is no title.
   */
  protected readonly said = computed(() => {
    const word = this.stateWord();
    return word && this.title() ? `, ${word}` : word;
  });
}
