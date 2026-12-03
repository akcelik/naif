import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Signal,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** The delay before anything says "loading", when the theme gives none (ms). */
const FALLBACK_DELAY = 400;

/** A time token (`400ms`, `0.4s`) read from the theme on `<html>`; `fallback` without one. */
function readDelay(doc: Document, token: string, fallback: number): number {
  const view = doc.defaultView;
  const raw = view ? view.getComputedStyle(doc.documentElement).getPropertyValue(token).trim() : '';
  const m = /^([\d.]+)(ms|s)$/.exec(raw);
  return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : fallback;
}

/**
 * `active`, a moment late (spec §19): true only once `active` has held for
 * `--nf-delay-loading` (400 ms), false again at once when it ends. A load
 * shorter than the delay shows nothing at all — no line, no word. Call it in
 * an injection context; the datagrid, the tree and the state component share
 * it, so their line and their "Loading…" come and go together.
 *
 *   protected readonly showLoading = naifDelayed(() => this.loading());
 */
export function naifDelayed(
  active: () => boolean,
  token = '--nf-delay-loading',
  fallback = FALLBACK_DELAY,
): Signal<boolean> {
  const doc = inject(DOCUMENT);
  const shown = signal(false);
  let timer: ReturnType<typeof setTimeout> | null = null;
  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  effect(() => {
    const on = active();
    untracked(() => {
      if (!on) {
        clear();
        shown.set(false);
        return;
      }
      if (shown() || timer !== null) return;
      timer = setTimeout(
        () => {
          timer = null;
          shown.set(true);
        },
        readDelay(doc, token, fallback),
      );
    });
  });
  inject(DestroyRef).onDestroy(clear);
  return shown.asReadonly();
}

/**
 * The loading line (spec §12, §19): a 2px mark under a band, an accent
 * stroke a third of the width drifting across it in `--nf-motion-loading`
 * (1.2 s, linear) — one of the three things in Naif that move. Under reduced
 * motion it stands still across the whole width at 40% opacity; the words
 * beside it are enough.
 *
 *   <naif-loading-line [active]="loading()" label="Loading virtual machines" />
 *   <naif-loading-line [active]="shown()" [delayed]="false" label="Refreshing" />
 *
 * It appears only after `--nf-delay-loading` (400 ms): a quick load shows
 * nothing. A component that also shows words for the same load ("Loading
 * virtual machines…") times both with one `naifDelayed()` and gives the line
 * `[delayed]="false"`.
 *
 * `role="progressbar"` with no value — indeterminate — named by `label`;
 * while it is not shown it is `hidden`, so nothing is said. The page places
 * it: on the band's lower edge, the full width of the sheet.
 */
@Component({
  selector: 'naif-loading-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<span class="naif-loading-line__stroke"></span>',
  host: {
    class: 'naif-loading-line',
    role: 'progressbar',
    '[attr.aria-label]': 'label() || words.loading',
    '[hidden]': '!shown()',
  },
  styles: [
    `
      /* The mark is the measure, not a frame: 2px, no track of its own — it
         lies on the band's edge. */
      .naif-loading-line {
        position: relative;
        display: block;
        height: var(--nf-mark);
        overflow: hidden;
        pointer-events: none;
      }
      .naif-loading-line[hidden] {
        display: none;
      }
      /* A third of the width, in the accent, from just outside the start to
         just past the end. */
      .naif-loading-line__stroke {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        width: 30%;
        background: var(--nf-accent);
        animation: naif-loading-line var(--nf-motion-loading) infinite;
      }
      /* Right to left, the stroke runs from the right. */
      .naif-loading-line__stroke:dir(rtl) {
        --naif-ltr: -1;
      }
      @keyframes naif-loading-line {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(334% * var(--naif-ltr, 1)));
        }
      }
      /* Stillness: the stroke stops across the whole width, faint. */
      @media (prefers-reduced-motion: reduce) {
        .naif-loading-line__stroke {
          width: 100%;
          opacity: 0.4;
          animation: none;
        }
      }
      /* Forced colours would paint the stroke the canvas: it keeps the
         system's highlight. */
      @media (forced-colors: active) {
        .naif-loading-line__stroke {
          forced-color-adjust: none;
          background: Highlight;
        }
      }
    `,
  ],
})
export class NaifLoadingLine {
  /** Something is loading. */
  readonly active = input(false, { transform: booleanAttribute });
  /** The progress bar's name: "Loading virtual machines", "Refreshing". Empty: the words' "Loading". */
  readonly label = input('');
  protected readonly words = inject(NAIF_TEXT);
  /** Wait `--nf-delay-loading` before showing (the default); false shows at once. */
  readonly delayed = input(true, { transform: booleanAttribute });

  private readonly late = naifDelayed(() => this.active());
  /**
   * True while the line is on screen.
   * @internal
   */
  readonly shown = computed(() => (this.delayed() ? this.late() : this.active()));
}
