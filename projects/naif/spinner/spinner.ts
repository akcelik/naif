import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NaifLoadingLine, naifDelayed } from '@akcelik/naif/loading-line';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** The spinner's footprint: small (beside a word), medium, large (alone in a panel). */
export type NaifSpinnerSize = 'sm' | 'md' | 'lg';

/**
 * UIStruct's spinner, under its own name (K-67): a place that is loading,
 * drawn the Naif way. Naif has no turning ring (spec §19); what moves here is
 * the loading line, the same 2px accent stroke as under a grid's band, in a
 * small box of its own.
 *
 *   <naif-spinner size="sm" />
 *   <naif-spinner caption="Reading the inventory…" />
 *
 * Without a caption it is an inline box, its footprint by `size`, the line
 * across its middle. With one, the words stand on the line, which runs the
 * width of the words — a band and its lower edge.
 *
 * Like every loading mark it waits `--nf-delay-loading` (400 ms) before it
 * shows, and keeps its place meanwhile, so nothing moves when it appears; a
 * load that ends sooner shows nothing. `[delayed]="false"` shows it at once.
 *
 * `role="progressbar"` with no value, named by the caption, else `label`,
 * else the words' "Loading". Where the content's own place can say it, the
 * state component says it better (`naif-empty-state variant="loading"`).
 */
@Component({
  selector: 'naif-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifLoadingLine],
  template: `
    @if (caption()) {
      <span class="naif-spinner__caption">{{ caption() }}</span>
    }
    <naif-loading-line class="naif-spinner__line" active [delayed]="false" aria-hidden="true" />
  `,
  host: {
    class: 'naif-spinner',
    role: 'progressbar',
    '[attr.aria-label]': 'caption() || label() || words.loading',
    '[class.naif-spinner--sm]': "size() === 'sm'",
    '[class.naif-spinner--lg]': "size() === 'lg'",
    '[class.naif-spinner--captioned]': '!!caption()',
    '[class.naif-spinner--waiting]': '!shown()',
  },
  styles: [
    `
      /* A box of its own: the line across its middle. The box is there from
         the start; only its ink waits. */
      .naif-spinner {
        --naif-spinner-inline: var(--nf-space-48);
        --naif-spinner-block: var(--nf-space-24);
        display: inline-grid;
        align-content: center;
        inline-size: var(--naif-spinner-inline);
        block-size: var(--naif-spinner-block);
        vertical-align: middle;
      }
      .naif-spinner--sm {
        --naif-spinner-inline: var(--nf-space-28);
        --naif-spinner-block: var(--nf-icon-m);
      }
      .naif-spinner--lg {
        --naif-spinner-inline: var(--nf-space-64);
        --naif-spinner-block: var(--nf-space-36);
      }
      /* With words: they stand on the line, and the line is as wide as they are. */
      .naif-spinner--captioned {
        row-gap: var(--nf-space-4);
        inline-size: auto;
        block-size: auto;
      }
      .naif-spinner__caption {
        font: var(--nf-type-small);
        color: var(--nf-text-secondary);
      }
      /* Before --nf-delay-loading: in its place, unseen and unsaid. */
      .naif-spinner--waiting {
        visibility: hidden;
      }
    `,
  ],
})
export class NaifSpinner {
  /** Its footprint: `sm` beside a word, `md` (the default), `lg` alone in a panel. */
  readonly size = input<NaifSpinnerSize>('md');
  /** The progress bar's name, when there is no caption. Empty: the words' "Loading". */
  readonly label = input('');
  /**
   * Words on the line — "Reading the inventory…". They are its name too, so
   * it is not announced as "Loading" while it says something else.
   */
  readonly caption = input('');
  /** Wait `--nf-delay-loading` before showing (the default); false shows at once. */
  readonly delayed = input(true, { transform: booleanAttribute });

  protected readonly words = inject(NAIF_TEXT);
  private readonly late = naifDelayed(() => true);
  /**
   * True while it is on screen.
   * @internal
   */
  readonly shown = computed(() => !this.delayed() || this.late());
}
