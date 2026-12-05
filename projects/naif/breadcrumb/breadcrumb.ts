import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  Injector,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NAIF_TEXT } from '@akcelik/naif/text';
import {
  ɵNaifLinkParts as NaifLinkParts,
  NaifRouterLink,
  ɵnaifLinkParts as naifLinkParts,
} from '@akcelik/naif/core';
import { NaifDropdown, NaifDropdownItem, NaifDropdownTrigger } from '@akcelik/naif/dropdown';
import { ActivatedRoute, Params, Router, RouterLink, UrlTree } from '@angular/router';

/**
 * One level of a trail: its name, and where it goes — a router link
 * (`link`, commands or a URL, as `routerLink` takes them) or a plain `href`.
 * A level with neither is a name only (a group with no page of its own).
 */
export interface NaifCrumb {
  label: string;
  /** A plain URL. */
  href?: string;
  /**
   * Router commands, a URL or a `UrlTree`; wins over `href`. A URL keeps its
   * query and fragment: `'/dc/dc2?view=map'`.
   */
  link?: NaifRouterLink;
  /** The query of a `link`, as `routerLink` takes it; wins over one in the URL. */
  queryParams?: Params;
  /** The fragment of a `link`, without `#`. */
  fragment?: string;
}

/**
 * One level of a trail written in place (UIStruct's breadcrumb item):
 *
 *   <naif-breadcrumb>
 *     <naif-breadcrumb-item><a routerLink="/dc/dc2">DC2</a></naif-breadcrumb-item>
 *     <naif-breadcrumb-item interactive (activated)="open('volumes')">Volumes</naif-breadcrumb-item>
 *     <naif-breadcrumb-item current>DC2.TnD.VG.01</naif-breadcrumb-item>
 *   </naif-breadcrumb>
 *
 * Its content is the level: words, or a link of the page's own. `current`
 * is the page itself (`aria-current="page"`). `interactive` makes the level
 * a native button that emits `activated` — a trail that does not route, a
 * folder's path.
 */
@Component({
  selector: 'naif-breadcrumb-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  template: `<ng-template #words><ng-content /></ng-template>
    @if (interactive() && !current()) {
      <button type="button" class="naif-breadcrumb__link" (click)="activated.emit()">
        <ng-container [ngTemplateOutlet]="words" />
      </button>
    } @else {
      <span [class]="current() ? 'naif-breadcrumb__current' : 'naif-breadcrumb__text'"
        ><ng-container [ngTemplateOutlet]="words"
      /></span>
    }`,
  host: {
    class: 'naif-breadcrumb-item',
    role: 'listitem',
    '[class.naif-breadcrumb-item--current]': 'current()',
    '[class.naif-breadcrumb-item--interactive]': 'interactive()',
    '[attr.aria-current]': "current() ? 'page' : null",
  },
})
export class NaifBreadcrumbItem {
  /** The page itself: `aria-current="page"`, a step darker. */
  readonly current = input(false, { transform: booleanAttribute });
  /** The level is a button that emits `activated`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** An `interactive` level was activated. */
  readonly activated = output<void>();
}

/** A slot of the drawn trail: a level, or the fold that holds the middle. */
type Slot = { crumb: NaifCrumb; fold?: undefined } | { crumb?: undefined; fold: NaifCrumb[] };

/**
 * Where the page stands, from the top (spec §10): the first of the five parts
 * of an object page, on the ground, in the meta size and the tertiary ink.
 *
 *   <naif-breadcrumb
 *     [items]="[{ label: 'DC2', link: '/dc/dc2' }, { label: 'Storage', link: '/dc/dc2/storage' },
 *               { label: 'Volume groups', link: '/dc/dc2/storage/vg' }]"
 *     current="DC2.TnD.VG.01" />
 *
 * - `<nav aria-label="Breadcrumb">` round an ordered list; the `/` between
 *   levels is hidden from assistive technology. Links carry no underline;
 *   the pointer darkens them to the primary ink, the keyboard gives them the
 *   halo (K-14).
 * - `current` is the page itself, last, as words, not a link, with
 *   `aria-current="page"`. Left out, the trail ends at the parent.
 * - A long trail folds its middle: past `max` levels (current included) the
 *   first stays, then a "…" that opens a menu of the folded levels, then the
 *   last ones. A level in that menu goes where its crumb would. `max` 0
 *   never folds. Whatever still does not fit wraps onto a second line.
 * - The trail keeps 18 px under itself, the room the spec gives before the
 *   object header.
 * - Or the levels are written in place, `naif-breadcrumb-item`s, as UIStruct
 *   writes them; the slashes come between them all the same.
 */
@Component({
  selector: 'naif-breadcrumb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RouterLink, NaifDropdown, NaifDropdownItem, NaifDropdownTrigger],
  template: `<nav class="naif-breadcrumb__nav" [attr.aria-label]="name()">
    <ol class="naif-breadcrumb__list">
      @for (slot of slots(); track $index; let first = $first) {
        <li class="naif-breadcrumb__item">
          @if (!first) {
            <span class="naif-breadcrumb__sep" aria-hidden="true">/</span>
          }
          @if (slot.fold) {
            <button
              type="button"
              class="naif-breadcrumb__fold"
              [attr.aria-label]="foldLabel() || words.moreLevels"
              [naifDropdownTrigger]="folded"
            >
              …
            </button>
            <naif-dropdown #folded>
              @for (crumb of slot.fold; track $index) {
                <button
                  naifDropdownItem
                  [disabled]="crumb.link === undefined && crumb.href === undefined"
                  (click)="follow(crumb)"
                >
                  {{ crumb.label }}
                </button>
              }
            </naif-dropdown>
          } @else if (slot.crumb.link !== undefined) {
            <a
              class="naif-breadcrumb__link"
              [routerLink]="routes().get(slot.crumb)!.commands"
              [queryParams]="routes().get(slot.crumb)!.queryParams"
              [fragment]="routes().get(slot.crumb)!.fragment"
              >{{ slot.crumb.label }}</a
            >
          } @else if (slot.crumb.href !== undefined) {
            <a class="naif-breadcrumb__link" [attr.href]="slot.crumb.href">{{
              slot.crumb.label
            }}</a>
          } @else {
            <span class="naif-breadcrumb__text">{{ slot.crumb.label }}</span>
          }
        </li>
      }
      @if (current()) {
        <li class="naif-breadcrumb__item">
          @if (slots().length) {
            <span class="naif-breadcrumb__sep" aria-hidden="true">/</span>
          }
          <span class="naif-breadcrumb__current" aria-current="page">{{ current() }}</span>
        </li>
      }
      <ng-content />
    </ol>
  </nav>`,
  // The name goes to the nav; the element itself carries none (no role).
  host: { class: 'naif-breadcrumb', '[attr.aria-label]': 'null' },
  styles: [
    `
      /* The trail: 12.5 in the tertiary ink, 8 px either side of each slash,
         18 px of room under it. */
      .naif-breadcrumb {
        display: block;
        margin-bottom: 18px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-breadcrumb__list {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .naif-breadcrumb__item,
      .naif-breadcrumb-item {
        display: inline-flex;
        align-items: baseline;
        gap: 8px;
        min-width: 0;
      }
      /* Levels written in place take the same slash, hidden from assistive
         technology by its empty alternative. */
      .naif-breadcrumb__list > * + .naif-breadcrumb-item::before {
        content: '/';
        content: '/' / '';
      }
      .naif-breadcrumb__link,
      .naif-breadcrumb__text,
      .naif-breadcrumb__current {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      /* A link has no underline; the pointer darkens it. Focus is the halo
         round it (K-14), not a line. */
      .naif-breadcrumb__link,
      .naif-breadcrumb-item a {
        color: inherit;
        text-decoration: none;
      }
      /* A level that acts is written like a link, not a plate. */
      button.naif-breadcrumb__link {
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        font: inherit;
        letter-spacing: inherit;
        cursor: pointer;
      }
      .naif-breadcrumb__link:is(:hover, [data-naif-state~='hover']),
      .naif-breadcrumb-item a:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-breadcrumb-item a:is(:focus-visible, [data-naif-state~='focus']),
      .naif-breadcrumb__link:is(:focus-visible, [data-naif-state~='focus']),
      .naif-breadcrumb__fold:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* Here: the page itself, a step darker than the way to it. */
      .naif-breadcrumb__current {
        color: var(--nf-text-secondary);
      }
      /* The fold: a level of the trail that holds the middle ones, written
         like a link, not a plate — it stands in the line of words. */
      .naif-breadcrumb__fold {
        margin: 0;
        padding: 0 2px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        cursor: pointer;
      }
      .naif-breadcrumb__fold:is(:hover, [aria-expanded='true'], [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }

      @media (forced-colors: active) {
        .naif-breadcrumb-item a:is(:hover, [data-naif-state~='hover']),
        .naif-breadcrumb__link:is(:hover, [data-naif-state~='hover']) {
          text-decoration: underline;
        }
      }
    `,
  ],
})
export class NaifBreadcrumb {
  private readonly injector = inject(Injector);
  private readonly doc = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute, { optional: true });

  /** The levels above the page, the top first; or none, with `naif-breadcrumb-item`s written in place. */
  readonly items = input<readonly NaifCrumb[]>([]);
  /** The page itself, last, as words with `aria-current="page"`. Empty: the trail ends at the parent. */
  readonly current = input('');
  /** Past this many levels (current included) the middle folds into "…". 0 never folds. */
  readonly max = input(5);
  /** The navigation's name, `aria-label="…"`. Empty: the words' "Breadcrumb". */
  readonly ariaLabel = input('', { alias: 'aria-label' });
  /** UIStruct's name for {@link ariaLabel}. */
  readonly regionLabel = input('');
  /** The fold's accessible name. Empty: the words' "More levels". */
  readonly foldLabel = input('');
  protected readonly words = inject(NAIF_TEXT);
  protected readonly name = computed(
    () => this.ariaLabel() || this.regionLabel() || this.words.breadcrumb,
  );

  /** Each router link split for `routerLink`, made once per items array. */
  protected readonly routes = computed(() => {
    const out = new Map<NaifCrumb, NaifLinkParts>();
    for (const c of this.items())
      if (c.link !== undefined) out.set(c, naifLinkParts(c.link, c.queryParams, c.fragment));
    return out;
  });

  /** The trail as drawn: the first level, the fold, the last ones. */
  protected readonly slots = computed<Slot[]>(() => {
    const items = this.items();
    const max = this.max();
    const here = this.current() ? 1 : 0;
    const whole = items.map((crumb) => ({ crumb }));
    // A fold needs room for the first level, itself and one more.
    if (max < 3 || items.length + here <= max) return whole;
    const tail = Math.max(0, max - 2 - here);
    const folded = items.slice(1, items.length - tail);
    if (folded.length < 2) return whole;
    return [whole[0], { fold: folded }, ...whole.slice(items.length - tail)];
  });

  /** Go where a folded level goes: through the router for a `link`, else the `href`. */
  protected follow(crumb: NaifCrumb): void {
    if (crumb.link !== undefined) {
      const router = this.injector.get(Router, null);
      if (!router) return;
      // The same place the drawn link goes, query and fragment with it.
      const to = naifLinkParts(crumb.link, crumb.queryParams, crumb.fragment);
      const tree =
        to.commands instanceof UrlTree
          ? to.commands
          : router.createUrlTree(
              typeof to.commands === 'string' ? [to.commands] : [...to.commands],
              {
                relativeTo: this.route ?? undefined,
                queryParams: to.queryParams,
                fragment: to.fragment,
              },
            );
      void router.navigateByUrl(tree);
    } else if (crumb.href !== undefined) {
      this.doc.defaultView?.location.assign(crumb.href);
    }
  }
}
