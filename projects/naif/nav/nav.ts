import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  input,
} from '@angular/core';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/**
 * A strip of icon tabs at the top of a sidebar — the switch between its
 * sections (UIStruct `strct-nav`), drawn in the view rail's words (spec
 * §18): 32 px squares 4 px apart, 8 px in from the sheet's edges, a
 * `line-row` under the strip.
 *
 *   <naif-nav>
 *     <naif-nav-item label="Hosts & clusters" [active]="view() === 'hosts'" (click)="view.set('hosts')">
 *       <naif-icon name="cl" />
 *     </naif-nav-item>
 *     <naif-nav-item label="Storage" [active]="view() === 'storage'" (click)="view.set('storage')">
 *       <naif-icon name="vg" />
 *     </naif-nav-item>
 *   </naif-nav>
 */
@Component({
  selector: 'naif-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: { class: 'naif-nav' },
  styles: [
    `
      .naif-nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        padding: 8px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      @media (forced-colors: active) {
        .naif-nav {
          border-bottom-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifNav {}

/**
 * One tab of a `naif-nav` (UIStruct `strct-nav-item`): a native button
 * inside, so Enter and Space press it and a press on it is a `(click)` on
 * the item. `active` marks the section shown (`aria-pressed="true"`, the
 * accent's quiet plate); `label` is its name, said again in the Naif
 * tooltip for the pointer — never a native `title` (K-13). An item with
 * words of its own needs no label.
 *
 * `data-naif-state="hover|active|focus"` on the item shows a state without
 * the pointer or the keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'naif-nav-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifTooltip],
  template: `<button
    type="button"
    class="naif-nav-item__button"
    [attr.aria-pressed]="active() ? 'true' : 'false'"
    [attr.aria-label]="label() || null"
    [naifTooltip]="label()"
  >
    <ng-content />
  </button>`,
  styles: [
    `
      .naif-nav-item {
        display: inline-flex;
        flex: none;
      }

      /* A tab: a 32 px square, the 16 px icon in the interface pen. Felt,
         not drawn (K-8): no box at rest; the pointer brings the plate; the
         active one is the accent's quiet plate with the icon in the accent,
         as the rail's current view. Nothing moves. */
      .naif-nav-item__button {
        position: relative;
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-width: var(--nf-control-m);
        height: var(--nf-control-m);
        margin: 0;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        font: var(--nf-type-control);
        letter-spacing: var(--nf-type-control-tracking);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-nav-item__button:hover,
      .naif-nav-item[data-naif-state~='hover'] > .naif-nav-item__button {
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
      }
      .naif-nav-item__button:active,
      .naif-nav-item[data-naif-state~='active'] > .naif-nav-item__button {
        background: var(--nf-fill-plate-hover);
      }
      .naif-nav-item__button[aria-pressed='true'] {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
      }
      .naif-nav-item__button[aria-pressed='true']:hover,
      .naif-nav-item[data-naif-state~='hover'] > .naif-nav-item__button[aria-pressed='true'] {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-nav-item__button[aria-pressed='true']:active,
      .naif-nav-item[data-naif-state~='active'] > .naif-nav-item__button[aria-pressed='true'] {
        background: var(--nf-fill-accent-plate-pressed);
        color: var(--nf-accent-hover);
      }
      /* Keyboard focus: the soft halo of every button (K-14). */
      .naif-nav-item__button:focus-visible,
      .naif-nav-item[data-naif-state~='focus'] > .naif-nav-item__button {
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }

      /* Forced colours: the active tab is the highlight, hovered or pressed
         too; the pointer's tab an edge; the keyboard's an outline in the
         canvas's ink, where the halo was. */
      @media (forced-colors: active) {
        .naif-nav-item__button {
          border: 1px solid transparent;
        }
        .naif-nav-item__button:hover,
        .naif-nav-item[data-naif-state~='hover'] > .naif-nav-item__button {
          border-color: ButtonText;
        }
        .naif-nav-item__button[aria-pressed='true'],
        .naif-nav-item__button[aria-pressed='true']:is(:hover, :active) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-nav-item__button:focus-visible,
        .naif-nav-item[data-naif-state~='focus'] > .naif-nav-item__button {
          outline-color: CanvasText;
          box-shadow: none;
        }
      }
    `,
  ],
  host: {
    class: 'naif-nav-item',
    '[class.naif-nav-item--active]': 'active()',
    // The name is the button's; the item is only where it is written.
    '[attr.title]': 'null',
  },
})
export class NaifNavItem {
  /** The section it stands for is the one shown. */
  readonly active = input(false, { transform: booleanAttribute });
  /** Its name: the button's accessible name and its tooltip. */
  readonly label = input('');
}
