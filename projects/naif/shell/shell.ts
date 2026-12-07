import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  OnInit,
  ViewEncapsulation,
  type WritableSignal,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  forwardRef,
  untracked,
} from '@angular/core';
import {
  ɵnaifWarn as naifWarn,
  ɵnaifShown as shown,
  ɵnaifTabbables as tabbables,
  ɵNAIF_SHELL_REGIONS as NAIF_SHELL_REGIONS,
  type NaifShellRegion,
} from '@akcelik/naif/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { NAIF_SHELL_TEXT } from './text';

/**
 * The width tiers of spec §18, by the shell's own width — not the window's,
 * so a shell set in a page behaves as it would filling one:
 * - `wide`, 1280 px and up: every region;
 * - `mid`, 1080–1279: the navigator's default width is 240;
 * - `drawer`, 720–1079: the navigator is a drawer over the content;
 * - `narrow`, under 720: the rail goes into the drawer too, behind a menu
 *   button in the bar, and the taskbar shows only a counter (best effort).
 *
 * UIStruct's frame keeps UIStruct's one breakpoint: a shell whose navigator
 * is a `naif-vertical-nav` is `mid` down to 769 px, and its drawer starts at
 * 768 px, as UIStruct's `(max-width: 768px)` did (K-73).
 */
export type NaifShellTier = 'wide' | 'mid' | 'drawer' | 'narrow';

/** The tier of a shell this wide (px). */
export function naifShellTier(width: number): NaifShellTier {
  if (width >= 1280) return 'wide';
  if (width >= 1080) return 'mid';
  if (width >= 720) return 'drawer';
  return 'narrow';
}

/** UIStruct's vertical nav is a drawer at this width (px) and under: `(max-width: 768px)`. */
const VERTICAL_NAV_DRAWER = 768;

/** The tier of a shell this wide whose navigator is UIStruct's vertical nav (K-73). */
function verticalNavTier(width: number): NaifShellTier {
  const tier = naifShellTier(width);
  return tier === 'drawer' && width > VERTICAL_NAV_DRAWER ? 'mid' : tier;
}

/** A width in the window's tier, asked of its media queries: under 720, 769, 1080 or 1280, else wide. */
function viewportWidth(view: Window): number {
  for (const below of [720, VERTICAL_NAV_DRAWER + 1, 1080, 1280])
    if (view.matchMedia(`(max-width: ${below - 1}px)`).matches) return below - 1;
  return 1280;
}

// The regions' type lives in core, beside the token the toast stack asks for.
export type { NaifShellRegion };

/**
 * What the shell's parts share (UIStruct `StrctShellService`): the shell
 * gives its own to everything inside it. `mobileNavOpen` is the shell's
 * `drawerOpen`; `closeNav()` closes the drawer and gives the focus back.
 */
@Injectable()
export class NaifShellService {
  private static next = 0;
  /** The navigation drawer is open: the shell's `drawerOpen`, inside a shell. */
  readonly mobileNavOpen: WritableSignal<boolean> = signal(false);
  /** The id of the vertical nav the header's drawer toggle controls. */
  readonly navId = `naif-vnav-${NaifShellService.next++}`;
  /** The header's drawer toggle. Inside a shell the shell gives the focus back itself. */
  drawerToggle: HTMLElement | null = null;
  /**
   * The widths (px), in inline order, of the regions beside the content
   * that come before it — the rail, the navigator — as they stand now; a
   * region that is a drawer, or collapsed, is not among them. The shell
   * measures them; nothing else writes this. (UIStruct's ribbon draws its
   * dividers on them; Naif's lays its words on the shell's own columns.)
   */
  readonly leadColumns = signal<readonly number[]>([]);
  /** UIStruct's colour for the line under the header. Taken, not drawn: colour is state. */
  readonly railTone = signal<string | null>(null);
  /** A `naif-header` is there. */
  readonly headerPresent = signal(false);
  private closer: ((returnFocus: boolean) => void) | null = null;

  /**
   * The shell takes the service over.
   * @internal
   */
  ɵattach(open: WritableSignal<boolean>, close: (returnFocus: boolean) => void): void {
    (this as { mobileNavOpen: WritableSignal<boolean> }).mobileNavOpen = open;
    this.closer = close;
  }

  /** Close the navigation drawer; inside a shell the focus goes back to what opened it. */
  closeNav(): void {
    if (!this.mobileNavOpen()) return;
    if (this.closer) this.closer(true);
    else this.mobileNavOpen.set(false);
  }
}
const ORDER: readonly NaifShellRegion[] = ['bar', 'rail', 'nav', 'main', 'tasks', 'toasts'];

/** The measures when the theme cannot be read (spec §18, `--nf-shell-nav*`). */
const FALLBACK = { nav: 280, mid: 240, min: 220, max: 420 };

/** What the shell asks of the search it focuses on Ctrl K. */
interface ShellSearch {
  focus(): void;
}

/**
 * The application shell (spec §18): one CSS grid of five regions an app
 * composes in this order —
 *
 *   <naif-shell>
 *     <header naif-shell-bar product="Console"> search · jobs · notifications · user </header>
 *     <naif-state-ribbon status="critical" state="Read-only"> … </naif-state-ribbon>   optional
 *     <nav naif-shell-rail [(view)]="view"> <button naif-shell-view …> … </nav>
 *     <nav naif-shell-nav [heading]="viewName()"> tree </nav>
 *     <main naifShellMain> … the page … </main>
 *     <footer naif-taskbar [alarms]="alarms()"></footer>
 *   </naif-shell>
 *
 * The grid is `48px 1fr 36px / 48px var(--nf-nav-width) 1fr`; the regions
 * are parted by 1 px `line-frame` and nothing else — the bar, the rail, the
 * navigator and the taskbar are sheet, the content is ground. The shell
 * fills its container (`height: 100%`) and never scrolls; the content
 * scrolls on its own. Give its container a height: `100vh` for a whole app.
 *
 * Its slots are UIStruct's, in UIStruct's order, wherever the app writes
 * them: the skip link first, then the bar (`naif-header`, or
 * `header[naif-shell-bar]`), then a `naif-state-ribbon` as a row of its own
 * across every column, then the body — the rail, the navigator, the content
 * and anything else — and the foot (`naif-footer`, or `footer[naif-taskbar]`)
 * last. The drawer's scrim is the shell's own, outside the drawer. A body
 * with no content region standing in it — the app's sidebar and column,
 * each in a wrapper of its own, as UIStruct's shell takes them — is
 * UIStruct's row: under the bar, across every column, side by side; its
 * navigator, wherever it is written, is the drawer under 1080 px (K-70),
 * UIStruct's vertical nav from 768 px down (K-73).
 *
 * - The navigator's width is `navWidth` (px; `null` is the default: 280, or
 *   240 between 1080 and 1280 px), dragged on its edge between 220 and 420;
 *   `navCollapsed` takes it away. Both are models, so an app can own them;
 *   otherwise they are remembered in `localStorage` under `storageKey`
 *   (`''` keeps nothing; put the user in the key where people share a
 *   browser).
 * - The tiers (`NaifShellTier`) follow the shell's own width through
 *   container queries. Under 1080 px the navigator is a drawer (UIStruct's
 *   vertical nav from 768 px down, as UIStruct's was) — a sheet
 *   over a scrim, like the layers of §17; `drawerOpen` is its model. It
 *   stands where its column would, against the bar, the rail (or the
 *   shell's edge) and the foot; its mat is on the one side it lays over
 *   the content. Esc and the scrim close it, and so does choosing an object
 *   (`objectChosen()`; a link or a tree item pressed in it does that).
 * - Keyboard: the first focusable element is a "Skip to content" link;
 *   F6 and Shift+F6 walk the regions — bar, rail, navigator, content,
 *   taskbar, and the toasts while there are any — back to where focus last
 *   was in each; Ctrl K (⌘K) focuses the
 *   search (`[naifShellSearch]`; `searchShortcut` turns it off where several
 *   shells share a page).
 * - A `<naif-toast-outlet />` placed inside the shell keeps the toasts 12 px
 *   above the taskbar, and above the task panel while it is open.
 *
 * UIStruct's frame is taken as it is written, into the same regions and
 * the same look: `naif-header` is the bar (with its drawer toggle and its
 * `*naifHeaderAction`s), `naif-rail` the rail (as wide as its labels, 48 px
 * collapsed), `naif-vertical-nav` the navigator's column and drawer, a plain
 * `<main>` the content, `naif-footer` the taskbar's row:
 *
 *   <naif-shell skipLinkTarget="main">
 *     <naif-header> brand · actions </naif-header>
 *     <naif-vertical-nav closeButton> <naif-rail [items]="items" /> </naif-vertical-nav>
 *     <main id="main"> … </main>
 *     <naif-footer> … </naif-footer>
 *   </naif-shell>
 *
 * `NaifShellService` is what they share; a finished navigation closes the
 * drawer (`closeNavOnNavigate`).
 */
@Component({
  selector: 'naif-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NAIF_SHELL_REGIONS, useExisting: forwardRef(() => NaifShell) },
    NaifShellService,
  ],
  template: `@if (skipTarget()) {
      <a
        class="naif-shell__skip"
        [attr.href]="'#' + skipTarget()"
        (click)="skipToContent($event)"
        >{{ skipLinkLabel() || shellText.skip }}</a
      >
    }
    <div class="naif-shell__grid">
      <ng-content select="naif-header, header[naif-shell-bar]" />
      <ng-content select="naif-state-ribbon" />
      @if (drawerOpen()) {
        <!-- naif-vnav__backdrop: UIStruct's class for the same scrim, a hook
             (K-69); no style reads it. -->
        <div class="naif-shell__scrim naif-vnav__backdrop" aria-hidden="true"></div>
      }
      <!-- The body: the rail, the navigator and the content, each a region
           of the grid. naif-shell__main: UIStruct's class for its body row,
           a hook (K-70); no style reads it. -->
      <div class="naif-shell__body naif-shell__main"><ng-content /></div>
      <ng-content select="naif-footer, footer[naif-taskbar]" />
    </div>`,
  host: {
    class: 'naif-shell',
    '[class.naif-shell--collapsed]': 'navCollapsed()',
    '[class.naif-shell--drawer]': 'drawerOpen()',
    '[class.naif-shell--no-rail]': '!regions().rail',
    '[class.naif-shell--no-nav]': '!regions().nav',
    '[class.naif-shell--vertical-nav]': 'verticalNav()',
    '[style.--nf-nav-width.px]': 'navWidth()',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
    '(click)': 'onClick($event)',
  },
  styles: [
    `
      /* The shell is a container: its tiers follow its own width, so a
         shell set in a page behaves as one filling a window. It fills its
         container and never scrolls; the content does. */
      .naif-shell {
        container: naif-shell / inline-size;
        position: relative;
        display: block;
        height: 100%;
        overflow: hidden;
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        /* A toast outlet inside the shell stands 12 px above the taskbar,
           and above the task panel while it is open. */
        --naif-toasts-bottom: calc(var(--nf-shell-taskbar) + 12px);
      }
      .naif-shell:has(.naif-taskbar--open) {
        --naif-toasts-bottom: calc(
          var(--nf-shell-taskbar) + var(--nf-shell-task-panel) + 2 * var(--nf-overlay-mat) + 12px
        );
      }

      /* One grid (spec §18): bar, then rail · navigator · content, then
         the taskbar. The navigator's column is the width the user gave
         (--nf-nav-width), or the tier's default; collapsed, it is 0.
         --naif-shell-start is where the content column begins: the search
         in the bar and the task panel line up with it. */
      .naif-shell__grid {
        --naif-shell-rail-w: var(--nf-shell-rail);
        --naif-shell-nav-default: var(--nf-shell-nav);
        --naif-shell-col: var(--nf-nav-width, var(--naif-shell-nav-default));
        --naif-shell-start: calc(var(--naif-shell-rail-w) + var(--naif-shell-col));
        position: relative;
        display: grid;
        grid-template-rows: auto auto minmax(0, 1fr) auto;
        grid-template-columns: var(--naif-shell-rail-w) var(--naif-shell-col) minmax(0, 1fr);
        grid-template-areas:
          'bar bar bar'
          'ribbon ribbon ribbon'
          'rail nav main'
          'tasks tasks tasks';
        height: 100%;
      }
      /* Collapsed, or an app without a navigator or a rail: no column. */
      .naif-shell--collapsed > .naif-shell__grid,
      .naif-shell--no-nav > .naif-shell__grid {
        --naif-shell-col: 0px;
      }
      .naif-shell--no-rail > .naif-shell__grid {
        --naif-shell-rail-w: 0px;
      }
      .naif-shell__grid > :is(.naif-shell-bar, .naif-header) {
        grid-area: bar;
      }
      /* A state ribbon (K-54) runs under the bar, across every column; its
         row is empty, and takes no height, while there is none. */
      .naif-shell__grid > .naif-state-ribbon {
        grid-area: ribbon;
      }
      .naif-shell__grid > .naif-shell__body > :is(.naif-shell-rail, .naif-rail) {
        grid-area: rail;
      }
      /* UIStruct's rail carries its labels: its column is the navigator's
         middle width while open, the rail's 48 px collapsed. */
      .naif-shell__grid:has(> .naif-shell__body > .naif-rail:not(.naif-rail--collapsed)) {
        --naif-shell-rail-w: var(--nf-shell-nav-mid);
      }
      .naif-shell__grid > .naif-shell__body > :is(.naif-shell-nav, .naif-vertical-nav) {
        grid-area: nav;
      }
      .naif-shell__grid > .naif-shell__body > .naif-shell__content {
        grid-area: main;
      }
      /* The body is no box of its own: its regions are the grid's. */
      .naif-shell__body {
        display: contents;
      }
      /* UIStruct's body (K-70): where no content region stands in it — the
         app wrote its sidebar and its column, each in a wrapper of its own —
         the body is UIStruct's row: under the bar, across every column, its
         children side by side as the app sized them. */
      .naif-shell__grid > .naif-shell__body:not(:has(> :is(.naif-shell__content, main))) {
        position: relative;
        display: flex;
        grid-area: main-start / rail-start / main-end / main-end;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }
      .naif-shell__grid > :is(.naif-taskbar, .naif-footer) {
        grid-area: tasks;
      }
      .naif-shell--collapsed
        > .naif-shell__grid
        > .naif-shell__body
        > :is(.naif-shell-nav, .naif-vertical-nav) {
        display: none;
      }

      /* The content: ground, its own scroll, the page's padding — of the
         shell's width, not the window's. */
      .naif-shell__content {
        min-width: 0;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: clamp(16px, 3cqi, 28px);
        background: var(--nf-surface-ground);
      }
      /* Reached by the skip link or F6: the soft halo turned inward, as for
         an item inside a frame (K-14). */
      .naif-shell__content:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      /* The skip link: the first thing the keyboard meets, seen only then. */
      .naif-shell__skip {
        position: absolute;
        z-index: 5;
        top: 8px;
        inset-inline-start: 8px;
        display: inline-flex;
        align-items: center;
        height: var(--nf-control-m);
        padding: 0 14px;
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font: var(--nf-type-control);
        letter-spacing: var(--nf-type-control-tracking);
        text-decoration: none;
        white-space: nowrap;
      }
      .naif-shell__skip:not(:focus) {
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }

      /* The drawer's scrim dims only the content. It is drawn while the
         drawer is open, and seen where the navigator is a drawer. */
      .naif-shell__scrim {
        display: none;
        position: absolute;
        z-index: 1;
        grid-area: main-start / rail-start / main-end / main-end;
        inset-block: 0;
        inset-inline: var(--naif-shell-rail-w) 0;
        background: var(--nf-overlay-scrim);
      }

      /* 1080–1279: the navigator starts narrower. So it does down to 769 px
         beside UIStruct's vertical nav, which is a drawer only from 768 px
         down, as UIStruct's was (K-73). */
      @container naif-shell (1080px <= width < 1280px) {
        .naif-shell__grid {
          --naif-shell-nav-default: var(--nf-shell-nav-mid);
        }
      }
      @container naif-shell (768px < width < 1080px) {
        .naif-shell--vertical-nav > .naif-shell__grid {
          --naif-shell-nav-default: var(--nf-shell-nav-mid);
        }
      }

      /* Under 1080: the navigator leaves the grid and becomes a drawer — a
         sheet laid over the content beside the rail, over a scrim that dims
         only the content (spec §18, §17). It stands where its column would:
         against the bar, the rail (or the shell's edge) and the foot, whose
         lines already part it from them. Its mat is on the one side it lays
         over the content, where it cuts the content's lines; on the other
         three it would only leave a strip of ground inside the frame
         (K-65). clip-path has no logical sides: the right to left one is
         below. */
      @container naif-shell (width < 1080px) {
        .naif-shell:not(.naif-shell--vertical-nav) > .naif-shell__grid {
          --naif-shell-col: 0px;
        }
        .naif-shell__grid > .naif-shell__body > .naif-shell-nav {
          display: none;
          position: absolute;
          z-index: 2;
          grid-area: main-start / rail-start / main-end / main-end;
          inset-block: 0;
          inset-inline-start: var(--naif-shell-rail-w);
          width: min(
            var(--nf-nav-width, var(--nf-shell-nav)),
            100% - var(--naif-shell-rail-w) - var(--nf-overlay-mat)
          );
          max-inline-size: var(--naif-drawer-max, none);
          border-inline-end: 0;
          box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
          clip-path: inset(0 calc(-1 * var(--nf-overlay-mat)) 0 0);
        }
        .naif-shell__grid > .naif-shell__body > .naif-shell-nav:dir(rtl) {
          clip-path: inset(0 0 0 calc(-1 * var(--nf-overlay-mat)));
        }
        .naif-shell--drawer > .naif-shell__grid > .naif-shell__body > .naif-shell-nav {
          display: flex;
        }
        .naif-shell--drawer:not(.naif-shell--vertical-nav)
          > .naif-shell__grid
          > .naif-shell__scrim {
          display: block;
        }
      }

      /* UIStruct's vertical nav is a drawer from 768 px down, as UIStruct's
         was (max-width: 768px); wider, it is a column beside the content
         (K-73). As a drawer it stands and looks as the navigator does
         under 1080 px. */
      @container naif-shell (width <= 768px) {
        .naif-shell__grid {
          --naif-shell-col: 0px;
        }
        .naif-shell__grid > .naif-shell__body > .naif-vertical-nav {
          display: none;
          position: absolute;
          z-index: 2;
          grid-area: main-start / rail-start / main-end / main-end;
          inset-block: 0;
          inset-inline-start: var(--naif-shell-rail-w);
          width: min(
            var(--nf-nav-width, var(--nf-shell-nav)),
            100% - var(--naif-shell-rail-w) - var(--nf-overlay-mat)
          );
          max-inline-size: var(--naif-drawer-max, none);
          border-inline-end: 0;
          box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
          clip-path: inset(0 calc(-1 * var(--nf-overlay-mat)) 0 0);
        }
        .naif-shell__grid > .naif-shell__body > .naif-vertical-nav:dir(rtl) {
          clip-path: inset(0 0 0 calc(-1 * var(--nf-overlay-mat)));
        }
        .naif-shell--drawer > .naif-shell__grid > .naif-shell__body > .naif-vertical-nav {
          display: flex;
        }
        /* In UIStruct's body the navigator is the drawer wherever the app
           wrote it, laid over the row from the shell's edge; the width the
           app gave it holds, up to the row less the mat. */
        .naif-shell__grid
          > .naif-shell__body:not(:has(> :is(.naif-shell__content, main)))
          .naif-vertical-nav {
          display: none;
          position: absolute;
          z-index: 2;
          inset-block: 0;
          inset-inline-start: 0;
          width: min(var(--nf-nav-width, var(--nf-shell-nav)), 100% - var(--nf-overlay-mat));
          max-inline-size: min(var(--naif-drawer-max, 100%), 100% - var(--nf-overlay-mat));
          border-inline-end: 0;
          box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
          clip-path: inset(0 calc(-1 * var(--nf-overlay-mat)) 0 0);
        }
        .naif-shell__grid
          > .naif-shell__body:not(:has(> :is(.naif-shell__content, main)))
          .naif-vertical-nav:dir(rtl) {
          clip-path: inset(0 0 0 calc(-1 * var(--nf-overlay-mat)));
        }
        .naif-shell--drawer
          > .naif-shell__grid
          > .naif-shell__body:not(:has(> :is(.naif-shell__content, main)))
          .naif-vertical-nav {
          display: flex;
        }
        .naif-shell--drawer > .naif-shell__grid > .naif-shell__scrim {
          display: block;
        }
      }

      /* Under 720: the rail goes into the drawer too, before the navigator;
         the bar's menu button opens them. The rail stands against the
         shell's edge and the navigator beside it, so the mat is the
         navigator's alone — the rail's, only where there is no navigator. */
      @container naif-shell (width < 720px) {
        .naif-shell__grid,
        .naif-shell__grid:has(> .naif-shell__body > .naif-rail:not(.naif-rail--collapsed)) {
          --naif-shell-rail-w: 0px;
        }
        /* UIStruct's rail goes into the drawer as the view rail does: its
           icons alone. */
        .naif-shell__grid
          > .naif-shell__body
          > .naif-rail
          :is(.naif-rail__label, .naif-rail__trailing, .naif-rail__toggle-label) {
          display: none;
        }
        .naif-shell__grid > .naif-shell__body > :is(.naif-shell-rail, .naif-rail) {
          display: none;
          position: absolute;
          z-index: 2;
          grid-area: main-start / rail-start / main-end / main-end;
          inset-block: 0;
          inset-inline-start: 0;
          width: var(--nf-shell-rail);
        }
        .naif-shell--no-nav
          > .naif-shell__grid
          > .naif-shell__body
          > :is(.naif-shell-rail, .naif-rail) {
          box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
          clip-path: inset(0 calc(-1 * var(--nf-overlay-mat)) 0 0);
        }
        .naif-shell--no-nav
          > .naif-shell__grid
          > .naif-shell__body
          > :is(.naif-shell-rail, .naif-rail):dir(rtl) {
          clip-path: inset(0 0 0 calc(-1 * var(--nf-overlay-mat)));
        }
        .naif-shell--drawer
          > .naif-shell__grid
          > .naif-shell__body
          > :is(.naif-shell-rail, .naif-rail) {
          display: flex;
        }
        .naif-shell__grid > .naif-shell__body > :is(.naif-shell-nav, .naif-vertical-nav) {
          inset-inline-start: var(--nf-shell-rail);
          width: min(
            var(--nf-nav-width, var(--nf-shell-nav)),
            100% - var(--nf-shell-rail) - var(--nf-overlay-mat)
          );
        }
        .naif-shell--no-rail
          > .naif-shell__grid
          > .naif-shell__body
          > :is(.naif-shell-nav, .naif-vertical-nav) {
          inset-inline-start: 0;
          width: min(var(--nf-nav-width, var(--nf-shell-nav)), 100% - var(--nf-overlay-mat));
        }
      }

      /* Forced colours: the regions keep their lines (the system draws
         them in its own colour); the drawer, whose mat is gone, takes an
         edge; focus in the content is an outline. */
      @media (forced-colors: active) {
        .naif-shell__content:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-shell__skip {
          border: 1px solid ButtonText;
        }
        @container naif-shell (width < 1080px) {
          .naif-shell__grid > .naif-shell__body > .naif-shell-nav {
            border: 1px solid CanvasText;
          }
        }
        @container naif-shell (width <= 768px) {
          .naif-shell__grid > .naif-shell__body > .naif-vertical-nav,
          .naif-shell__grid
            > .naif-shell__body:not(:has(> :is(.naif-shell__content, main)))
            .naif-vertical-nav {
            border: 1px solid CanvasText;
          }
        }
        @container naif-shell (width < 720px) {
          .naif-shell__grid > .naif-shell__body > :is(.naif-shell-rail, .naif-rail) {
            border: 1px solid CanvasText;
          }
        }
      }
    `,
  ],
})
export class NaifShell implements OnInit {
  private static mains = 0;
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /**
   * The shell's element.
   * @internal
   */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The navigator's width in px, held between 220 and 420; `null` is the tier's default. */
  readonly navWidth = model<number | null>(null);
  /** The navigator is taken away (width 0); the rail's views bring it back. */
  readonly navCollapsed = model(false);
  /** Under 1080 px (UIStruct's vertical nav: 768 and under): the navigator's drawer is open. */
  readonly drawerOpen = model(false);
  /**
   * Where width and collapse are remembered in `localStorage`; `''`
   * remembers nothing. A key that changes — the user's own, known after
   * sign-in — is read before anything is written under it (review R-33).
   */
  readonly storageKey = input('naif-shell');
  /** Ctrl K and ⌘K focus the search; off where several shells share a page. */
  readonly searchShortcut = input(true, { transform: booleanAttribute });
  /** The skip link's words. Empty: the words' "Skip to content" (`provideNaifShellText`). */
  readonly skipLinkLabel = input('');
  /** The id the skip link goes to; unset, the content region (`naifShellMain`, a plain `<main>`). */
  readonly skipLinkTarget = input<string | null>(null);
  /** The name of what closes the navigation drawer, where a part gives none (UIStruct). */
  readonly closeNavLabel = input('');
  /** A finished navigation closes the drawer (it needs a `Router`). */
  readonly closeNavOnNavigate = input(true, { transform: booleanAttribute });
  protected readonly shellText = inject(NAIF_SHELL_TEXT);
  private readonly service = inject(NaifShellService);

  private readonly measured = signal<NaifShellTier | null>(null);
  /** The width the tier was last measured at (px). */
  private measuredWidth: number | null = null;
  /** The tier of the shell's width now; `wide` until it is measured. */
  readonly tier = computed<NaifShellTier>(() => this.measured() ?? 'wide');
  /**
   * Under 1080 px (768 and under for UIStruct's vertical nav), where the navigator is a drawer.
   * @internal
   */
  readonly drawerTier = computed(() => this.tier() === 'drawer' || this.tier() === 'narrow');
  /**
   * The navigator is on screen: beside the content, or as an open drawer.
   * @internal
   */
  readonly navShown = computed(() =>
    this.drawerTier() ? this.drawerOpen() : !this.navCollapsed(),
  );
  /**
   * The navigator's width as drawn (px).
   * @internal
   */
  readonly navShownWidth = computed(
    () => this.navWidth() ?? (this.tier() === 'mid' ? this.limits().mid : this.limits().nav),
  );

  protected readonly regions = signal<Partial<Record<NaifShellRegion, HTMLElement>>>({});
  /** The navigator is UIStruct's vertical nav, a drawer only from 768 px down (K-73). */
  protected readonly verticalNav = computed(
    () => this.regions().nav?.localName === 'naif-vertical-nav',
  );
  protected readonly mainId = computed(() => this.regions().main?.id ?? '');
  /** Where the skip link goes: `skipLinkTarget`, else the content region. */
  protected readonly skipTarget = computed(() => this.skipLinkTarget() || this.mainId());
  /** A plain `<main>` the shell took as its content region. */
  private readonly plainMain = signal<HTMLElement | null>(null);
  private readonly lastFocus = new Map<NaifShellRegion, HTMLElement>();
  private readonly restored = signal(false);
  /** The key whose remembered state the shell has read. */
  private readKey: string | null = null;
  private search: ShellSearch | null = null;
  private opener: HTMLElement | null = null;

  constructor() {
    // Remember width and collapse, once the remembered ones are read — and
    // under a new key, once that key's own are read.
    effect(() => {
      const key = this.storageKey();
      const state = { width: this.navWidth(), collapsed: this.navCollapsed() };
      if (!this.restored()) return;
      if (key !== this.readKey) {
        untracked(() => this.restore(key));
        return;
      }
      if (!key) return;
      untracked(() => {
        try {
          this.doc.defaultView?.localStorage.setItem(key, JSON.stringify(state));
        } catch {
          // Storage unavailable: the width lasts for the page.
        }
      });
    });

    // UIStruct's parts share the service; inside the shell its drawer is this one.
    this.service.ɵattach(this.drawerOpen, (back) => this.closeDrawer(back));

    // A finished navigation closes the drawer (UIStruct's closeNavOnNavigate).
    inject(Router, { optional: true })
      ?.events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!(event instanceof NavigationEnd) || !this.closeNavOnNavigate()) return;
        // Open on any width, as UIStruct's closes it: a drawer an app opened
        // where none is drawn closes too, without moving the focus.
        if (this.drawerTier()) this.objectChosen();
        else if (this.drawerOpen()) {
          this.opener = null;
          this.drawerOpen.set(false);
        }
      });

    // A plain <main> among the regions is the content (UIStruct writes it so):
    // it takes the content's place, look and id, and is inert under the drawer.
    afterNextRender(() => {
      if (this.regions().main) return;
      const main = this.host.querySelector<HTMLElement>(
        ':scope > .naif-shell__grid > .naif-shell__body > main',
      );
      if (!main) return;
      main.classList.add('naif-shell__content');
      if (!main.id) main.id = `naif-shell-main-${NaifShell.mains++}`;
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      this.plainMain.set(main);
      this.attachRegion('main', main);
    });
    effect(() => {
      const main = this.plainMain();
      if (main) main.toggleAttribute('inert', this.drawerOpen() && this.drawerTier());
    });

    // No content region: no skip link that goes nowhere, and a word why (§6).
    // A `skipLinkTarget` is a place the link goes, written by the page (K-69).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        if (!this.skipTarget())
          naifWarn(
            'naif-shell',
            "The shell has no content region, so it draws no skip link. Mark the page's " +
              'content with naifShellMain.',
          );
      });

    // Ctrl K, ⌘K: the search, from anywhere in the document.
    const onKey = (event: KeyboardEvent) => {
      if (!this.searchShortcut() || !this.search || event.defaultPrevented) return;
      if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      this.focusSearch();
    };
    this.doc.addEventListener('keydown', onKey);
    this.destroyRef.onDestroy(() => this.doc.removeEventListener('keydown', onKey));

    // F6 from outside the shell's element: from <body> — at page load, or
    // when the focused element went away — and from a region that lives
    // elsewhere (the toasts in <body>). Inside, the shell's own listener has it.
    const onF6 = (event: KeyboardEvent) => {
      if (event.key !== 'F6' || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (event.defaultPrevented || !(target instanceof Node) || this.host.contains(target)) return;
      const nowhere = target === this.doc.body || target === this.doc.documentElement;
      const regions = this.regions();
      if (!nowhere && !ORDER.some((k) => regions[k]?.contains(target))) return;
      event.preventDefault();
      this.cycle(event.shiftKey);
    };
    this.doc.addEventListener('keydown', onF6);
    this.destroyRef.onDestroy(() => this.doc.removeEventListener('keydown', onF6));

    // A navigator that comes or goes may move the drawer's breakpoint.
    effect(() => {
      this.verticalNav();
      untracked(() => {
        if (this.measuredWidth !== null) this.measureTier(this.measuredWidth);
      });
    });

    // The drawer closed by its flag alone (UIStruct's mobileNavOpen.set(false))
    // with the focus in it: the focus lands as when an object is chosen,
    // never on <body>. Where it is already somewhere seen, it stays.
    let wasOpen = false;
    effect(() => {
      const open = this.drawerOpen();
      if (wasOpen && !open && untracked(this.drawerTier)) untracked(() => this.landAfterDrawer());
      wasOpen = open;
    });

    // The tier follows the shell's own width.
    afterNextRender(() => {
      const view = this.doc.defaultView as (Window & typeof globalThis) | null;
      // A shell with no width yet — or in a document that lays nothing out,
      // a test's — takes the window's, as UIStruct's drawer read it, until
      // its own is measured.
      if (typeof view?.matchMedia === 'function' && !this.host.getBoundingClientRect().width)
        this.measureTier(viewportWidth(view));
      if (!view?.ResizeObserver) return;
      const observer = new view.ResizeObserver((entries) => {
        const box = entries[entries.length - 1];
        const width = box.contentBoxSize?.[0]?.inlineSize ?? box.contentRect.width;
        this.measureTier(width);
      });
      observer.observe(this.host);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });

    // The widths before the content (UIStruct's leadColumns): measured once
    // drawn, and again when a region comes or goes, the tier changes, the
    // navigator is resized or collapsed, or a region's own width changes.
    effect(() => {
      this.regions();
      this.tier();
      this.navWidth();
      this.navCollapsed();
      this.drawerOpen();
      untracked(() => afterNextRender(() => this.measureLead(), { injector: this.injector }));
    });
    afterNextRender(() => {
      const view = this.doc.defaultView as (Window & typeof globalThis) | null;
      if (!view?.ResizeObserver) return;
      const observer = new view.ResizeObserver(() => this.measureLead());
      const watched = new WeakSet<Element>();
      const watch = effect(
        () => {
          const { rail, nav } = this.regions();
          for (const el of [rail, nav]) {
            if (!el || watched.has(el)) continue;
            watched.add(el);
            observer.observe(el);
          }
        },
        { injector: this.injector },
      );
      this.destroyRef.onDestroy(() => {
        watch.destroy();
        observer.disconnect();
      });
    });
  }

  /** The in-flow widths of the rail and the navigator, into the service's `leadColumns`. */
  private measureLead(): void {
    const view = this.doc.defaultView;
    if (!view) return;
    const { rail, nav } = this.regions();
    const lead: number[] = [];
    for (const el of [rail, nav]) {
      if (!el?.isConnected) continue;
      const style = view.getComputedStyle(el);
      if (style.display === 'none' || style.position === 'absolute' || style.position === 'fixed')
        continue;
      lead.push(Math.round(el.getBoundingClientRect().width));
    }
    const was = this.service.leadColumns();
    if (was.length !== lead.length || lead.some((w, i) => w !== was[i]))
      this.service.leadColumns.set(lead);
  }

  ngOnInit(): void {
    this.restore(this.storageKey());
    this.restored.set(true);
  }

  /** Read what a key remembers; with nothing there, what is on screen stays. */
  private restore(key: string): void {
    this.readKey = key;
    if (!key) return;
    try {
      const raw = this.doc.defaultView?.localStorage.getItem(key);
      const saved = raw ? (JSON.parse(raw) as { width?: unknown; collapsed?: unknown }) : null;
      if (saved && typeof saved.width === 'number') this.navWidth.set(this.clamp(saved.width));
      if (saved && saved.width === null) this.navWidth.set(null);
      if (saved && typeof saved.collapsed === 'boolean') this.navCollapsed.set(saved.collapsed);
    } catch {
      // Nothing remembered, or nothing readable: the defaults hold.
    }
  }

  /**
   * Set the tier for a width (px). The shell measures itself; call it only to test.
   * @internal
   */
  measureTier(width: number): void {
    this.measuredWidth = width;
    const was = this.measured();
    const now = untracked(this.verticalNav) ? verticalNavTier(width) : naifShellTier(width);
    if (was === now) return;
    const nav = this.regions().nav;
    const active = this.doc.activeElement;
    const held = !!nav && active instanceof Node && nav.contains(active);
    this.measured.set(now);
    // Wide enough for the navigator beside the content: no drawer is open.
    const drawer = (t: NaifShellTier | null) => t === 'drawer' || t === 'narrow';
    if (was !== null && drawer(was) && !drawer(now) && this.drawerOpen()) {
      this.drawerOpen.set(false);
      this.opener = null;
    }
    // The navigator went away under the focus (the window narrowed, 200%
    // zoom): the focus goes to the content, never to <body>.
    if (held && !this.navShown()) this.landAfterDrawer();
  }

  /**
   * The measures of the navigator from the theme: default, min, max (px).
   * @internal
   */
  limits(): { nav: number; mid: number; min: number; max: number } {
    const style = this.doc.defaultView?.getComputedStyle(this.host);
    const px = (name: string, fallback: number) => {
      const value = parseFloat(style?.getPropertyValue(name) ?? '');
      return Number.isFinite(value) ? value : fallback;
    };
    return {
      nav: px('--nf-shell-nav', FALLBACK.nav),
      mid: px('--nf-shell-nav-mid', FALLBACK.mid),
      min: px('--nf-shell-nav-min', FALLBACK.min),
      max: px('--nf-shell-nav-max', FALLBACK.max),
    };
  }

  /**
   * A width held between the measures, in whole px.
   * @internal
   */
  clamp(width: number): number {
    const { min, max } = this.limits();
    return Math.round(Math.min(max, Math.max(min, width)));
  }

  /**
   * Give the navigator a width (held between the measures); `null` goes back to the default.
   * @internal
   */
  resizeNav(width: number | null): void {
    this.navWidth.set(width === null ? null : this.clamp(width));
  }

  /**
   * Show the navigator: beside the content, or as the drawer under 1080 px.
   * A view of the rail calls this; `from` gets focus back when the drawer closes.
   */
  showNav(from?: HTMLElement | null): void {
    if (this.drawerTier()) this.openDrawer(from);
    else this.navCollapsed.set(false);
  }

  /** Take the navigator away: collapse it, or close the drawer. */
  hideNav(): void {
    if (this.drawerTier()) {
      this.closeDrawer(true);
      return;
    }
    const nav = this.regions().nav;
    const hadFocus = !!nav && nav.contains(this.doc.activeElement);
    this.navCollapsed.set(true);
    // Focus was in what is now gone: it goes to the view that brings it back.
    if (hadFocus) this.landOn(['rail', 'main']);
  }

  /** Open the drawer; focus goes into it, and back to `from` (or what had it) on closing. */
  openDrawer(from?: HTMLElement | null): void {
    if (this.drawerOpen()) return;
    const active = this.doc.activeElement;
    this.opener = from ?? (active instanceof HTMLElement ? active : null);
    this.drawerOpen.set(true);
    this.landAfterRender([this.tier() === 'narrow' ? 'rail' : 'nav', 'nav']);
  }

  /** Close the drawer; focus that was in it goes back to what opened it. */
  closeDrawer(returnFocus = false): void {
    if (!this.drawerOpen()) return;
    const inside = this.drawerHolds(this.doc.activeElement);
    const back = this.opener;
    this.opener = null;
    this.drawerOpen.set(false);
    if (!returnFocus && !inside) return;
    if (back?.isConnected && !this.drawerHolds(back)) back.focus();
    else this.landAfterDrawer();
  }

  toggleDrawer(from?: HTMLElement | null): void {
    if (this.drawerOpen()) this.closeDrawer(true);
    else this.openDrawer(from);
  }

  /**
   * An object was chosen in the navigator: under 1080 px the drawer closes
   * and focus goes to the content, where the object now is.
   */
  objectChosen(): void {
    if (!this.drawerTier() || !this.drawerOpen()) return;
    this.opener = null;
    this.drawerOpen.set(false);
    // The content is inert until the drawer is drawn closed.
    this.landAfterDrawer();
  }

  /** Focus the search (`[naifShellSearch]`), as Ctrl K does. */
  focusSearch(): void {
    this.search?.focus();
  }

  /**
   * The ids of what the drawer holds, for a button's `aria-controls`.
   * @internal
   */
  drawerIds(): string {
    const { rail, nav } = this.regions();
    const ids = this.tier() === 'narrow' ? [rail?.id, nav?.id] : [nav?.id];
    return ids.filter(Boolean).join(' ');
  }

  /**
   * @internal A region says it is there.
   * @internal
   */
  attachRegion(kind: NaifShellRegion, el: HTMLElement): void {
    this.regions.update((r) => ({ ...r, [kind]: el }));
  }

  /**
   * @internal A region is gone.
   * @internal
   */
  detachRegion(kind: NaifShellRegion, el: HTMLElement): void {
    if (this.regions()[kind] !== el) return;
    this.regions.update((r) => {
      const next = { ...r };
      delete next[kind];
      return next;
    });
    this.lastFocus.delete(kind);
  }

  /**
   * @internal The search says it is there.
   * @internal
   */
  attachSearch(search: ShellSearch | null): void {
    this.search = search;
  }

  /**
   * @internal The element of a region, once it is there.
   * @internal
   */
  region(kind: NaifShellRegion): HTMLElement | undefined {
    return this.regions()[kind];
  }

  protected skipToContent(event: Event): void {
    // The link's href would leave the app (a base href); focus is the jump.
    event.preventDefault();
    const id = this.skipLinkTarget();
    const target = id ? this.doc.getElementById(id) : this.regions().main;
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  }

  protected onClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.classList.contains('naif-shell__scrim'))
      this.closeDrawer(true);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'F6' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      this.cycle(event.shiftKey);
      return;
    }
    if (
      event.key === 'Escape' &&
      !event.defaultPrevented &&
      this.drawerOpen() &&
      this.drawerTier()
    ) {
      event.preventDefault();
      this.closeDrawer(true);
    }
  }

  protected onFocusin(event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const regions = this.regions();
    for (const kind of ORDER) {
      if (regions[kind]?.contains(target)) {
        this.lastFocus.set(kind, target);
        return;
      }
    }
  }

  /** True while the drawer is open and `el` is in it. */
  private drawerHolds(el: Element | null): boolean {
    if (!el || !this.drawerOpen() || !this.drawerTier()) return false;
    const { rail, nav } = this.regions();
    return !!nav?.contains(el) || (this.tier() === 'narrow' && !!rail?.contains(el));
  }

  /** Can F6 go there now? */
  private reachable(kind: NaifShellRegion, el: HTMLElement): boolean {
    if (el.hidden || el.closest('[inert]')) return false;
    if (kind === 'nav') return this.navShown();
    if (kind === 'rail') return this.tier() !== 'narrow' || this.drawerOpen();
    return true;
  }

  /** F6, Shift+F6: the next region, round. */
  private cycle(back: boolean): void {
    const regions = this.regions();
    const list = ORDER.filter((k) => regions[k] && this.reachable(k, regions[k]!));
    if (!list.length) return;
    const active = this.doc.activeElement;
    const at = list.findIndex((k) => regions[k]!.contains(active));
    const step = back ? list.length - 1 : 1;
    const next = at < 0 ? (back ? list.length - 1 : 0) : (at + step) % list.length;
    this.focusRegion(list[next]);
  }

  /**
   * Once the drawer is drawn closed, focus that was in it, or fell to
   * <body>, goes to the content, where the chosen object now is: the
   * content region, else the page's own `<main>` in UIStruct's body (K-70),
   * else the button that opens the drawer (☰). Focus that is somewhere
   * seen stays there (K-73).
   */
  private landAfterDrawer(): void {
    afterNextRender(
      () => {
        if (!this.focusFell()) return;
        const { main } = this.regions();
        if (main && this.reachable('main', main)) {
          this.focusRegion('main', false);
          return;
        }
        const own = Array.from(
          this.host.querySelectorAll<HTMLElement>(
            ':scope > .naif-shell__grid > .naif-shell__body main',
          ),
        ).find((el) => !this.regions().nav?.contains(el) && shown(el));
        if (own) {
          if (!own.hasAttribute('tabindex')) own.setAttribute('tabindex', '-1');
          own.focus();
          return;
        }
        const toggle =
          this.service.drawerToggle ??
          this.host.querySelector<HTMLElement>('.naif-header__toggle, .naif-shell-bar__menu');
        if (toggle?.isConnected && shown(toggle)) toggle.focus();
      },
      { injector: this.injector },
    );
  }

  /** The focus is nowhere seen: on <body>, or in the navigator or rail the closed drawer hides. */
  private focusFell(): boolean {
    const active = this.doc.activeElement;
    if (!active || active === this.doc.body || active === this.doc.documentElement) return true;
    const { nav, rail } = this.regions();
    if (nav?.contains(active)) return !this.navShown();
    if (rail?.contains(active) && this.tier() === 'narrow') return !this.drawerOpen();
    return active instanceof HTMLElement && !shown(active);
  }

  /** Once the shell is drawn anew, focus the first of these regions that is there. */
  private landAfterRender(kinds: NaifShellRegion[]): void {
    afterNextRender(() => this.landOn(kinds), { injector: this.injector });
  }

  /** Focus the first of these regions that is there. */
  private landOn(kinds: NaifShellRegion[]): void {
    const regions = this.regions();
    const kind = kinds.find((k) => regions[k] && this.reachable(k, regions[k]!));
    if (kind) this.focusRegion(kind, false);
  }

  /** Into a region: where focus last was in it, else its landing place. */
  private focusRegion(kind: NaifShellRegion, remember = true): void {
    const el = this.regions()[kind];
    if (!el) return;
    const last = remember ? this.lastFocus.get(kind) : undefined;
    const target =
      last && last.isConnected && el.contains(last) && (last === el || shown(last))
        ? last
        : this.landing(kind, el);
    target.focus();
  }

  /**
   * Where focus lands in a region it has not been in: the content itself
   * (to read and scroll), the rail's current view, the navigator's filter,
   * else the first thing that takes focus — else the region itself.
   */
  private landing(kind: NaifShellRegion, el: HTMLElement): HTMLElement {
    if (kind === 'main') return el;
    const preferred =
      kind === 'rail'
        ? el.querySelector<HTMLElement>('[aria-current="true"]')
        : kind === 'nav'
          ? el.querySelector<HTMLElement>('input')
          : null;
    if (preferred && shown(preferred)) return preferred;
    const first = tabbables(el)[0];
    if (first) return first;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    return el;
  }
}

/**
 * The content region of the shell: put it on the app's `<main>`.
 *
 *   <main naifShellMain> … breadcrumb, header, tabs, the page … </main>
 *
 * It scrolls on its own and takes the page's padding,
 * `clamp(16px, 3cqi, 28px)` of the shell's width. It is the skip link's
 * target (`tabindex="-1"`), and inert while the navigator's drawer is open
 * over it. (A documentation figure inside a page that already has a `<main>`
 * may put it on a `<div>`.)
 */
@Directive({
  selector: '[naifShellMain]',
  host: {
    class: 'naif-shell__content',
    tabindex: '-1',
    '[attr.id]': 'id()',
    '[attr.inert]': 'inert() ? "" : null',
  },
})
export class NaifShellMain {
  private static next = 0;
  private readonly shell = inject(NaifShell, { optional: true });
  /** The element's id: the skip link's target. */
  readonly id = input(`naif-shell-main-${NaifShellMain.next++}`);
  protected readonly inert = computed(
    () => !!this.shell && this.shell.drawerOpen() && this.shell.drawerTier(),
  );

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.shell?.attachRegion('main', el);
    inject(DestroyRef).onDestroy(() => this.shell?.detachRegion('main', el));
  }
}

/**
 * The shell's global search: on the bar's search field, or on its input.
 *
 *   <naif-field naifShellSearch label="Search" labelHidden unit="Ctrl K">
 *     <input naif-input type="search" placeholder="Search objects, tasks and settings" />
 *   </naif-field>
 *
 * Ctrl K and ⌘K focus it from anywhere in the document (`aria-keyshortcuts`
 * says so). Write the key in the plate (`unit`) to show it.
 */
@Directive({
  selector: '[naifShellSearch]',
})
export class NaifShellSearch implements ShellSearch {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly shell = inject(NaifShell, { optional: true });

  constructor() {
    this.shell?.attachSearch(this);
    afterNextRender(() => this.input()?.setAttribute('aria-keyshortcuts', 'Control+K Meta+K'));
    inject(DestroyRef).onDestroy(() => this.shell?.attachSearch(null));
  }

  /**
   * The text input it holds, or is.
   * @internal
   */
  input(): HTMLInputElement | HTMLTextAreaElement | null {
    if (this.host instanceof HTMLInputElement || this.host instanceof HTMLTextAreaElement)
      return this.host;
    return this.host.querySelector('input, textarea');
  }

  /**
   * Focus the input and select what is written in it.
   * @internal
   */
  focus(): void {
    const input = this.input();
    if (!input) return;
    input.focus();
    input.select();
  }
}
