import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import {
  ɵnaifFocusBack as naifFocusBack,
  ɵnaifTabbables as naifTabbables,
  ɵnaifWrapTab as naifWrapTab,
} from '@akcelik/naif/core';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** One step of a tour. `target` is a CSS selector; `null` sets the card in the middle of the screen. */
export interface NaifTourStep {
  target: string | null;
  title: string;
  body: string;
}

let nextId = 0;

/**
 * A tour (UIStruct `strct-tour`, decision K-52): a few cards over the live
 * page, each next to the thing it speaks of — what is new, or where to begin.
 *
 *   <naif-tour [(open)]="touring" [steps]="steps" (finished)="seen()" />
 *
 * Each step finds its `target` when it shows, scrolls it into view and
 * lifts it out of the dimmed page: the scrim covers everything but the
 * target, which stands in a mat of the ground's colour as a layer does
 * (spec §17, K-9) — no ring and no arrow. The card is a layer next to it,
 * the mats meeting (K-13); a step with no target sets the card in the
 * middle of a dimmed screen.
 *
 * The card is a named dialog. The focus goes to its Next (Done on the last
 * step) at each step and is held inside; the arrows step — mirrored in a
 * right-to-left page, stopping at the ends — Home and End go to the ends,
 * Esc and Skip end it (`closed`; UIStruct's `dismissed` too), the last Done
 * finishes it (`finished`), and the focus goes back to where it was. A press anywhere off the card ends it too. Nothing
 * moves: the card and the light change places at once.
 *
 * `inline` draws its first card in the flow of the page, with no scrim —
 * for documentation and tests.
 */
@Component({
  selector: 'naif-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `
    @if ((open() || inline()) && current(); as step) {
      @if (!inline()) {
        <div class="naif-tour__catch" [class.naif-tour__catch--dim]="!spot()"></div>
      }
      @if (spot(); as r) {
        <div
          class="naif-tour__spot"
          [style.top.px]="r.top"
          [style.left.px]="r.left"
          [style.width.px]="r.width"
          [style.height.px]="r.height"
        ></div>
      }
      <div
        #card
        class="naif-layer naif-tour__card"
        [class.naif-tour__card--center]="!spot() && !inline()"
        [class.naif-layer--inline]="inline()"
        role="dialog"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="bodyId"
        (keydown)="onKey($event)"
      >
        <div class="naif-tour__count" [attr.lang]="words.lang">{{ count() }}</div>
        <h2 class="naif-tour__title" [id]="titleId">{{ step.title }}</h2>
        <p class="naif-tour__body" [id]="bodyId">{{ step.body }}</p>
        <div class="naif-tour__nav">
          <button naif-button variant="flat" size="sm" (click)="close()">
            {{ skipLabel() || words.skip }}
          </button>
          <span class="naif-tour__grow"></span>
          @if (index() > 0) {
            <button naif-button size="sm" (click)="prev()">{{ backLabel() || words.back }}</button>
          }
          <button naif-button variant="primary" size="sm" class="naif-tour__next" (click)="next()">
            {{ last() ? doneLabel() || words.done : nextLabel() || words.next }}
          </button>
        </div>
      </div>
    }
  `,
  host: { class: 'naif-tour', '(click)': 'onClick($event)' },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* Catches every press off the card; dims the page when no target does. */
      .naif-tour__catch {
        position: fixed;
        inset: 0;
        z-index: var(--nf-z-dialog);
        background: transparent;
      }
      .naif-tour__catch--dim {
        background: var(--nf-overlay-scrim);
      }
      /* The target in the light: the scrim everywhere else, starting 6 px
         out, so the target keeps a strip of its own page round it. No mat
         and no frame of the ground's colour (K-79): the box is the target's
         and its padding, and the scrim is spread from its edge. */
      .naif-tour__spot {
        position: fixed;
        z-index: var(--nf-z-dialog);
        box-sizing: content-box;
        margin: calc(-1 * var(--nf-overlay-mat));
        padding: var(--nf-overlay-mat);
        pointer-events: none;
        box-shadow: 0 0 0 100vmax var(--nf-overlay-scrim);
      }
      .naif-tour__card.naif-layer {
        z-index: var(--nf-z-dialog);
        width: min(var(--nf-menu-max-w), calc(100vw - 16px));
        padding: 14px 16px 12px;
      }
      .naif-tour__card.naif-layer--inline {
        z-index: auto;
        /* In the page, as wide as its box allows, not the window. */
        width: min(var(--nf-menu-max-w), 100%);
      }
      .naif-tour__card--center.naif-layer {
        inset: 0;
        height: fit-content;
        margin: auto;
      }
      .naif-tour__count {
        margin-bottom: 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-tour__title {
        margin: 0 0 6px;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
      }
      .naif-tour__body {
        margin: 0 0 14px;
        color: var(--nf-text-secondary);
      }
      .naif-tour__nav {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .naif-tour__grow {
        flex: 1;
      }
      @media (forced-colors: active) {
        .naif-tour__spot {
          box-shadow: none;
          outline: 1px solid Highlight;
          outline-offset: 0;
        }
      }
    `,
  ],
})
export class NaifTour {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  /** Showing or not; bind `[(open)]`. Each opening starts at the first step. */
  readonly open = model(false);
  /** The steps, in order. */
  readonly steps = input.required<NaifTourStep[]>();
  /** The forward button's words. Empty: the words' "Next". */
  readonly nextLabel = input('');
  /** The backward button's words. Empty: the words' "Back". */
  readonly backLabel = input('');
  /** The way out's words. Empty: the words' "Skip". */
  readonly skipLabel = input('');
  /** The last step's forward button. Empty: the words' "Done". */
  readonly doneLabel = input('');
  /** Its first card drawn in the page, with no scrim and no layer: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** The last step's Done was pressed. */
  readonly finished = output<void>();
  /** Esc, Skip or a press off the card ended it before the end. */
  readonly closed = output<void>();
  /** UIStruct's name for {@link closed}. */
  readonly dismissed = output<void>();

  protected readonly index = signal(0);
  protected readonly titleId = `naif-tour-title-${++nextId}`;
  protected readonly bodyId = `naif-tour-body-${nextId}`;
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  /** Bumped on each step, scroll and resize, to measure the target again. */
  private readonly tick = signal(0);
  private opener: HTMLElement | null = null;
  private focusDue = false;
  private layer: NaifLayer | null = null;

  protected readonly current = computed(() => this.steps()[this.index()] ?? null);
  protected readonly last = computed(() => this.index() >= this.steps().length - 1);
  protected readonly count = computed(() =>
    this.words.stepOf(
      this.numbers.format(this.index() + 1),
      this.numbers.format(this.steps().length),
    ),
  );

  private target(): Element | null {
    const selector = this.current()?.target;
    return selector ? this.doc.querySelector(selector) : null;
  }

  /** The target's box on the screen, or null for a card in the middle. */
  protected readonly spot = computed(() => {
    this.tick();
    if (!this.open()) return null;
    const box = this.target()?.getBoundingClientRect();
    return box ? { top: box.top, left: box.left, width: box.width, height: box.height } : null;
  });

  constructor() {
    effect(() => {
      const open = this.open();
      untracked(() => (open ? this.begin() : this.end()));
    });
    // The card goes next to its target, where the light ends; at the screen's edge it turns.
    afterRenderEffect(() => {
      const card = this.inline() ? undefined : this.card()?.nativeElement;
      const spot = this.spot();
      this.index(); // each step, even from the middle to the middle, sets the focus
      untracked(() => {
        if (this.layer && this.layer.panel !== card) {
          this.layer.destroy();
          this.layer = null;
        }
        if (!card) return;
        this.layer ??= new NaifLayer(card, {
          anchor: () => (this.spot() ? this.target() : null),
          placement: { side: 'below', align: 'start' },
          closeOnScroll: false,
        });
        if (!spot) {
          card.style.top = '';
          card.style.left = '';
          card.removeAttribute('data-naif-side');
        }
        this.layer.open();
        if (this.focusDue) {
          this.focusDue = false;
          (card.querySelector<HTMLElement>('.naif-tour__next') ?? naifTabbables(card)[0])?.focus();
        }
      });
    });
    const view = this.doc.defaultView;
    const reflow = () => {
      if (this.open()) this.tick.update((n) => n + 1);
    };
    view?.addEventListener('resize', reflow);
    view?.addEventListener('scroll', reflow, true);
    inject(DestroyRef).onDestroy(() => {
      view?.removeEventListener('resize', reflow);
      view?.removeEventListener('scroll', reflow, true);
      this.layer?.destroy();
      if (this.opener) this.end();
    });
  }

  /** End it before the end, as Skip does: `closed`. */
  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.closed.emit();
    this.dismissed.emit();
  }

  protected next(): void {
    if (this.last()) {
      this.open.set(false);
      this.finished.emit();
      return;
    }
    this.go(this.index() + 1);
  }

  protected prev(): void {
    this.go(Math.max(0, this.index() - 1));
  }

  private begin(): void {
    const active = this.doc.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    this.go(0);
  }

  private end(): void {
    const back = this.opener;
    this.opener = null;
    this.focusDue = false;
    if (back) naifFocusBack(back, this.doc);
  }

  /** Show step `i`: its target into view, measured again, the focus on Next. */
  private go(i: number): void {
    this.index.set(i);
    this.focusDue = true;
    afterNextRender(
      () => {
        const target = this.target();
        (target as HTMLElement | null)?.scrollIntoView?.({ block: 'center' });
        this.tick.update((n) => n + 1);
      },
      { injector: this.injector },
    );
  }

  protected onKey(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Escape':
        // A layer under it (a dialog, a drawer) never hears it.
        event.preventDefault();
        event.stopPropagation();
        this.close();
        break;
      case 'Tab':
        naifWrapTab(event, event.currentTarget as HTMLElement);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        // Forward in the text's direction; they stop at the ends, only Done finishes.
        event.preventDefault();
        const view = this.doc.defaultView;
        const rtl = view?.getComputedStyle(event.currentTarget as Element).direction === 'rtl';
        const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        const to = Math.min(Math.max(this.index() + step, 0), this.steps().length - 1);
        if (to !== this.index()) this.go(to);
        break;
      }
      case 'Home':
      case 'End':
        event.preventDefault();
        this.go(event.key === 'End' ? this.steps().length - 1 : 0);
        break;
    }
  }

  /** A press off the card ends it. */
  protected onClick(event: MouseEvent): void {
    const t = event.target;
    if (t instanceof Element && t.classList.contains('naif-tour__catch')) this.close();
  }
}
