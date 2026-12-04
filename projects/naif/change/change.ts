import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A value that changed, as one phrase (UIStruct `strct-change`, decision
 * K-53): "v10.27 → v10.28". The old value is quiet, the arrow is the
 * library's, the new one stands out at 500 — and a screen reader hears a
 * sentence, "from v10.27 to v10.28", not an arrow.
 *
 *   <naif-change from="v10.27" to="v10.28" mono />
 *   <naif-change to="1.4.2" mono />        nothing before: "set to 1.4.2"
 *   <naif-change from="LACP" />            nothing after: "LACP removed", a quiet "—"
 *
 * Right to left the arrow turns with the reading, from the old to the new;
 * each value takes its own direction from its text (`dir="auto"`), so
 * "16 GB" and "v10.27" still read left to right (D-3).
 */
@Component({
  selector: 'naif-change',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `@if (from()) {
      <span class="naif-change__from" dir="auto" aria-hidden="true">{{ from() }}</span>
    }
    <naif-icon class="naif-change__arrow" name="arrow-r" [size]="12" aria-hidden="true" />
    @if (to()) {
      <span class="naif-change__to" dir="auto" aria-hidden="true">{{ to() }}</span>
    } @else {
      <span class="naif-change__gone" aria-hidden="true">{{ removedMark() }}</span>
    }
    <span class="naif-change__sr">{{ sentence() }}</span>`,
  host: {
    class: 'naif-change',
    '[class.naif-change--mono]': 'mono()',
  },
  styles: [
    `
      .naif-change {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        vertical-align: bottom;
      }
      .naif-change--mono {
        font: var(--nf-type-mono);
      }
      .naif-change__from,
      .naif-change__arrow,
      .naif-change__gone {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-change__to {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      /* Right to left, the arrow points from the old to the new. */
      .naif-change__arrow:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-change__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .naif-change__from,
        .naif-change__arrow,
        .naif-change__gone {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifChange {
  protected readonly words = inject(NAIF_TEXT);

  /** The value before. Empty: it did not exist — "→ 1.4.2", "set to 1.4.2". */
  readonly from = input('');
  /** The value after. Empty: it is gone — "1.4.1 → —", "1.4.1 removed". */
  readonly to = input('');
  /** Mono, for versions and identifiers. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** What a screen reader hears for a change. Unset: the words' "from … to …". */
  readonly label = input<((from: string, to: string) => string) | null>(null);
  /** What it hears when there was nothing before. Unset: the words' "set to …". */
  readonly addedLabel = input<((to: string) => string) | null>(null);
  /** What it hears when nothing is left. Unset: the words' "… removed". */
  readonly removedLabel = input<((from: string) => string) | null>(null);
  /** What stands where the new value would be when there is none. */
  readonly removedMark = input('—');

  /** One side or two: the sentence a screen reader hears. */
  protected readonly sentence = computed(() => {
    const from = this.from();
    const to = this.to();
    if (from && to) return (this.label() ?? this.words.change)(from, to);
    if (to) return (this.addedLabel() ?? this.words.changeSet)(to);
    if (from) return (this.removedLabel() ?? this.words.changeRemoved)(from);
    return '';
  });
}
