import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  type InputSignal,
} from '@angular/core';
import { NAIF_SHELL_TEXT } from './text';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifShell } from './shell';

/**
 * The view rail (spec §18): 48 px of sheet with a `line-frame` on its
 * right, the views at the top, settings at the bottom. A view changes the
 * tree the navigator shows; the panel, its measures and its behaviour stay.
 *
 *   <nav naif-shell-rail [(view)]="view">
 *     <button naif-shell-view view="hosts" icon="cl" aria-label="Hosts & clusters"></button>
 *     <button naif-shell-view view="workloads" icon="app" aria-label="Workloads"></button>
 *     <button naif-shell-view icon="settings" aria-label="Settings" end (click)="settings()"></button>
 *   </nav>
 *
 * `nav aria-label="Views"`. Under 720 px it moves into the drawer, behind
 * the bar's menu button.
 */
@Component({
  selector: 'nav[naif-shell-rail]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-shell-rail',
    '[attr.aria-label]': 'label() || shellText.views',
    '[attr.id]': 'id()',
  },
  styles: [
    `
      .naif-shell-rail {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-height: 0;
        padding: 8px 0;
        border-inline-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }

      /* A view: a 32 px square, the 16 px icon in the interface pen. Felt,
         not drawn (K-8): no box at rest; the pointer brings the plate; the
         current view is the accent's quiet plate with the icon in the
         accent, as a segmented selection. Nothing moves. */
      .naif-shell-view {
        position: relative;
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-control-m);
        height: var(--nf-control-m);
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-shell-view:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
      }
      .naif-shell-view:is(:active, [data-naif-state~='active']) {
        background: var(--nf-fill-plate-hover);
      }
      .naif-shell-view[aria-current='true'] {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
      }
      .naif-shell-view[aria-current='true']:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-shell-view[aria-current='true']:is(:active, [data-naif-state~='active']) {
        background: var(--nf-fill-accent-plate-pressed);
        color: var(--nf-accent-hover);
      }
      /* Keyboard focus: the soft halo of every shell button (K-14). */
      .naif-shell-view:is(:focus-visible, [data-naif-state~='focus']) {
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* The first of the views marked end goes to the bottom. */
      .naif-shell-view--end:not(.naif-shell-view--end ~ .naif-shell-view--end) {
        margin-top: auto;
      }

      /* Forced colours: the current view is the highlight, hovered or pressed
         too (its own colours are kept there, so every state must be named);
         the pointer's view an edge; the keyboard's an outline in the
         canvas's ink, where the halo was. */
      @media (forced-colors: active) {
        .naif-shell-rail {
          border-inline-end-color: CanvasText;
        }
        .naif-shell-view {
          border: 1px solid transparent;
        }
        .naif-shell-view:is(:hover, [data-naif-state~='hover']) {
          border-color: ButtonText;
        }
        .naif-shell-view[aria-current='true'],
        .naif-shell-view[aria-current='true']:is(
            :hover,
            :active,
            [data-naif-state~='hover'],
            [data-naif-state~='active']
          ) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-shell-view:is(:focus-visible, [data-naif-state~='focus']) {
          outline-color: CanvasText;
          box-shadow: none;
        }
      }
    `,
  ],
})
export class NaifShellRail {
  private static next = 0;
  private readonly shell = inject(NaifShell, { optional: true });

  /** The current view's id. */
  readonly view = model('');
  /** The landmark's name. */
  readonly label = input('');
  protected readonly shellText = inject(NAIF_SHELL_TEXT);
  /** The element's id (the drawer's menu button controls it). */
  readonly id = input(`naif-shell-rail-${NaifShellRail.next++}`);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.shell?.attachRegion('rail', el);
    inject(DestroyRef).onDestroy(() => this.shell?.detachRegion('rail', el));
  }
}

/**
 * A button of the rail: a view, or an action such as settings.
 *
 *   <button naif-shell-view view="storage" icon="vg" aria-label="Storage"></button>
 *   <button naif-shell-view icon="settings" aria-label="Settings" end (click)="openSettings()"></button>
 *
 * A view (`view` given) becomes the rail's current one when pressed
 * (`aria-current="true"`) and shows the navigator — beside the content, or
 * as the drawer; pressing the current view while the navigator is
 * collapsed brings it back. Its name is its own `aria-label` (required: the
 * button is an icon), said again in the Naif tooltip for the pointer —
 * never a native `title` (K-13). `end` sets it at the bottom of the rail.
 *
 * `data-naif-state="hover|active|focus"` shows a state without the pointer
 * or the keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'button[naif-shell-view]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<naif-icon [name]="icon()" [size]="16" weight="ui" />`,
  host: {
    class: 'naif-shell-view',
    type: 'button',
    '[class.naif-shell-view--end]': 'end()',
    '[attr.aria-current]': 'current() ? "true" : null',
    '(click)': 'choose()',
  },
})
export class NaifShellView {
  private readonly host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly rail = inject(NaifShellRail, { optional: true });
  private readonly shell = inject(NaifShell, { optional: true });

  /** The view it shows; empty for an action (settings). */
  readonly view = input('');
  /** Its 16 px icon, drawn in the interface pen. */
  readonly icon: InputSignal<NaifIconKey> = input.required<NaifIconKey>();
  /** At the bottom of the rail. */
  readonly end = input(false, { transform: booleanAttribute });

  /**
   * It is the rail's current view.
   * @internal
   */
  readonly current = computed(() => !!this.view() && this.rail?.view() === this.view());

  constructor() {
    // The tooltip says the button's name, read when it shows.
    const tip = inject(NaifTooltips).attach(this.host, () => this.host.getAttribute('aria-label'));
    inject(DestroyRef).onDestroy(() => tip.detach());
  }

  protected choose(): void {
    const view = this.view();
    if (!view) return;
    this.rail?.view.set(view);
    this.shell?.showNav(this.host);
  }
}
