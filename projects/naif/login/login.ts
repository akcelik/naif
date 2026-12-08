import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { type NaifStatus } from '@akcelik/naif/core';
import { NaifGlyph } from '@akcelik/naif/glyph';
import { NaifIconKey } from '@akcelik/naif/icon';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** How the sign-in page is laid out. */
export type NaifLoginLayout = 'center' | 'split' | 'full';

/**
 * The sign-in page (decision K-48; UIStruct `strct-login`): the one screen
 * with nothing else on it.
 *
 *   <naif-login layout="full" brandIcon="app" brandName="Console" bandStatus="critical">
 *     <div naifLoginBand>Production · appliance-01</div>
 *     <naif-tag naifLoginBrandMeta>Appliance</naif-tag>
 *     <svg naifLoginArt viewBox="0 0 640 320">…</svg>
 *     <div naifLoginAside><h2>One console for the estate.</h2><p>…</p></div>
 *     <main naifLoginMain>
 *       <form>
 *         <naif-page-header title="Sign in" … />
 *         <naif-field label="Username"><input naif-input autocomplete="username" /></naif-field>
 *         …
 *         <button naif-button variant="primary" type="submit">Sign in</button>
 *       </form>
 *     </main>
 *   </naif-login>
 *
 * - **Three layouts.** `center` (the default) is one column in the middle
 *   of the ground, `maxWidth` wide, for what is written inside. `split` is
 *   the two sides on one lifted sheet, `maxWidth` wide: the product's side on the
 *   ground, the form (`naifLoginMain`) on a column of sheet at the end.
 *   `full` takes the same two sides to the container's edges, the form
 *   column `mainWidth` px (the width of a small dialog and its margins when
 *   unset).
 * - **The product's side** is the page's `header`: the brand — its glyph
 *   (`brandIcon`), its name (`brandName`) and what stands beside them
 *   (`naifLoginBrandMeta`) — a picture in the middle (`naifLoginArt`), and
 *   at the foot a short line (`tagline`), what the product is
 *   (`naifLoginAside`) and a status (`naifLoginStatus`). Naif draws no
 *   picture of its own: no glow, no gradient, nothing that moves; `art`
 *   is accepted and draws nothing.
 * - **The band** (`naifLoginBand`), when anything is written in it, runs
 *   across the top: what this install is, read before anything else. Its
 *   status is said by a status dot before its words; `critical` lays it on
 *   the danger's quiet plate, for the install where a mistake costs most.
 * - Under 720 px the side comes first with its brand and words, the picture
 *   goes, and the form follows.
 *
 * It fills at least the window (`100vh`, the dynamic viewport where there is
 * one), as UIStruct's did, whatever height its container has; a page that
 * draws it in a smaller frame gives it that frame's height itself. Write
 * `main` round the form unless the page already has one.
 */
@Component({
  selector: 'naif-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifGlyph, NaifStatusDot, NgTemplateOutlet],
  template: `<section
      class="naif-login__band"
      [class.naif-login__band--critical]="bandWord() === 'critical'"
      [attr.aria-label]="bandLabel() || text.environment"
    >
      @if (bandDot(); as dot) {
        <naif-status-dot class="naif-login__band-dot" [status]="dot" />
      }
      <ng-content select="[naifLoginBand]" />
    </section>
    <ng-template #content><ng-content /></ng-template>
    @if (mode() === 'center') {
      <div class="naif-login__inner" [style.max-width.px]="maxWidth()">
        <ng-container *ngTemplateOutlet="content" />
      </div>
    } @else {
      <div
        class="naif-login__frame"
        [class.naif-login__card--full]="mode() === 'full'"
        [style.max-width.px]="mode() === 'split' ? maxWidth() : null"
        [style.--naif-login-main]="mode() === 'full' && mainWidth() ? mainWidth() + 'px' : null"
      >
        <header class="naif-login__side">
          <div class="naif-login__brand">
            @if (brandIcon(); as icon) {
              <naif-glyph [icon]="icon" size="lg" />
            }
            @if (brandName()) {
              <span class="naif-login__product">{{ brandName() }}</span>
            }
            <span class="naif-login__meta"><ng-content select="[naifLoginBrandMeta]" /></span>
          </div>
          <div class="naif-login__art" aria-hidden="true">
            <ng-content select="[naifLoginArt]" />
          </div>
          <div class="naif-login__about">
            @if (tagline()) {
              <div class="naif-login__tagline">{{ tagline() }}</div>
            }
            <ng-content select="[naifLoginAside]" />
          </div>
          <div class="naif-login__status"><ng-content select="[naifLoginStatus]" /></div>
        </header>
        <div class="naif-login__main">
          <div class="naif-login__form">
            <ng-content select="[naifLoginMain]" />
            <ng-container *ngTemplateOutlet="content" />
          </div>
        </div>
      </div>
    }`,
  host: {
    class: 'naif-login',
    '[class.naif-login--center]': "mode() === 'center'",
    '[class.naif-login--split]': "mode() === 'split'",
    '[class.naif-login--full]': "mode() === 'full'",
  },
  styles: [
    `
      /* The page is the ground; the form stands on a column of sheet at the
         end, closed by a line-frame, as the shell's regions are. No picture
         of the library's own: no glow, no gradient, nothing that moves.
         The one screen with nothing else on it fills at least the window,
         as UIStruct's did, whatever height the page gave its container:
         the dynamic viewport where there is one, so a phone's toolbar does
         not push the form's foot off the screen. */
      .naif-login {
        container: naif-login / inline-size;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        min-height: 100vh;
        min-height: 100dvh;
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
      }

      /* The environment: across the page, because what this install is is
         not a part of the form or of the product's side. Drawn only when
         something is written in it. */
      .naif-login__band {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 8px 16px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        text-align: center;
      }
      .naif-login__band:not(:has(> :not(.naif-login__band-dot))) {
        display: none;
      }
      .naif-login__band--critical {
        background: var(--nf-fill-critical-quiet);
      }
      /* Each in its own row, so the page fills the window with the band or
         without it: a band not drawn leaves its row empty, and the frame
         does not fall into it (K-77). */
      .naif-login > .naif-login__band {
        grid-row: 1;
      }
      .naif-login > .naif-login__inner,
      .naif-login > .naif-login__frame {
        grid-row: 2;
      }

      /* center: one column in the middle of the ground. */
      .naif-login__inner {
        align-self: center;
        justify-self: center;
        box-sizing: border-box;
        width: 100%;
        padding: 48px 16px;
      }

      .naif-login__frame {
        display: grid;
        grid-template-columns: minmax(0, 1fr) var(
            --naif-login-main,
            calc(var(--nf-dialog-w-s) + 96px)
          );
        grid-template-areas: 'side main';
        min-height: 0;
      }
      /* split: the two sides lifted together by one shadow, in the middle
         of the page (K-80). */
      .naif-login--split > .naif-login__frame {
        align-self: center;
        justify-self: center;
        box-sizing: border-box;
        width: calc(100% - 32px);
        margin-block: 32px;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }

      .naif-login__side {
        grid-area: side;
        display: flex;
        flex-direction: column;
        gap: 32px;
        min-width: 0;
        padding: 48px;
      }
      .naif-login--split .naif-login__side {
        padding: 40px;
      }
      .naif-login__brand {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .naif-login__meta:empty,
      .naif-login__brand:not(:has(naif-glyph, .naif-login__product, .naif-login__meta > *)) {
        display: none;
      }
      .naif-login__product {
        font: var(--nf-type-section);
        letter-spacing: var(--nf-type-section-tracking);
      }
      /* The picture takes the middle, between the brand and the words, so
         nothing is drawn across either; a drawing in currentColor is quiet. */
      .naif-login__art {
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        justify-content: center;
        min-height: 120px;
        overflow: hidden;
        color: var(--nf-text-tertiary);
      }
      .naif-login__art:empty {
        display: none;
      }
      .naif-login__art > * {
        max-width: 100%;
        max-height: 100%;
      }
      .naif-login__about {
        max-width: var(--nf-dialog-w-m);
        margin-top: auto;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-login__about:empty {
        display: none;
      }
      .naif-login__tagline {
        margin-bottom: 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-login__about :where(h1, h2, h3) {
        margin: 0 0 8px;
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
        color: var(--nf-text-primary);
      }
      .naif-login__about :where(p) {
        margin: 0 0 8px;
      }
      .naif-login__about :where(p:last-child) {
        margin-bottom: 0;
      }
      .naif-login__status {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-login__status:empty {
        display: none;
      }

      .naif-login__main {
        grid-area: main;
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
        padding: 48px;
        border-inline-start: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }
      .naif-login--split .naif-login__main {
        padding: 40px;
      }
      .naif-login__form {
        width: 100%;
        max-width: var(--nf-dialog-w-s);
        margin-inline: auto;
      }

      /* Narrow: one column. The side keeps its brand and its words and comes
         first, the order it is read in; the picture goes. */
      @container naif-login (width < 720px) {
        .naif-login__frame {
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: auto minmax(0, 1fr);
          grid-template-areas: 'side' 'main';
        }
        .naif-login--split > .naif-login__frame {
          width: 100%;
          margin-block: 0;
          border: 0;
          box-shadow: none;
        }
        .naif-login__side,
        .naif-login--split .naif-login__side {
          gap: 16px;
          padding: 24px 16px;
        }
        .naif-login__art {
          display: none;
        }
        .naif-login__about :where(h1, h2, h3) {
          font: var(--nf-type-section);
          letter-spacing: var(--nf-type-section-tracking);
        }
        .naif-login__main,
        .naif-login--split .naif-login__main {
          justify-content: flex-start;
          padding: 24px 16px 32px;
          border-inline-start: 0;
          border-top: 1px solid var(--nf-line-frame);
        }
        .naif-login__inner {
          padding: 24px 16px;
        }
      }

      @media (forced-colors: active) {
        .naif-login__band,
        .naif-login__main,
        .naif-login--split > .naif-login__frame {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifLogin {
  protected readonly text = inject(NAIF_TEXT);

  /** The widest the page's column (`center`) or its frame (`split`) gets, in px. */
  readonly maxWidth = input(880);
  /**
   * `center` (the default): one column for what is written inside; `split`:
   * the product's side and the form in one frame; `full`: the two taken to
   * the container's edges.
   */
  readonly layout = input<NaifLoginLayout>('center');
  /** The old spelling of `layout="split"`. */
  readonly split = input(false, { transform: booleanAttribute });
  /** The form column's width in `full`, px. Unset: a small dialog's width and its margins. */
  readonly mainWidth = input<number | null>(null);
  /**
   * The band's status: a status dot before its words; `critical` lays the
   * band on the danger's quiet plate.
   */
  readonly bandStatus = input<NaifStatus | undefined>(undefined);
  /** UIStruct's name for {@link bandStatus}. */
  readonly bandTone = input<NaifStatus | undefined>(undefined);
  /** The band's name, to a screen reader; its words are its value. Empty: "Environment". */
  readonly bandLabel = input('');
  /** UIStruct's built-in picture. Naif draws no picture of its own; give one in `naifLoginArt`. */
  readonly art = input<'none' | 'network' | 'grid'>('none');
  /** The glyph in the brand's tile. Empty: no tile. */
  readonly brandIcon = input<NaifIconKey | ''>('');
  /** The product's name beside the glyph: "Console". */
  readonly brandName = input('');
  /** A short line over what the product is. */
  readonly tagline = input('');

  /** `split` is the old spelling of `layout="split"`. */
  protected readonly mode = computed<NaifLoginLayout>(() =>
    this.layout() !== 'center' ? this.layout() : this.split() ? 'split' : 'center',
  );
  protected readonly bandWord = computed<NaifStatus>(
    () => this.bandStatus() ?? this.bandTone() ?? 'neutral',
  );
  /** A dot for a status other than neutral and critical (critical is the plate). */
  protected readonly bandDot = computed<NaifStatus | null>(() => {
    const word = this.bandWord();
    return word === 'neutral' || word === 'critical' ? null : word;
  });
}
