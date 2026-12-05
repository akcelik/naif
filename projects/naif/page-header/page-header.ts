import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifGlyph, NaifKind } from '@akcelik/naif/glyph';
import { ɵnaifBreakable as naifBreakable } from '@akcelik/naif/core';
import { NaifIconKey } from '@akcelik/naif/icon';
import { NgTemplateOutlet } from '@angular/common';

/** The breadcrumb over the header: `<naif-breadcrumb naifPageHeaderCrumbs … />`. */
@Directive({ selector: '[naifPageHeaderCrumbs]' })
export class NaifPageHeaderCrumbs {}

/** The page's actions, at the end of the title's row; 8px apart. */
@Directive({ selector: '[naifPageHeaderActions]' })
export class NaifPageHeaderActions {}

/** Beside the title, on its baseline: a state, a version. */
@Directive({ selector: '[naifPageHeaderTitleMeta]' })
export class NaifPageHeaderTitleMeta {}

/**
 * The object introduces itself (spec §10, §2 rule 4): the second part of an
 * object page — its kind's glyph in the 48 px tile, the KIND · CONTEXT label,
 * its name as the page's heading, its state beside the name, a sentence
 * under it, and the page's actions at the end.
 *
 *   <naif-page-header kind="vg" context="DC2" title="DC2.TnD.VG.01">
 *     <naif-breadcrumb naifPageHeaderCrumbs [items]="crumbs" />
 *     <naif-badge naifPageHeaderTitleMeta status="success">Healthy</naif-badge>
 *     <button naif-button naifPageHeaderActions icon="refresh">Rescan</button>
 *     <button naif-button naifPageHeaderActions variant="primary" icon="plus">Add CSV</button>
 *   </naif-page-header>
 *
 * - The label is the kind's word (`provideNaifText`'s `kinds`; English unless given, so it carries
 *   `lang="en"` for its capitals) and the context, "VOLUME GROUP · DC2". The
 *   context is a name and keeps its own case (DC2.TnD.CL.01 stays so).
 *   `label` replaces the whole label, in capitals.
 * - A long name breaks after a dot, a dash or a slash, not inside a part.
 * - `[naifPageHeaderCrumbs]` stands over it, `[naifPageHeaderTitleMeta]`
 *   beside the name on its baseline, `[naifPageHeaderActions]` at the end
 *   of the name's row (on a narrow page they wrap under it). Anything else
 *   goes under the header's row: a stat strip, a line of states.
 * - The name is an `h1`; `level` lowers it where the page already has one.
 *   `size="pane"` is the smaller header a side pane wants; the level and the
 *   size move apart.
 * - No width of its own: the page's column decides.
 */
@Component({
  selector: 'naif-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifGlyph],
  template: `<div class="naif-page-header__crumbs">
      <ng-content select="[naifPageHeaderCrumbs]" />
    </div>
    <header class="naif-page-header__bar">
      <div class="naif-page-header__id">
        @if (kind() || icon()) {
          <naif-glyph
            [kind]="kind()"
            [icon]="icon() || null"
            [size]="size() === 'pane' ? 'md' : 'lg'"
          />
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
                <h2 class="naif-page-header__title">
                  <ng-container *ngTemplateOutlet="name" />
                </h2>
              }
              @case (3) {
                <h3 class="naif-page-header__title">
                  <ng-container *ngTemplateOutlet="name" />
                </h3>
              }
              @case (4) {
                <h4 class="naif-page-header__title">
                  <ng-container *ngTemplateOutlet="name" />
                </h4>
              }
              @default {
                <h1 class="naif-page-header__title">
                  <ng-container *ngTemplateOutlet="name" />
                </h1>
              }
            }
            <span class="naif-page-header__title-meta"
              ><ng-content select="[naifPageHeaderTitleMeta]"
            /></span>
          </div>
          @if (shownDescription()) {
            <p class="naif-page-header__description">{{ shownDescription() }}</p>
          }
        </div>
      </div>
      <div class="naif-page-header__actions"><ng-content select="[naifPageHeaderActions]" /></div>
    </header>
    <div class="naif-page-header__body"><ng-content /></div>
    <ng-template #name>
      @for (part of titleParts(); track $index) {
        <span>{{ part }}</span><wbr />
      }
    </ng-template>`,
  host: {
    class: 'naif-page-header',
    '[class.naif-page-header--divider]': 'divider()',
    '[class.naif-page-header--pane]': "size() === 'pane'",
    // The title is the header's words, never a native tooltip (K-13).
    '[attr.title]': 'null',
  },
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
      .naif-page-header__title {
        min-width: 0;
        margin: 0;
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-page-header--pane .naif-page-header__title {
        font: var(--nf-type-section);
        letter-spacing: var(--nf-type-section-tracking);
      }
      .naif-page-header__title-meta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      /* One sentence under the name: the body's size, quiet. */
      .naif-page-header__description {
        max-width: 72ch;
        margin: 6px 0 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-page-header__crumbs {
        margin-block-end: 8px;
      }
      .naif-page-header__body {
        margin-block-start: 16px;
      }
      .naif-page-header__crumbs:empty,
      .naif-page-header__title-meta:empty,
      .naif-page-header__body:empty {
        display: none;
      }
      /* divider: the page's rule under the header, 16px below its last line. */
      .naif-page-header--divider {
        padding-block-end: 16px;
        border-block-end: 1px solid var(--nf-line-rule);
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
  readonly icon: InputSignal<NaifIconKey | '' | null> = input<NaifIconKey | '' | null>(null);
  /** Where it is, after the kind: "DC2" in "VOLUME GROUP · DC2". */
  readonly context = input('');
  /** The whole label, in place of the kind's word and the context. */
  readonly label = input('');
  /** The object's name: the page's heading. */
  readonly title = input.required<string>();
  /** One sentence under the title. */
  readonly description = input('');
  /** UIStruct's name for {@link description}. */
  readonly subtitle = input('');
  /** A line under the header, on the page's rule. */
  readonly divider = input(false, { transform: booleanAttribute });
  /** The heading's level: 1 on an object page, lower where the page has its own. */
  readonly level = input<1 | 2 | 3 | 4>(1);
  /** `page`, or `pane`: the smaller header a side pane wants. */
  readonly size = input<'page' | 'pane'>('page');

  /** The kind's word, "Volume group", in the app's words (`provideNaifText`). */
  protected readonly words = inject(NAIF_TEXT);
  protected readonly kindWord = computed(() => {
    const kind = this.kind();
    return kind ? this.words.kinds[kind] : '';
  });
  protected readonly shownDescription = computed(() => this.description() || this.subtitle());

  /** The name in pieces that may break after a dot, a dash or a slash, never inside one. */
  protected readonly titleParts = computed(() => naifBreakable(this.title()));
}
