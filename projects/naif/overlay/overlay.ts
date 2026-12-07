import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  createComponent,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { NAIF_LAYER_STYLES, NaifLayer } from './layer';
import { NaifPlacement } from './position';

/**
 * Where `[naifOverlay]` lays its element against the anchor (UIStruct
 * `StrctOverlayPlacement`): below or above it at its start or its end, or
 * beside it. `start` and `end` follow the text direction; so do `right`
 * and `left`, which are the after and before sides (D-3, K-27).
 */
export type NaifOverlayPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left';

/** UIStruct's sides in Naif's: right and left are the after and before sides, mirrored right to left. */
const PLACEMENTS: Record<NaifOverlayPlacement, NaifPlacement> = {
  'bottom-start': { side: 'below', align: 'start' },
  'bottom-end': { side: 'below', align: 'end' },
  'top-start': { side: 'above', align: 'start' },
  'top-end': { side: 'above', align: 'end' },
  right: { side: 'after', align: 'start' },
  left: { side: 'before', align: 'start' },
};

/**
 * The layer's look for an element of the page's own: a directive holds no
 * styles, so this empty component is made once, for them alone (as the
 * input's are).
 */
@Component({
  selector: 'naif-overlay-styles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  styles: [NAIF_LAYER_STYLES],
})
class NaifOverlayStyles {}

/** Makes the layer's styles once per application. */
@Injectable({ providedIn: 'root' })
class NaifOverlayStyleLoader {
  private readonly injector = inject(EnvironmentInjector);
  private styles: ComponentRef<NaifOverlayStyles> | null = null;

  load(): void {
    this.styles ??= createComponent(NaifOverlayStyles, { environmentInjector: this.injector });
  }
}

/**
 * Lays its element over the page beside an anchor (UIStruct
 * `[strctOverlay]`): a Naif layer (spec §17, K-9) — the sheet with its shadow,
 * in the browser's top layer, so no ancestor's overflow or transform cuts
 * it — placed by `naifPlace`, one mat's width from the anchor unless
 * `naifOverlayGap` says otherwise, and turned to the other side at the edge
 * of the screen. It follows the anchor as the page scrolls and the window
 * resizes; it stays open while the element is there.
 *
 *   <button #trigger naif-button>Port group</button>
 *   @if (open()) {
 *     <div class="port-groups" [naifOverlay]="trigger" naifOverlayPlacement="bottom-end">…</div>
 *   }
 *
 * `right` and `left` are the after and before sides: in a right-to-left
 * page they mirror, as every side in Naif does (D-3, K-27); UIStruct kept
 * them physical. `naifOverlayMatchWidth` makes it at least as wide as the
 * anchor. The look is the layer's (`naif-layer`); the element's own styles
 * may add to it.
 */
@Directive({
  selector: '[naifOverlay]',
  host: { class: 'naif-layer naif-overlay' },
})
export class NaifOverlay {
  private readonly doc = inject(DOCUMENT);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The element it is laid beside. */
  readonly anchor = input.required<HTMLElement>({ alias: 'naifOverlay' });
  /** The side and the end of the anchor; turned at the edge of the screen. */
  readonly placement = input<NaifOverlayPlacement>('bottom-start', {
    alias: 'naifOverlayPlacement',
  });
  /** At least as wide as the anchor: a field's panel. */
  readonly matchWidth = input(false, {
    alias: 'naifOverlayMatchWidth',
    transform: booleanAttribute,
  });
  /** The gap to the anchor, px. Unset: the mat's width (K-13). */
  readonly gap = input<number | undefined>(undefined, { alias: 'naifOverlayGap' });

  private layer: NaifLayer | null = null;

  constructor() {
    inject(NaifOverlayStyleLoader).load();
    afterNextRender(() => {
      // Becoming a layer hides the element for a moment: focus taken inside
      // it as it was drawn (a column's first row) is given back.
      const focused = this.doc.activeElement;
      const placement = () => this.placementNow();
      this.layer = new NaifLayer(this.el, {
        anchor: () => this.anchor(),
        get placement() {
          return placement();
        },
        closeOnScroll: false,
      });
      this.layer.open();
      if (
        focused instanceof HTMLElement &&
        this.el.contains(focused) &&
        focused !== this.doc.activeElement
      )
        focused.focus({ preventScroll: true });
    });
    // A new anchor, side or gap: placed again.
    effect(() => {
      this.placementNow();
      this.anchor();
      untracked(() => this.position());
    });
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  /** Place it again: after its content changed size, or the anchor moved. */
  position(): void {
    this.layer?.reposition();
  }

  private placementNow(): NaifPlacement {
    const gap = this.gap();
    return {
      ...PLACEMENTS[this.placement()],
      matchWidth: this.matchWidth(),
      ...(gap === undefined ? {} : { offset: gap }),
    };
  }
}
