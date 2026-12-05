import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';

/**
 * A line that parts two runs of content (UIStruct `strct-divider`, decision
 * K-54). Horizontal by default; `orientation="vertical"` stands it up
 * between inline things. A word projected into a horizontal one stands in its middle, a
 * LABEL between two lines — "or" between two ways of signing in.
 *
 *   <naif-divider />
 *   <naif-divider>or</naif-divider>
 *   <naif-divider orientation="vertical" />
 *
 * The line comes from where it stands, as a list's does (K-42): on the page
 * `line-rule`; inside a card, a sheet, a dialog, a wizard or the sign-in
 * form's column `line-divider`, the line that parts an object inside.
 * The word is set in capitals, so its holder carries the right `lang`.
 */
@Component({
  selector: 'naif-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<span class="naif-divider__label"><ng-content /></span>`,
  host: {
    class: 'naif-divider',
    role: 'separator',
    '[class.naif-divider--vertical]': "shown() === 'vertical'",
    '[attr.aria-orientation]': 'shown()',
  },
  styles: [
    `
      .naif-divider {
        --naif-divider-line: var(--nf-line-rule);
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        color: var(--nf-text-tertiary);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
      }
      :is(
          .naif-card,
          .naif-object-card,
          .naif-sheet,
          .naif-modal,
          .naif-wizard,
          .naif-sign-in__main
        )
        .naif-divider {
        --naif-divider-line: var(--nf-line-divider);
      }
      .naif-divider::before,
      .naif-divider::after {
        content: '';
        flex: 1;
        border-top: 1px solid var(--naif-divider-line);
      }
      .naif-divider__label:empty {
        display: none;
      }
      .naif-divider:has(> .naif-divider__label:empty) {
        gap: 0;
      }
      /* Upright: a 1 px line as tall as the line of text it stands in. */
      .naif-divider--vertical {
        display: inline-block;
        align-self: stretch;
        width: 0;
        min-height: 1em;
        margin: 0 2px;
        border-inline-start: 1px solid var(--naif-divider-line);
        vertical-align: middle;
      }
      .naif-divider--vertical::before,
      .naif-divider--vertical::after,
      .naif-divider--vertical > .naif-divider__label {
        display: none;
      }
      @media (forced-colors: active) {
        .naif-divider {
          --naif-divider-line: CanvasText;
        }
      }
    `,
  ],
})
export class NaifDivider {
  /** `vertical`: an upright line between inline things, in place of a level one. */
  readonly orientation = input<'horizontal' | 'vertical' | undefined>(undefined);
  /** UIStruct's name for {@link orientation}: `vertical` is `orientation="vertical"`. */
  readonly vertical = input(false, { transform: booleanAttribute });

  protected readonly shown = computed(
    () => this.orientation() ?? (this.vertical() ? 'vertical' : 'horizontal'),
  );
}
