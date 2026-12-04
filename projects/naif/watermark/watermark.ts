import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
} from '@angular/core';

/**
 * A word repeated across what it covers, on a slant (UIStruct
 * `strct-watermark`, decision K-54): the marking of a classified or internal
 * console — "CONFIDENTIAL", "ops@corp · 2026-12-04".
 *
 *   <naif-watermark text="CONFIDENTIAL"> …the page… </naif-watermark>
 *
 * The words are an SVG pattern laid over the content, in the primary ink at
 * a faint opacity, set in the type of a name (15/600) — the page's own font
 * and colours, so the mark turns with the theme. The layer lets the pointer
 * through: what is under it stays selectable and live. It is decoration
 * (`aria-hidden`): a screen reader is told the classification elsewhere.
 * No image, no data URL and no style written at run time: the text is an
 * ordinary bound text node.
 */
@Component({
  selector: 'naif-watermark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <ng-content />
    <svg class="naif-watermark__layer" aria-hidden="true" focusable="false">
      <defs>
        <pattern
          [attr.id]="patternId"
          patternUnits="userSpaceOnUse"
          [attr.width]="gap()"
          [attr.height]="gap()"
        >
          <text
            class="naif-watermark__text"
            [attr.x]="half()"
            [attr.y]="half()"
            text-anchor="middle"
            dominant-baseline="middle"
            [attr.transform]="turn()"
            [attr.fill-opacity]="opacity()"
          >
            {{ text() }}
          </text>
        </pattern>
      </defs>
      <rect width="100%" height="100%" [attr.fill]="'url(#' + patternId + ')'" />
    </svg>
  `,
  host: { class: 'naif-watermark' },
  styles: [
    `
      .naif-watermark {
        position: relative;
        display: block;
      }
      .naif-watermark__layer {
        position: absolute;
        inset: 0;
        z-index: 1;
        width: 100%;
        height: 100%;
        overflow: hidden;
        pointer-events: none;
        color: var(--nf-text-primary);
      }
      .naif-watermark__text {
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        fill: currentColor;
      }
      @media (forced-colors: active) {
        .naif-watermark__layer {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifWatermark {
  private static next = 0;
  protected readonly patternId = `naif-watermark-${NaifWatermark.next++}`;

  /** The words repeated. */
  readonly text = input.required<string>();
  /** How strongly they show, 0 to 1. */
  readonly opacity = input(0.06);
  /** Their slant in degrees; negative climbs. */
  readonly angle = input(-24);
  /** One tile's side in px: larger spreads the words out. */
  readonly gap = input(220);

  protected readonly half = computed(() => this.gap() / 2);
  protected readonly turn = computed(() => `rotate(${this.angle()} ${this.half()} ${this.half()})`);
}
