import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
} from '@angular/core';

/** The roles a mark of words may take, by their size in px (the label is a LABEL's alone). */
const ROLES: readonly (readonly [string, number])[] = [
  ['small', 12],
  ['control', 13],
  ['body', 14],
  ['name', 15],
  ['heading', 16],
  ['value-s', 18],
  ['section', 20],
  ['value', 22],
  ['title', 26],
  ['kpi', 40],
];

/** The role nearest a size in px; between two, the smaller. */
function naifNearestTypeRole(px: number): string {
  if (!Number.isFinite(px)) return 'name';
  let best = ROLES[0];
  for (const role of ROLES) if (Math.abs(role[1] - px) < Math.abs(best[1] - px)) best = role;
  return best[0];
}

/**
 * A word repeated across what it covers, on a slant (UIStruct
 * `strct-watermark`, decision K-54): the marking of a classified or internal
 * console — "CONFIDENTIAL", "ops@corp · 2026-12-04".
 *
 *   <naif-watermark text="CONFIDENTIAL"> …the page… </naif-watermark>
 *
 * The words are an SVG pattern laid over the content, in the primary ink at
 * a faint opacity, set in the type of a name (15/600) — the page's own font
 * and colours, so the mark turns with the theme. UIStruct's `fontSize` is
 * taken and drawn in the nearest of the type roles (K-61 rule 5): 12 the
 * small type, 22 a value's, 40 a KPI's — type comes from a role, never a
 * number of px. The layer lets the pointer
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
            [attr.data-naif-type]="typeRole()"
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
      /* UIStruct's fontSize, as the nearest role. */
      .naif-watermark__text[data-naif-type='small'] {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
      }
      .naif-watermark__text[data-naif-type='control'] {
        font: var(--nf-type-control);
        letter-spacing: var(--nf-type-control-tracking);
      }
      .naif-watermark__text[data-naif-type='body'] {
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
      }
      .naif-watermark__text[data-naif-type='heading'] {
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
      }
      .naif-watermark__text[data-naif-type='value-s'] {
        font: var(--nf-type-value-s);
        letter-spacing: var(--nf-type-value-s-tracking);
      }
      .naif-watermark__text[data-naif-type='section'] {
        font: var(--nf-type-section);
        letter-spacing: var(--nf-type-section-tracking);
      }
      .naif-watermark__text[data-naif-type='value'] {
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
      }
      .naif-watermark__text[data-naif-type='title'] {
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
      }
      .naif-watermark__text[data-naif-type='kpi'] {
        font: var(--nf-type-kpi);
        letter-spacing: var(--nf-type-kpi-tracking);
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
  /**
   * UIStruct's size of the words in px, drawn in the nearest type role:
   * 15, the default, is a name's (15/600).
   */
  readonly fontSize = input(15);

  /** The role the words are set in; the name's, the default, writes none. */
  protected readonly typeRole = computed(() => {
    const role = naifNearestTypeRole(this.fontSize());
    return role === 'name' ? null : role;
  });

  protected readonly half = computed(() => this.gap() / 2);
  protected readonly turn = computed(() => `rotate(${this.angle()} ${this.half()} ${this.half()})`);
}
