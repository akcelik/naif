import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifQrEcc, naifQrMatrix } from './encoder';

/**
 * A QR code the library draws, with the quiet zone and contrast a scanner
 * needs in every theme (UIStruct `strct-qr`, decision K-54) — not an image
 * the consumer frames on white by hand.
 *
 *   <naif-qr [value]="otpauthUri" label="Scan with your authenticator app" />
 *
 * **Dark modules on a light quiet zone, in both themes:** a code drawn light
 * on dark is one many scanners cannot read. The drawing takes the light
 * theme for itself (`color-scheme: light`), so the modules are the first ink
 * and the quiet zone the sheet, from the tokens, wherever it stands; forced
 * colours leave it as it is. Square, as every Naif corner. Show the secret
 * as text beside it, so enrolment works without a camera.
 *
 * The encoder is Naif's own, without a dependency: byte mode, versions
 * 1–10, the four error-correction levels.
 */
@Component({
  selector: 'naif-qr',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <svg
      class="naif-qr__svg"
      [attr.viewBox]="viewBox()"
      [attr.width]="size()"
      [attr.height]="size()"
      role="img"
      [attr.aria-label]="label() || words.qrCode"
      shape-rendering="crispEdges"
    >
      <rect class="naif-qr__quiet" [attr.width]="span()" [attr.height]="span()" />
      @for (row of rows(); track row.y) {
        @for (run of row.runs; track run.x) {
          <rect
            class="naif-qr__module"
            [attr.x]="run.x"
            [attr.y]="row.y"
            [attr.width]="run.width"
            height="1"
          />
        }
      }
    </svg>
  `,
  host: { class: 'naif-qr' },
  styles: [
    `
      .naif-qr {
        display: inline-flex;
        line-height: 0;
      }
      /* The light theme, whatever the page's: dark on light scans. */
      .naif-qr__svg {
        color-scheme: light;
      }
      .naif-qr__quiet {
        fill: var(--nf-surface-sheet);
      }
      .naif-qr__module {
        fill: var(--nf-text-primary);
      }
      @media (forced-colors: active) {
        .naif-qr__svg {
          forced-color-adjust: none;
        }
      }
    `,
  ],
})
export class NaifQr {
  protected readonly words = inject(NAIF_TEXT);

  /** What the code carries — an `otpauth://` URI, a URL, any text. */
  readonly value = input.required<string>();
  /** Its size in px (the code is square). */
  readonly size = input(176);
  /** The code's name for assistive technology; empty, the words' "QR code". */
  readonly label = input('');
  /** How much of the code a scanner may lose and still read it. */
  readonly errorCorrection = input<NaifQrEcc>('M');
  /** The quiet zone, in modules. Four is what the standard asks for. */
  readonly quietZone = input(4);

  private readonly matrix = computed(() => naifQrMatrix(this.value(), this.errorCorrection()));
  /** The whole drawing's span in modules: the code and its quiet zone. */
  protected readonly span = computed(() => this.matrix().length + this.quietZone() * 2);
  protected readonly viewBox = computed(() => `0 0 ${this.span()} ${this.span()}`);

  /** Dark modules joined into runs along a row: far fewer rects to paint. */
  protected readonly rows = computed(() => {
    const m = this.matrix();
    const pad = this.quietZone();
    return m.map((row, y) => {
      const runs: { x: number; width: number }[] = [];
      let start = -1;
      for (let x = 0; x <= row.length; x++) {
        if (row[x]) {
          if (start < 0) start = x;
        } else if (start >= 0) {
          runs.push({ x: start + pad, width: x - start });
          start = -1;
        }
      }
      return { y: y + pad, runs };
    });
  });
}
