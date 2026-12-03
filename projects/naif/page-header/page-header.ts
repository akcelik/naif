import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifGlyph, NaifKind } from '@akcelik/naif/glyph';
import { NaifIconName } from '@akcelik/naif/icon';
import { NgTemplateOutlet } from '@angular/common';

/**
 * The object introduces itself (spec §10, §2 rule 4): the second part of an
 * object page — its kind's glyph in the 48 px tile, the KIND · CONTEXT label,
 * its name as the page's heading, its state beside the name, and the page's
 * actions on the right.
 *
 *   <naif-page-header kind="vg" context="DC2" heading="DC2.TnD.VG.01">
 *     <naif-status state="ok">Healthy</naif-status>
 *     <button naif-button icon="refresh">Rescan</button>
 *     <button naif-button variant="primary" icon="plus">Add CSV</button>
 *     <button naif-button variant="ghost" icon="more" iconOnly aria-label="More actions"
 *             [naifMenuTrigger]="more"></button>
 *   </naif-page-header>
 *
 * - The label is the kind's word (`provideNaifText`'s `kinds`; English unless given, so it carries
 *   `lang="en"` for its capitals) and the context, "VOLUME GROUP · DC2". The
 *   context is a name and keeps its own case (DC2.TnD.CL.01 stays so).
 *   `label` replaces the whole label, in capitals.
 * - A long name breaks after a dot, a dash or a slash, not inside a part.
 * - A projected `naif-status` sits after the name, on its baseline. Every
 *   other projected element is an action: 8 px apart, on the right; on a
 *   narrow page they wrap under the name.
 * - The name is an `h1`; `level` lowers it where the page already has one.
 * - No width of its own: the page's column decides.
 */
@Component({
  selector: 'naif-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifGlyph],
  template: `<header class="naif-page-header__bar">
      <div class="naif-page-header__id">
        @if (kind() || icon()) {
          <naif-glyph [kind]="kind()" [icon]="icon()" size="l" />
        }
        <div class="naif-page-header__names">
          @if (label() || kindWord() || context()) {
            <div class="naif-page-header__label">
              @if (label()) {
                {{ label() }}
              } @else {
                @if (kindWord()) {
                  <span [attr.lang]="words.lang">{{ kindWord() }}</span>
                }
                @if (context()) {
                  <span class="naif-page-header__context">{{
                    (kindWord() ? ' · ' : '') + context()
                  }}</span>
                }
              }
            </div>
          }
          <div class="naif-page-header__name">
            @switch (level()) {
              @case (2) {
                <h2 class="naif-page-header__heading">
                  <ng-container *ngTemplateOutlet="name" />
                </h2>
              }
              @case (3) {
                <h3 class="naif-page-header__heading">
                  <ng-container *ngTemplateOutlet="name" />
                </h3>
              }
              @case (4) {
                <h4 class="naif-page-header__heading">
                  <ng-container *ngTemplateOutlet="name" />
                </h4>
              }
              @default {
                <h1 class="naif-page-header__heading">
                  <ng-container *ngTemplateOutlet="name" />
                </h1>
              }
            }
            <ng-content select="naif-status" />
          </div>
        </div>
      </div>
      <div class="naif-page-header__actions"><ng-content /></div>
    </header>
    <ng-template #name>
      @for (part of headingParts(); track $index) {
        <span>{{ part }}</span><wbr />
      }
    </ng-template>`,
  host: { class: 'naif-page-header' },
  styles: [
    `
      .naif-page-header {
        display: block;
        min-width: 0;
      }
      /* The identity on the left, the actions on the right; on a narrow
         page the actions wrap under it. */
      .naif-page-header__bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .naif-page-header__id {
        display: flex;
        align-items: center;
        gap: 16px;
        min-width: 0;
      }
      .naif-page-header__names {
        min-width: 0;
      }
      .naif-page-header__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
        overflow-wrap: anywhere;
      }
      /* The context is a name — DC2.TnD.CL.01 — and keeps its own case. */
      .naif-page-header__context {
        text-transform: none;
      }
      /* The name and its state on one baseline, 3 px under the label. */
      .naif-page-header__name {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 12px;
        margin-top: 3px;
      }
      .naif-page-header__heading {
        min-width: 0;
        margin: 0;
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-page-header__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .naif-page-header__actions:empty {
        display: none;
      }
    `,
  ],
})
export class NaifPageHeader {
  /** The object's kind: its glyph, and the first word of the label. */
  readonly kind = input<NaifKind | null>(null);
  /** A glyph by name, when the object is not one of the kinds. Wins over `kind`'s glyph. */
  readonly icon = input<NaifIconName | (string & {}) | null>(null);
  /** Where it is, after the kind: "DC2" in "VOLUME GROUP · DC2". */
  readonly context = input('');
  /** The whole label, in place of the kind's word and the context. */
  readonly label = input('');
  /** The object's name: the page's heading. */
  readonly heading = input.required<string>();
  /** The heading's level: 1 on an object page, lower where the page has its own. */
  readonly level = input<1 | 2 | 3 | 4>(1);

  /** The kind's word, "Volume group", in the app's words (`provideNaifText`). */
  protected readonly words = inject(NAIF_TEXT);
  protected readonly kindWord = computed(() => {
    const kind = this.kind();
    return kind ? this.words.kinds[kind] : '';
  });

  /** The name in pieces that may break after a dot, a dash or a slash, never inside one. */
  protected readonly headingParts = computed(() => naifBreakable(this.heading()));
}

/** A name cut after each dot, dash, underscore, slash or colon: where it may break onto a new line. */
export function naifBreakable(name: string): string[] {
  return name.split(/(?<=[.\-_/\\:])/).filter(Boolean);
}
