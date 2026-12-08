import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  computed,
  contentChild,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/** The level of a sheet's heading: `h3` unless the page says otherwise. */
export type NaifHeadingLevel = 2 | 3 | 4 | 5 | 6;

/**
 * Where a sheet's actions go: the right end of its band head.
 *
 *   <button naif-button variant="flat" size="sm" naifSheetActions>Edit</button>
 *   <div naifSheetActions> … several … </div>
 */
@Directive({
  selector: '[naifSheetActions]',
  host: { class: 'naif-sheet__actions' },
})
export class NaifSheetActions {}

/**
 * A row of a sheet (spec §6): it runs edge to edge, parted from the next by
 * `line-row`, the faintest line; the last row has none, the sheet's edge
 * closes it.
 * 44px at least, 16px in from the sides.
 *
 *   <ul class="…"> <li naifSheetRow>…</li> </ul>
 */
@Directive({
  selector: '[naifSheetRow]',
  host: { class: 'naif-sheet-row' },
})
export class NaifSheetRow {}

/**
 * A sheet's band footer (spec §6, §12): a band strip under the rows, a
 * `line-frame` above it, quiet 12.5 words — "1–8 of 214", "as of 11:46".
 */
@Component({
  selector: 'naif-sheet-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: { class: 'naif-sheet-footer' },
})
export class NaifSheetFooter {}

/**
 * A sheet: the data surface (spec §2, §6). Another object, or a list of
 * data, rises off the ground onto it: `surface-sheet`, lifted by
 * `sheet-shadow` with no line round it (K-80). A band head names the group — LABEL in
 * `text-primary`, a real heading — with its actions at the right; a band
 * footer may close it. The rows inside run edge to edge on `line-row`.
 *
 *   <naif-sheet title="Recent activity">
 *     <a naif-button variant="flat" size="sm" naifSheetActions href="/activity">View all</a>
 *     <ul> <li naifSheetRow>…</li> … </ul>
 *     <naif-sheet-footer>3 of 128</naif-sheet-footer>
 *   </naif-sheet>
 *
 * The datagrid, the property sheet and the tree panel stand on it. It is
 * the page's own data surface; a layer that opens over the page (menu,
 * dialog, toast) is a lineless sheet with a mat instead (K-9), not this.
 *
 * The band head shows when there is a title or something in
 * `naifSheetActions` (import the directive with the sheet). `description` is a
 * quiet word in the band, left of the actions — "1 field editing",
 * "Refreshing…" — said politely to assistive technology when it changes.
 */
@Component({
  selector: 'naif-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  template: `@if (band()) {
      <ng-template #words
        >{{ title() }}
        @if (context()) {
          <span class="naif-sheet__context">{{ ' · ' + context() }}</span>
        }
      </ng-template>
      <div class="naif-sheet__band">
        @if (title()) {
          @switch (level()) {
            @case (2) {
              <h2 class="naif-sheet__heading"><ng-container *ngTemplateOutlet="words" /></h2>
            }
            @case (4) {
              <h4 class="naif-sheet__heading"><ng-container *ngTemplateOutlet="words" /></h4>
            }
            @case (5) {
              <h5 class="naif-sheet__heading"><ng-container *ngTemplateOutlet="words" /></h5>
            }
            @case (6) {
              <h6 class="naif-sheet__heading"><ng-container *ngTemplateOutlet="words" /></h6>
            }
            @default {
              <h3 class="naif-sheet__heading"><ng-container *ngTemplateOutlet="words" /></h3>
            }
          }
        }
        <div class="naif-sheet__aside">
          <span class="naif-sheet__description" aria-live="polite">{{ description() }}</span>
          <ng-content select="[naifSheetActions]" />
        </div>
      </div>
    }
    <ng-content />
    <ng-content select="naif-sheet-footer" />`,
  // `title` is the band's heading, not the browser's tooltip (K-13).
  host: { class: 'naif-sheet', '[attr.title]': 'null' },
  styles: [
    `
      /* The data surface: one tone off the ground, lifted by its shadow; no
         line round it (spec §6, K-80). The border stays, transparent, for
         forced colours. */
      .naif-sheet {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }

      /* The band head: a band strip, the frame's tone under it. */
      .naif-sheet__band {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 40px;
        padding-block: 0;
        padding-inline: 16px 12px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      /* The group's name: a LABEL, but in the primary ink — it names
         what follows, it does not annotate it. */
      .naif-sheet__heading {
        min-width: 0;
        margin: 0;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-primary);
      }
      /* An identifier after the group's name keeps its own case: "DC2.TnD.CL.01"
         uppercased would be another name (K-16). */
      .naif-sheet__context {
        text-transform: none;
      }
      .naif-sheet__aside {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-inline-start: auto;
      }
      .naif-sheet__description {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-sheet__actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      /* A row: edge to edge on the faintest line; the frame closes the last. */
      .naif-sheet-row {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 44px;
        padding: 6px 16px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-sheet-row:last-child {
        border-bottom: 0;
      }

      /* The band footer: a band strip under the rows, the frame's tone
         over it; quiet words. */
      .naif-sheet-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 24px;
        margin-top: auto;
        padding-block: 8px;
        padding-inline: 16px 12px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }

      /* Forced colours draw the edge the shadow made and keep the band's
         lines, in the text colour; the band's tone is gone, its line still parts it. */
      @media (forced-colors: active) {
        .naif-sheet,
        .naif-sheet__band,
        .naif-sheet-footer {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifSheet {
  /** The group's name in the band head. Empty: no heading. */
  readonly title = input('');
  /** What it belongs to, after the name and in its own case: "Hosts · DC2.TnD.CL.01". */
  readonly context = input('');
  /** The heading's level; `h3` by default. */
  readonly level = input<NaifHeadingLevel>(3);
  /** A quiet word in the band, left of the actions: "1 field editing". */
  readonly description = input('');

  private readonly actions = contentChild(NaifSheetActions);
  /** The band head shows when it has something to say. */
  protected readonly band = computed(
    () => !!this.title() || !!this.actions() || !!this.description(),
  );
}
