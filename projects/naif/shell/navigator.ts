import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifTree } from '@akcelik/naif/tree';
import { NaifShell } from './shell';
import { NAIF_SHELL_TEXT } from './text';

/** One arrow key moves the navigator's edge this far (px). */
const STEP = 10;

/**
 * The navigator (spec §18, §14): a sheet beside the rail that holds the
 * current view's tree. A band head — the view's name as a LABEL, then
 * "reveal selected" and "collapse" — a filter field, the tree (projected:
 * the tree itself is Naif's §14 component), and a footer band with the
 * summary:
 *
 *   <nav naif-shell-nav heading="Hosts & clusters"
 *        summary="6 clusters · 46 hosts" total="1,284 VMs">
 *     <naif-tree label="Hosts and clusters" [nodes]="inventory"
 *                [(selectedId)]="selected" (selectionChange)="open($event)" />
 *   </nav>
 *
 * A `naif-tree` inside is worked by the navigator, as the tree panel works
 * its own (review R-32): the field filters it, "reveal selected" opens it to
 * its selected object and gives it the focus, "collapse all" closes it, and
 * in the drawer an object chosen in it closes the drawer. `[(filter)]`,
 * `(reveal)` and `(collapseAll)` remain for a tree of another kind.
 *
 * Its width is the shell's (`navWidth`, `navCollapsed`). The right edge is
 * a handle — `role="separator"`, `aria-valuenow` in px: drag it between 220
 * and 420, or focus it and use ← → (10 px), Home and End (the ends), Enter
 * (collapse); a double click goes back to the default. Collapsed, the
 * navigator is gone (width 0) and the rail's views bring it back.
 *
 * Under 1080 px it is the shell's drawer. A link pressed in it closes the
 * drawer, and so does an object chosen in its `naif-tree`; another kind of
 * tree calls `shell.objectChosen()`. ↓ in the filter goes into the tree;
 * Esc in a filter with words clears it and leaves the drawer open. A `naif-tree` scrolls itself
 * (it draws only the rows in view), so the body gives it its whole place.
 *
 * `data-naif-state="hover|focus"` shows the handle's state without the
 * pointer or the keyboard — for documentation only.
 */
@Component({
  selector: 'nav[naif-shell-nav]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifField, NaifInput, NaifTooltip],
  template: `<div class="naif-shell-nav__band">
      <span class="naif-shell-nav__heading">{{ heading() }}</span>
      <span class="naif-shell-nav__tools" [attr.lang]="text.lang">
        <button
          naif-button
          variant="ghost"
          size="s"
          icon="target"
          iconOnly
          [attr.aria-label]="text.reveal"
          [naifTooltip]="text.reveal"
          (click)="onReveal()"
        ></button>
        <button
          naif-button
          variant="ghost"
          size="s"
          icon="collapse"
          iconOnly
          [attr.aria-label]="text.collapseAll"
          [naifTooltip]="text.collapseAll"
          (click)="onCollapseAll()"
        ></button>
        <button
          naif-button
          variant="ghost"
          size="s"
          icon="panel"
          iconOnly
          [attr.aria-label]="collapseLabel()"
          [naifTooltip]="collapseLabel()"
          (click)="shell?.hideNav()"
        ></button>
      </span>
    </div>
    <naif-field class="naif-shell-nav__filter" [label]="filterLabel() || text.filter" labelHidden>
      <input
        naif-input
        type="search"
        [placeholder]="filterPlaceholder() || text.filterPlaceholder"
        [value]="filter()"
        (input)="onFilter($event)"
        (keydown)="onFilterKey($event)"
      />
    </naif-field>
    <div #body class="naif-shell-nav__body"><ng-content /></div>
    @if (summary() || total()) {
      <div class="naif-shell-nav__foot">
        <span class="naif-shell-nav__summary">{{ summary() }}</span>
        <span class="naif-shell-nav__total">{{ total() }}</span>
      </div>
    }
    @if (shell) {
      <span
        class="naif-shell-nav__handle"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        [attr.aria-label]="text.resize"
        [attr.lang]="text.lang"
        [class.naif-shell-nav__handle--drag]="dragging()"
        [attr.aria-controls]="id()"
        [attr.aria-valuenow]="shell.navShownWidth()"
        [attr.aria-valuemin]="limits().min"
        [attr.aria-valuemax]="limits().max"
        (pointerdown)="startDrag($event)"
        (dblclick)="shell.resizeNav(null)"
        (keydown)="onHandleKey($event)"
      ></span>
    }`,
  host: {
    class: 'naif-shell-nav',
    '[attr.aria-label]': 'label() || text.navigator',
    '[attr.id]': 'id()',
    '(click)': 'onClick($event)',
  },
  styles: [
    `
      .naif-shell-nav {
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        border-inline-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }
      /* The band head: the view's name, the two ghost tools. */
      .naif-shell-nav__band {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-height: 40px;
        padding-block: 0;
        padding-inline: 14px 6px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-shell-nav__heading {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--nf-text-primary);
      }
      .naif-shell-nav__tools {
        display: flex;
        flex: none;
        gap: 2px;
      }
      .naif-shell-nav__filter {
        flex: none;
        margin: 10px 12px;
      }
      /* The tree's place: it scrolls on its own, and keeps the scroll. */
      .naif-shell-nav__body {
        flex: 1;
        min-height: 0;
        padding: 4px 0 8px;
        overflow: auto;
        overscroll-behavior: contain;
        border-top: 1px solid var(--nf-line-row);
      }
      /* The §14 tree has a scroll area of its own, with this padding inside
         it: the body only holds it. */
      .naif-shell-nav__body:has(> naif-tree) {
        display: flex;
        flex-direction: column;
        padding: 0;
        overflow: hidden;
      }
      .naif-shell-nav__foot {
        display: flex;
        flex: none;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 14px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-shell-nav__summary {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-shell-nav__total {
        font-family: var(--nf-font-mono);
      }

      /* The edge you drag: 7 px over the line. The pointer and the drag
         darken the line itself; the keyboard brings the halo. */
      .naif-shell-nav__handle {
        position: absolute;
        z-index: 3;
        top: 0;
        inset-inline-end: -4px;
        bottom: 0;
        width: 7px;
        cursor: col-resize;
        touch-action: none;
        user-select: none;
      }
      .naif-shell-nav__handle::after {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 3px;
        border-inline-start: 1px solid transparent;
      }
      .naif-shell-nav__handle:hover::after,
      .naif-shell-nav__handle--drag::after,
      .naif-shell-nav[data-naif-state~='hover'] > .naif-shell-nav__handle::after {
        border-inline-start-color: var(--nf-line-frame-hover);
      }
      .naif-shell-nav__handle:focus-visible,
      .naif-shell-nav[data-naif-state~='focus'] > .naif-shell-nav__handle {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }

      @media (forced-colors: active) {
        .naif-shell-nav {
          border-inline-end-color: CanvasText;
        }
        .naif-shell-nav__handle:focus-visible,
        .naif-shell-nav[data-naif-state~='focus'] > .naif-shell-nav__handle {
          outline: 1px solid Highlight;
        }
        .naif-shell-nav__handle:hover::after,
        .naif-shell-nav__handle--drag::after,
        .naif-shell-nav[data-naif-state~='hover'] > .naif-shell-nav__handle::after {
          border-inline-start-color: Highlight;
        }
      }
    `,
  ],
})
export class NaifShellNav {
  private static next = 0;
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly shell = inject(NaifShell, { optional: true });
  protected readonly text = inject(NAIF_SHELL_TEXT);
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');

  /** The current view's name, as the band's LABEL: "Hosts & clusters". */
  readonly heading = input('');
  /** The landmark's name. */
  readonly label = input('');
  /** The element's id. */
  readonly id = input(`naif-shell-nav-${NaifShellNav.next++}`);
  /** What is typed in the filter; give it to the tree. */
  readonly filter = model('');
  /** The filter's accessible name. */
  readonly filterLabel = input('');
  readonly filterPlaceholder = input('');
  /** The footer's words on the left: "6 clusters · 46 hosts". */
  readonly summary = input('');
  /** The footer's count on the right, in mono: "1,284 VMs". */
  readonly total = input('');
  /** "Reveal selected" was pressed; a `naif-tree` inside is revealed by the navigator itself. */
  readonly reveal = output<void>();
  /**
   * "Collapse all" was pressed (spec §14's band). A `naif-tree` inside the
   * navigator is closed by the navigator itself; any other tree listens here.
   */
  readonly collapseAll = output<void>();
  private readonly tree = contentChild(NaifTree, { descendants: true });

  protected readonly dragging = signal(false);
  protected readonly limits = signal({ min: 220, max: 420 });
  protected readonly collapseLabel = computed(() =>
    this.shell?.drawerTier() ? this.text.close : this.text.collapse,
  );

  constructor() {
    this.shell?.attachRegion('nav', this.host);
    inject(DestroyRef).onDestroy(() => this.shell?.detachRegion('nav', this.host));

    // The tree's own filter changed ("Clear filter" in it): the field says so.
    effect(() => {
      const tree = this.tree();
      if (!tree) return;
      const words = tree.filter();
      untracked(() => {
        if (this.filter() !== words) this.filter.set(words);
      });
    });

    // An object chosen in the drawer's tree: the drawer gives way to it.
    effect((onCleanup) => {
      const tree = this.tree();
      if (!tree) return;
      const sub = tree.selectionChange.subscribe(() => this.shell?.objectChosen());
      onCleanup(() => sub.unsubscribe());
    });
    afterNextRender(() => {
      if (!this.shell) return;
      const { min, max } = this.shell.limits();
      this.limits.set({ min, max });
    });
  }

  protected onFilter(event: Event): void {
    const words = (event.target as HTMLInputElement).value;
    this.filter.set(words);
    this.tree()?.filter.set(words);
  }

  /** "Reveal selected": the tree inside opens to its object and takes the focus. */
  protected onReveal(): void {
    const tree = this.tree();
    const id = tree?.selectedId();
    if (tree && id !== null && id !== undefined) tree.reveal(id, { focus: true });
    this.reveal.emit();
  }

  /** ↓ goes from the filter into the tree. */
  protected onCollapseAll(): void {
    this.tree()?.collapseAll();
    this.collapseAll.emit();
  }

  protected onFilterKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = this.body().nativeElement.querySelector<HTMLElement>(
      '[tabindex="0"], a[href], button:not([disabled]), input:not([disabled])',
    );
    if (!target) return;
    event.preventDefault();
    target.focus();
  }

  /** A link pressed in the drawer: an object was chosen. */
  protected onClick(event: MouseEvent): void {
    const shell = this.shell;
    if (!shell?.drawerTier() || !shell.drawerOpen()) return;
    const target = event.target;
    if (!(target instanceof Element) || !this.body().nativeElement.contains(target)) return;
    if (target.closest('a[href]')) shell.objectChosen();
  }

  private rtl(): boolean {
    return this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
  }

  /** Drag the edge: the width follows the pointer, held between the measures. */
  protected startDrag(event: PointerEvent): void {
    const shell = this.shell;
    if (!shell || event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // No capture (an old browser, a synthetic event): the moves still come to the handle.
    }
    const from = event.clientX;
    const width = shell.navShownWidth();
    const sign = this.rtl() ? -1 : 1;
    this.dragging.set(true);
    const move = (e: PointerEvent) => shell.resizeNav(width + (e.clientX - from) * sign);
    const end = () => {
      this.dragging.set(false);
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /** The window-splitter keys: ← → a step, Home End the ends, Enter collapses. */
  protected onHandleKey(event: KeyboardEvent): void {
    const shell = this.shell;
    if (!shell || event.altKey || event.ctrlKey || event.metaKey) return;
    const width = shell.navShownWidth();
    const wider = this.rtl() ? 'ArrowLeft' : 'ArrowRight';
    const narrower = this.rtl() ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case wider:
        shell.resizeNav(width + STEP);
        break;
      case narrower:
        shell.resizeNav(width - STEP);
        break;
      case 'Home':
        shell.resizeNav(this.limits().min);
        break;
      case 'End':
        shell.resizeNav(this.limits().max);
        break;
      case 'Enter':
        shell.hideNav();
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
