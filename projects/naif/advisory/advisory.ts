import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  inject,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifIcon } from '@akcelik/naif/icon';

/** An advisory's state: something wants a look (`watch`), or is already wrong (`critical`). */
export type NaifAdvisoryTone = 'watch' | 'critical';

/**
 * The page's own word of warning (spec §10): the last of the five parts of
 * an object page — a line on the ground, closed by a rule under it.
 *
 *   <naif-advisory>
 *     No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
 *     <a naif-button variant="quiet" href="/policies/qos" icon="arrow-r" iconPosition="end">
 *       Assign policy
 *     </a>
 *   </naif-advisory>
 *
 * - `role="note"`. The 16 px warning triangle and the LABEL "ADVISORY" in the
 *   state's colour, the sentence in the primary ink, a quiet action (a
 *   projected `naif-button`, or any element marked `naifAdvisoryAction`) on
 *   the right; on a narrow page the action wraps under the sentence.
 * - `tone="critical"` for what is already wrong (the critical mark and
 *   colour); there is no neutral or accent tone — an advisory exists because
 *   something is out of the normal, and the accent is for interaction only.
 * - `label` replaces the word "Advisory" (which is English and carries
 *   `lang="en"` for its capitals).
 * - It is not a live region and not an alarm: alarms go to the taskbar.
 */
@Component({
  selector: 'naif-advisory',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<naif-icon class="naif-advisory__icon" [name]="icon()" [size]="16" />
    <span class="naif-advisory__label" [attr.lang]="label() ? null : words.lang">{{
      label() || words.advisory
    }}</span>
    <span class="naif-advisory__text"><ng-content /></span>
    <span class="naif-advisory__action"
      ><ng-content select="[naif-button], [naifAdvisoryAction]"
    /></span>`,
  host: {
    class: 'naif-advisory',
    role: 'note',
    '[class.naif-advisory--critical]': "tone() === 'critical'",
  },
  styles: [
    `
      /* One line on the ground: 8 px above and below, the rule under it. */
      .naif-advisory {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 14px;
        padding: 8px 0;
        border-bottom: 1px solid var(--nf-line-rule);
        color: var(--nf-text-primary);
        --naif-advisory-tone: var(--nf-status-watch);
      }
      .naif-advisory--critical {
        --naif-advisory-tone: var(--nf-status-critical);
      }
      .naif-advisory__icon {
        color: var(--naif-advisory-tone);
      }
      .naif-advisory__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--naif-advisory-tone);
      }
      .naif-advisory__text {
        flex: 0 1 auto;
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        overflow-wrap: anywhere;
      }
      .naif-advisory__action {
        display: inline-flex;
        margin-inline-start: auto;
      }
      .naif-advisory__action:empty {
        display: none;
      }

      /* Under the strip, the tabs or the header of an object page. */
      :is(.naif-page-header, .naif-tabs, .naif-stat-strip) + .naif-advisory {
        margin-top: 20px;
      }
    `,
  ],
})
export class NaifAdvisory {
  protected readonly words = inject(NAIF_TEXT);
  /** `watch` (the default) or `critical`. */
  readonly tone = input<NaifAdvisoryTone>('watch');
  /** The LABEL, in place of "Advisory". */
  readonly label = input('');

  protected readonly icon = computed(() => (this.tone() === 'critical' ? 'critical' : 'warning'));
}
