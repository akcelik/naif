import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Girih in the line language: the Seljuk star and cross, ruled with nothing
 * but 1px lines. Each star is two squares inscribed in one circle — one
 * square on the axes, one turned 45° — and neighbours meet tip to tip, so the
 * crosses between them are never drawn: they are what the stars leave.
 * Built the way the pattern was, on a square grid with a ruler and compass.
 */
@Component({
  selector: 'app-girih',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <path class="girih__star" [attr.d]="stars()" />
      @if (circles()) {
        <path class="girih__circle" [attr.d]="rings()" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    path {
      fill: none;
      vector-effect: non-scaling-stroke;
      stroke-width: 1;
    }
    .girih__star {
      stroke: var(--nf-line-rule-strong);
    }
    .girih__circle {
      stroke: var(--nf-line-divider);
    }
  `,
})
export class Girih {
  /** Stars across and down. */
  readonly cols = input(12);
  readonly rows = input(3);
  /** Draw the construction circle each star is inscribed in. */
  readonly circles = input(false);

  private readonly pitch = 64;
  protected readonly width = computed(() => this.cols() * this.pitch);
  protected readonly height = computed(() => this.rows() * this.pitch);

  protected readonly stars = computed(() => {
    const p = this.pitch;
    const r = p / 2;
    const k = r / Math.SQRT2;
    const f = (n: number) => +n.toFixed(2);
    let d = '';
    for (let row = 0; row <= this.rows(); row++)
      for (let col = 0; col <= this.cols(); col++) {
        const [x, y] = [col * p, row * p];
        d += `M${f(x + r)} ${f(y)}L${f(x)} ${f(y + r)}L${f(x - r)} ${f(y)}L${f(x)} ${f(y - r)}Z`;
        d += `M${f(x + k)} ${f(y + k)}L${f(x - k)} ${f(y + k)}L${f(x - k)} ${f(y - k)}L${f(x + k)} ${f(y - k)}Z`;
      }
    return d;
  });

  protected readonly rings = computed(() => {
    const p = this.pitch;
    const r = p / 2;
    let d = '';
    for (let row = 0; row <= this.rows(); row++)
      for (let col = 0; col <= this.cols(); col++) {
        const [x, y] = [col * p, row * p];
        d += `M${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}`;
      }
    return d;
  });
}
