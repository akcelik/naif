import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';

/** A section header's look: a sentence-case `title`, or an `overline` LABEL. */
export type NaifSectionHeaderVariant = 'title' | 'overline';

/** Follows the heading on its line: a status, a tag, a count. */
@Directive({ selector: '[naifSectionHeaderMeta]' })
export class NaifSectionHeaderMeta {}

/** Stands at the end of the heading's line: the section's buttons. */
@Directive({ selector: '[naifSectionHeaderActions]' })
export class NaifSectionHeaderActions {}

/**
 * The heading of a part of a page, on the ground, with no frame (UIStruct
 * `strct-section-header`, decision K-54). The page header is the page's
 * `h1` and a sheet's band heads a sheet; this heads what lies between —
 * "Proxy", "Time", "Certificates" on a settings page.
 *
 *   <naif-section-header title="Proxy" description="How the appliance reaches the internet.">
 *     <naif-badge naifSectionHeaderMeta status="success">Tested</naif-badge>
 *     <button naif-button naifSectionHeaderActions size="sm">Edit proxy…</button>
 *   </naif-section-header>
 *
 * - A real heading, `h2` to `h6` (`level`, 2 by default); the look
 *   (`variant`) is apart from the level, so the outline stays right.
 * - `title`: 16/600 in the primary ink. `overline`: a LABEL — capitals,
 *   10.5/600, `text-tertiary`; its holder carries the right `lang`.
 * - One line under it (`description`), 12.5 in the secondary ink.
 * - Meta follows the heading; actions go to the line's end and wrap under
 *   it where there is no room.
 * - `divider`: the page's rule under it (`line-rule`), as under the page
 *   header.
 * - Anything projected without a slot comes after the description.
 */
@Component({
  selector: 'naif-section-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="naif-section-header__row">
      @switch (level()) {
        @case (3) {
          <h3 class="naif-section-header__heading">{{ shownTitle() }}</h3>
        }
        @case (4) {
          <h4 class="naif-section-header__heading">{{ shownTitle() }}</h4>
        }
        @case (5) {
          <h5 class="naif-section-header__heading">{{ shownTitle() }}</h5>
        }
        @case (6) {
          <h6 class="naif-section-header__heading">{{ shownTitle() }}</h6>
        }
        @default {
          <h2 class="naif-section-header__heading">{{ shownTitle() }}</h2>
        }
      }
      <div class="naif-section-header__meta"><ng-content select="[naifSectionHeaderMeta]" /></div>
      <div class="naif-section-header__actions">
        <ng-content select="[naifSectionHeaderActions]" />
      </div>
    </div>
    @if (description()) {
      <p class="naif-section-header__description">{{ description() }}</p>
    }
    <ng-content />
  `,
  host: {
    class: 'naif-section-header',
    // `title` is the heading's words, not the browser's tooltip (K-13).
    '[attr.title]': 'null',
    '[class.naif-section-header--overline]': "shownVariant() === 'overline'",
    '[class.naif-section-header--divider]': 'divider()',
  },
  styles: [
    `
      .naif-section-header {
        display: block;
        margin-block: 24px 10px;
      }
      .naif-section-header:first-child {
        margin-block-start: 0;
      }
      .naif-section-header--divider {
        padding-block-end: 10px;
        border-bottom: 1px solid var(--nf-line-rule);
      }
      .naif-section-header__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        min-height: var(--nf-control-s);
      }
      .naif-section-header__heading {
        margin: 0;
        min-width: 0;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      /* The look only: the outline is the level. */
      .naif-section-header--overline .naif-section-header__heading {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-section-header__meta,
      .naif-section-header__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .naif-section-header__meta:empty,
      .naif-section-header__actions:empty {
        display: none;
      }
      /* Pushed to the end of the line; under it when narrow. */
      .naif-section-header__actions {
        margin-inline-start: auto;
      }
      .naif-section-header__description {
        max-width: 72ch;
        margin: 4px 0 0;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-secondary);
      }
    `,
  ],
})
export class NaifSectionHeader {
  /** The section's name. */
  readonly title = input('');
  /** UIStruct's name for {@link title}. */
  readonly heading = input('');
  /** One line under the heading. */
  readonly description = input('');
  /** The heading's level, `h2` to `h6`: the outline, apart from the look. */
  readonly level = input<NaifHeadingLevel>(2);
  /** `title`, sentence case; `overline`, a LABEL in capitals. */
  readonly variant = input<NaifSectionHeaderVariant | undefined>(undefined);
  /** UIStruct's name for {@link variant}. */
  readonly appearance = input<NaifSectionHeaderVariant | undefined>(undefined);
  /** The page's rule under the header. */
  readonly divider = input(false, { transform: booleanAttribute });

  protected readonly shownTitle = computed(() => this.title() || this.heading());
  protected readonly shownVariant = computed(() => this.variant() ?? this.appearance() ?? 'title');
}
