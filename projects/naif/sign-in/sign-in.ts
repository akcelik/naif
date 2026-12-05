import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  contentChild,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import { NaifGlyph } from '@akcelik/naif/glyph';
import { NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * What this install is, across the top of the sign-in page: "Production ·
 * appliance-01". Read before anything else, by eye and by a screen reader.
 */
@Directive({ selector: '[naifSignInBand]' })
export class NaifSignInBand {}

/** Beside the product's name: what kind of install it is ("Appliance"), a tag. */
@Directive({ selector: '[naifSignInMeta]' })
export class NaifSignInMeta {}

/**
 * A picture in the middle of the product's side: a drawing in
 * `currentColor`, from tokens. Decorative; hidden from a screen reader and
 * on a narrow screen.
 */
@Directive({ selector: '[naifSignInArt]' })
export class NaifSignInArt {}

/** At the foot of the product's side: what the product is, in a sentence or two. */
@Directive({ selector: '[naifSignInAbout]' })
export class NaifSignInAbout {}

/** The band's tone: neutral, or the danger plate where a mistake costs most. */
export type NaifSignInTone = 'neutral' | 'critical';

/**
 * The sign-in page (decision K-48): the one screen with nothing else on it.
 * The product's side on the ground — the brand at the top, a picture in the
 * middle, what the product is at the foot — and the form on a column of
 * sheet at the end. An environment band, when given, runs across the top.
 * Under 720 px the side comes first with its brand and words, the picture
 * goes, and the form follows.
 *
 *   <naif-sign-in product="Console" glyph="app" tone="critical">
 *     <div naifSignInBand>Production · appliance-01</div>
 *     <naif-tag naifSignInMeta>Appliance</naif-tag>
 *     <svg naifSignInArt viewBox="0 0 640 320">…</svg>
 *     <div naifSignInAbout><h2>One console for the estate.</h2><p>…</p></div>
 *     <main>
 *       <form>
 *         <naif-page-header heading="Sign in" … />
 *         <naif-field label="Username"><input naif-input autocomplete="username" /></naif-field>
 *         …
 *         <button naif-button variant="primary" type="submit">Sign in</button>
 *       </form>
 *     </main>
 *   </naif-sign-in>
 *
 * It fills its container, as the shell does: give that a height (`100vh`).
 * The product's side is a `header`, the page's banner; write `main` round
 * the form unless the page already has one. The form column is as wide as
 * a small dialog: a sign-in is a short form.
 */
@Component({
  selector: 'naif-sign-in',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifGlyph],
  template: `<div class="naif-sign-in__frame">
    @if (band()) {
      <section
        class="naif-sign-in__band"
        [class.naif-sign-in__band--critical]="tone() === 'critical'"
        [attr.aria-label]="bandLabel() || text.environment"
      >
        <ng-content select="[naifSignInBand]" />
      </section>
    }
    <header class="naif-sign-in__side">
      <div class="naif-sign-in__brand">
        <naif-glyph [icon]="glyph()" size="lg" />
        <span class="naif-sign-in__product">{{ product() }}</span>
        <ng-content select="[naifSignInMeta]" />
      </div>
      @if (art()) {
        <div class="naif-sign-in__art" aria-hidden="true">
          <ng-content select="[naifSignInArt]" />
        </div>
      }
      <div class="naif-sign-in__about"><ng-content select="[naifSignInAbout]" /></div>
    </header>
    <div class="naif-sign-in__main">
      <div class="naif-sign-in__form"><ng-content /></div>
    </div>
  </div>`,
  host: { class: 'naif-sign-in' },
  styles: [
    `
      /* The page is the ground; the form stands on a column of sheet at the
         end, closed by a line-frame, as the shell's regions are. No picture
         of the library's own: no glow, no gradient, nothing that moves. */
      .naif-sign-in {
        container: naif-sign-in / inline-size;
        display: grid;
        min-height: 100%;
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
      }
      .naif-sign-in__frame {
        display: grid;
        grid-template-columns: minmax(0, 1fr) calc(var(--nf-dialog-w-s) + 96px);
        grid-template-rows: auto minmax(0, 1fr);
        grid-template-areas:
          'band band'
          'side main';
      }

      /* The environment: across both columns, because what this install is
         is not a part of the form or of the product's side. */
      .naif-sign-in__band {
        grid-area: band;
        padding: 8px 16px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        text-align: center;
      }
      .naif-sign-in__band--critical {
        background: var(--nf-fill-critical-quiet);
      }

      .naif-sign-in__side {
        grid-area: side;
        display: flex;
        flex-direction: column;
        gap: 32px;
        min-width: 0;
        padding: 48px;
      }
      .naif-sign-in__brand {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .naif-sign-in__product {
        font: var(--nf-type-section);
        letter-spacing: var(--nf-type-section-tracking);
      }
      /* The picture takes the middle, between the brand and the words, so
         nothing is drawn across either; a drawing in currentColor is quiet. */
      .naif-sign-in__art {
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        justify-content: center;
        min-height: 120px;
        overflow: hidden;
        color: var(--nf-text-tertiary);
      }
      .naif-sign-in__art > * {
        max-width: 100%;
        max-height: 100%;
      }
      .naif-sign-in__about {
        max-width: var(--nf-dialog-w-m);
        margin-top: auto;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-sign-in__about:empty {
        display: none;
      }
      .naif-sign-in__about :where(h1, h2, h3) {
        margin: 0 0 8px;
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
        color: var(--nf-text-primary);
      }
      .naif-sign-in__about :where(p) {
        margin: 0 0 8px;
      }
      .naif-sign-in__about :where(p:last-child) {
        margin-bottom: 0;
      }

      .naif-sign-in__main {
        grid-area: main;
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
        padding: 48px;
        border-inline-start: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }
      .naif-sign-in__form {
        width: 100%;
        max-width: var(--nf-dialog-w-s);
        margin-inline: auto;
      }

      /* Narrow: one column. The side keeps its brand and its words and comes
         first, the order it is read in; the picture goes. */
      @container naif-sign-in (width < 720px) {
        .naif-sign-in__frame {
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: auto auto minmax(0, 1fr);
          grid-template-areas: 'band' 'side' 'main';
        }
        .naif-sign-in__side {
          gap: 16px;
          padding: 24px 16px;
        }
        .naif-sign-in__art {
          display: none;
        }
        .naif-sign-in__about :where(h1, h2, h3) {
          font: var(--nf-type-section);
          letter-spacing: var(--nf-type-section-tracking);
        }
        .naif-sign-in__main {
          justify-content: flex-start;
          padding: 24px 16px 32px;
          border-inline-start: 0;
          border-top: 1px solid var(--nf-line-frame);
        }
      }

      @media (forced-colors: active) {
        .naif-sign-in__band,
        .naif-sign-in__main {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifSignIn {
  protected readonly text = inject(NAIF_TEXT);
  protected readonly band = contentChild(NaifSignInBand);
  protected readonly art = contentChild(NaifSignInArt);

  /** The product's name beside the glyph: "Console". */
  readonly product = input.required<string>();
  /** The glyph in the brand's tile. */
  readonly glyph: InputSignal<NaifIconKey> = input<NaifIconKey>('app');
  /**
   * The band's tone. `critical` lays it on the danger plate, for the install
   * where a mistake costs most; a state beside it (`naif-badge`) carries
   * its own colour on a neutral band.
   */
  readonly tone = input<NaifSignInTone>('neutral');
  /** The band's name, to a screen reader; its words are its value. */
  readonly bandLabel = input('');
}
