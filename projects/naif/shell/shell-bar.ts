import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import { NAIF_SHELL_TEXT } from './text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifGlyph } from '@akcelik/naif/glyph';
import { NaifIconKey } from '@akcelik/naif/icon';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifShell } from './shell';

/**
 * The shell's top bar (spec §18): 48 px of sheet, a `line-frame` under it.
 * The brand on the left — the 28 px glyph tile, centred over the rail, and
 * the product's name at 14/600; the global search (`[naifShellSearch]`)
 * where the content column begins, at most 420 px; the rest on the right —
 * running jobs, notifications, the user — as the app writes them, flat
 * buttons all:
 *
 *   <header naif-shell-bar product="Console">
 *     <naif-field naifShellSearch label="Search" labelHidden unit="Ctrl K">
 *       <input naif-input type="search" placeholder="Search objects, tasks and settings" />
 *     </naif-field>
 *     <button naif-button variant="flat" size="sm" (click)="tasks.showPanel(true)">2 tasks running</button>
 *     <button naif-button variant="flat" icon="bell" iconOnly aria-label="Notifications"></button>
 *     <button naif-button variant="flat" size="sm" icon="user" [naifDropdownTrigger]="user">ops-compute</button>
 *   </header>
 *
 * Under 720 px a menu button takes the rail's place: it opens the drawer
 * that then holds the views and the navigator.
 */
@Component({
  selector: 'header[naif-shell-bar]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifGlyph, NaifTooltip],
  template: `@if (shell) {
      <button
        naif-button
        class="naif-shell-bar__menu"
        variant="flat"
        icon="menu"
        iconOnly
        [attr.aria-label]="menuLabel() || shellText.menu"
        [naifTooltip]="menuLabel() || shellText.menu"
        [attr.aria-expanded]="shell.drawerOpen() ? 'true' : 'false'"
        [attr.aria-controls]="shell.drawerIds() || null"
        (click)="toggleDrawer($event)"
      ></button>
    }
    <span class="naif-shell-bar__brand">
      <naif-glyph [icon]="glyph()" />
      <span class="naif-shell-bar__product">{{ product() }}</span>
    </span>
    <div class="naif-shell-bar__search"><ng-content select="[naifShellSearch]" /></div>
    <div class="naif-shell-bar__end"><ng-content /></div>`,
  host: { class: 'naif-shell-bar' },
  styles: [
    `
      .naif-shell-bar {
        display: flex;
        align-items: center;
        min-width: 0;
        height: var(--nf-shell-topbar);
        padding: 0 10px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      /* The brand reaches to where the content column begins, so the
         search starts on that line (--naif-shell-start, from the shell);
         when the navigator is narrow or gone, the brand keeps its words. */
      .naif-shell-bar__brand {
        display: flex;
        flex: none;
        align-items: center;
        gap: 10px;
        width: calc(var(--naif-shell-start, 0px) - 10px);
        min-width: max-content;
        padding-inline-end: 16px;
        font: var(--nf-type-body);
        font-weight: 600;
        letter-spacing: var(--nf-type-body-tracking);
        white-space: nowrap;
      }
      .naif-shell-bar__search {
        flex: 0 1 420px;
        min-width: 0;
      }
      /* The search's unit is its shortcut ("Ctrl K"): a key, so mono 12 like
         a menu's shortcut, and still no frame (K-8). */
      .naif-shell-bar__search .naif-field__unit {
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
      }
      .naif-shell-bar__end {
        display: flex;
        flex: none;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
        padding-inline-start: 16px;
      }
      /* The bar's own words are chrome, not the page's actions: a flat
         button here keeps the quiet ink, and the pointer darkens it. */
      .naif-shell-bar__end .naif-button--flat:not(.naif-button--off) {
        color: var(--nf-text-secondary);
      }
      .naif-shell-bar__end
        .naif-button--flat:not(.naif-button--off):is(:hover, :active, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-shell-bar .naif-button.naif-shell-bar__menu {
        display: none;
        margin-inline-end: 8px;
      }
      @container naif-shell (width < 720px) {
        .naif-shell-bar .naif-button.naif-shell-bar__menu {
          display: inline-flex;
        }
      }
      @media (forced-colors: active) {
        .naif-shell-bar {
          border-bottom-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifShellBar {
  protected readonly shell = inject(NaifShell, { optional: true });

  /** The product's name beside the glyph: "Console". */
  readonly product = input.required<string>();
  /** The glyph in the brand's tile. */
  readonly glyph: InputSignal<NaifIconKey> = input<NaifIconKey>('app');
  /** The menu button's name, under 720 px. */
  readonly menuLabel = input('');
  protected readonly shellText = inject(NAIF_SHELL_TEXT);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.shell?.attachRegion('bar', el);
    inject(DestroyRef).onDestroy(() => this.shell?.detachRegion('bar', el));
  }

  protected toggleDrawer(event: Event): void {
    this.shell?.toggleDrawer(event.currentTarget as HTMLElement);
  }
}
