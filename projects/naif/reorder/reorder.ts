import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  Injector,
  LOCALE_ID,
  PLATFORM_ID,
  Renderer2,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  createComponent,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A finished move in one list: move the item at `from` to `to` in your array. */
export interface NaifReorderEvent {
  from: number;
  to: number;
}

/** A finished move between two lists of a group. */
export interface NaifReorderMoveEvent {
  /** The moved element, for the consumer to find its own item by. */
  item: HTMLElement;
  fromList: string;
  toList: string;
  fromIndex: number;
  toIndex: number;
}

/**
 * The marks of a move. A directive carries no styles, so they come with a
 * component made once and never shown.
 */
@Component({
  selector: 'naif-reorder-styles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  styles: [
    `
      /* Taken by the handle, or by the whole item when it has none. */
      [naifReorderItem][draggable='true'] .naif-reorder__handle,
      [naifReorderItem][draggable='true']:not(:has(.naif-reorder__handle)) {
        cursor: grab;
      }
      .naif-reorder__handle {
        user-select: none;
        touch-action: none;
      }
      /* The item in the hand: the selection's tone, where it was. */
      [naifReorderItem][draggable='true'].naif-reorder--dragging {
        background: var(--nf-surface-selected);
        cursor: grabbing;
      }
      /* Where it will land: a 2 px accent mark on the edge it goes in at. */
      [naifReorderItem][draggable='true'].naif-reorder--over {
        box-shadow: inset 0 2px 0 var(--nf-accent);
      }
      [naifReorderItem][draggable='true'].naif-reorder--over.naif-reorder--after {
        box-shadow: inset 0 -2px 0 var(--nf-accent);
      }
      @media (forced-colors: active) {
        [naifReorderItem][draggable='true'].naif-reorder--dragging {
          outline: 1px dashed Highlight;
          outline-offset: -1px;
        }
        [naifReorderItem][draggable='true'].naif-reorder--over {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
class NaifReorderStyles {}

/** The styles, made once, and the one polite voice the lists speak with. */
@Injectable({ providedIn: 'root' })
class NaifReorderSupport {
  private readonly injector = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  private readonly platform = inject(PLATFORM_ID);
  private styles: ComponentRef<NaifReorderStyles> | null = null;
  private region: HTMLElement | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.styles?.destroy();
      this.region?.remove();
    });
  }

  /**
   * The styles, and in the browser the live region — there before anything
   * is said, as a screen reader only hears a region it already knows.
   */
  prepare(): void {
    this.styles ??= createComponent(NaifReorderStyles, { environmentInjector: this.injector });
    if (this.region || !isPlatformBrowser(this.platform)) return;
    this.region = this.doc.createElement('div');
    this.region.setAttribute('aria-live', 'polite');
    this.region.className = 'naif-reorder__said';
    this.region.style.cssText =
      'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;';
    this.doc.body.appendChild(this.region);
  }

  /** Said once, politely; cleared first so the same words are said again. */
  announce(text: string): void {
    const region = this.region;
    if (!region) return;
    region.textContent = '';
    setTimeout(() => (region.textContent = text), 50);
  }
}

/**
 * Lists that pass items between them — the columns of a board: by the
 * handle, or with Alt+ArrowLeft / Alt+ArrowRight (the arrows follow the
 * reading direction). A move in one list stays its `reordered`; a move
 * across lists comes out here.
 */
@Directive({ selector: '[naifReorderGroup]' })
export class NaifReorderGroup {
  /** An item moved from one list to another. */
  readonly moved = output<NaifReorderMoveEvent>();
  /** @internal Every list in the group. */
  readonly lists = signal<NaifReorder[]>([]);
  /** @internal Where the drag in progress started. */
  readonly source = signal<{ list: NaifReorder; index: number } | null>(null);

  /** @internal */
  register(list: NaifReorder): void {
    this.lists.update((ls) => [...ls, list]);
  }
  /** @internal */
  unregister(list: NaifReorder): void {
    this.lists.update((ls) => ls.filter((l) => l !== list));
  }
  /** @internal The list beside `list` in document order, or null at the ends. */
  neighbour(list: NaifReorder, dir: -1 | 1): NaifReorder | null {
    const ordered = this.ordered();
    return ordered[ordered.indexOf(list) + dir] ?? null;
  }
  /** @internal Document order, not the order they came in. */
  ordered(): NaifReorder[] {
    return [...this.lists()].sort((a, b) =>
      a.element().compareDocumentPosition(b.element()) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
  }
}

let reorderCounter = 0;

/**
 * A list whose items the hand or the keys can move (UIStruct
 * `strctReorder`, decision K-53). The consumer owns the array:
 *
 *   <ul naifReorder (reordered)="move($event)">
 *     @for (s of steps(); track s.id) {
 *       <li naifReorderItem><naif-icon name="drag-handle" naifReorderHandle /> {{ s.label }}</li>
 *     }
 *   </ul>
 *
 *   move({ from, to }: NaifReorderEvent) {
 *     this.steps.update((s) => { const c = [...s]; c.splice(to, 0, ...c.splice(from, 1)); return c; });
 *   }
 *
 * Items drag natively; on the keyboard Alt+ArrowUp / Alt+ArrowDown move the
 * focused one (an item takes `tabindex="0"` unless it has its own). The item
 * in the hand takes the selection's tone; where it will land, a 2 px accent
 * mark on the edge it goes in at. A finished move is said politely ("Moved
 * Drain to position 2 of 4"); each item points at the keys' instructions.
 */
@Directive({
  selector: '[naifReorder]',
  host: {
    '(dragover)': 'onContainerDragOver($event)',
    '(drop)': 'onContainerDrop($event)',
    '(dragleave)': 'onDragLeave($event)',
  },
})
export class NaifReorder {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly doc = inject(DOCUMENT);
  private readonly support = inject(NaifReorderSupport);
  private readonly words = inject(NAIF_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  /** @internal The group this list is one of. */
  readonly group = inject(NaifReorderGroup, { optional: true });
  /** @internal Outlives the items it moves: the focus is put back through it. */
  readonly injector = inject(Injector);

  /** A drag or a key finished a move. */
  readonly reordered = output<NaifReorderEvent>();
  /** Nothing moves: a list to read. */
  readonly reorderDisabled = input(false, { transform: booleanAttribute });
  /** The keys' instructions every item points at. Unset: the words' own; '' says none. */
  readonly instructions = input<string | null>(null);
  /** What a move says: (the item's text, its new place from 1, the count). Unset: the words'. */
  readonly announcement = input<
    ((label: string, position: number, total: number) => string) | null
  >(null);
  /** This list's name in a group. */
  readonly listId = input('');
  /** What a move between lists says. Unset: the words'. */
  readonly moveAnnouncement = input<
    ((label: string, list: string, position: number, total: number) => string) | null
  >(null);

  /** @internal */
  readonly dragIndex = signal<number | null>(null);
  /** @internal */
  readonly overIndex = signal<number | null>(null);
  /** @internal The id of the instructions the items point at. */
  readonly instructionsId = `naif-reorder-hint-${++reorderCounter}`;
  private hint: HTMLElement | null = null;

  constructor() {
    this.support.prepare();
    this.group?.register(this);
    effect(() => {
      const text = this.hintText();
      if (text && !this.hint) {
        // Read only through the items' aria-describedby, which reaches a
        // hidden element; hidden, it is no stray text outside the landmarks.
        this.hint = this.renderer.createElement('span') as HTMLElement;
        this.renderer.setAttribute(this.hint, 'id', this.instructionsId);
        this.renderer.setAttribute(this.hint, 'hidden', '');
        this.renderer.appendChild(this.doc.body, this.hint);
      }
      if (this.hint) this.hint.textContent = text;
    });
    inject(DestroyRef).onDestroy(() => {
      this.group?.unregister(this);
      this.hint?.remove();
      this.hint = null;
    });
  }

  /** @internal The instructions in force, '' for none. */
  hintText(): string {
    return this.instructions() ?? this.words.reorderHint;
  }

  /** @internal The container: a group orders its lists by it. */
  element(): HTMLElement {
    return this.host.nativeElement;
  }

  /** @internal */
  items(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>('[naifReorderItem]')];
  }

  /** @internal */
  indexOf(el: HTMLElement): number {
    return this.items().indexOf(el);
  }

  /** @internal The reading direction is right to left. */
  rtl(): boolean {
    return getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  /** @internal Take an item from another list at `index`, and say so. */
  acceptFrom(from: NaifReorder, fromIndex: number, index: number): void {
    const item = from.items()[fromIndex];
    if (!item) return;
    const label = item.textContent?.trim() ?? '';
    const toIndex = Math.max(0, Math.min(index, this.items().length));
    from.dragIndex.set(null);
    from.overIndex.set(null);
    this.overIndex.set(null);
    this.group?.source.set(null);
    this.group?.moved.emit({
      item,
      fromList: from.listId(),
      toList: this.listId(),
      fromIndex,
      toIndex,
    });
    const position = toIndex + 1;
    const total = this.items().length + 1;
    const custom = this.moveAnnouncement();
    this.support.announce(
      custom
        ? custom(label, this.listId(), position, total)
        : this.words.movedTo(
            label,
            this.listId(),
            this.numbers.format(position),
            this.numbers.format(total),
          ),
    );
  }

  /** @internal Move within this list, and say so. */
  commit(from: number, to: number): void {
    this.dragIndex.set(null);
    this.overIndex.set(null);
    if (from < 0 || to < 0 || from === to) return;
    const label = this.items()[from]?.textContent?.trim() ?? '';
    this.reordered.emit({ from, to });
    const total = this.items().length;
    const custom = this.announcement();
    this.support.announce(
      custom
        ? custom(label, to + 1, total)
        : this.words.moved(label, this.numbers.format(to + 1), this.numbers.format(total)),
    );
  }

  protected onContainerDragOver(event: DragEvent): void {
    // Only the list's own empty space; the items take drags over them.
    if (this.dragIndex() == null && !this.group?.source()) return;
    if ((event.target as HTMLElement).closest('[naifReorderItem]')) return;
    event.preventDefault();
  }

  protected onContainerDrop(event: DragEvent): void {
    if ((event.target as HTMLElement).closest('[naifReorderItem]')) return;
    const source = this.group?.source();
    if (source && source.list !== this) {
      event.preventDefault();
      this.acceptFrom(source.list, source.index, this.items().length);
      return;
    }
    const from = this.dragIndex();
    if (from == null) return;
    event.preventDefault();
    // Dropped in the empty space: to the end.
    this.commit(from, this.items().length - 1);
  }

  protected onDragLeave(event: DragEvent): void {
    // Moving between the children leaves too; only leaving the list clears.
    const next = event.relatedTarget as Node | null;
    if (next && this.host.nativeElement.contains(next)) return;
    this.overIndex.set(null);
  }
}

/**
 * Where a drag may start, when an item has one: content that drags on its
 * own — a selection of text — does not start a move. It takes no text
 * selection (the one place that may not).
 */
@Directive({ selector: '[naifReorderHandle]', host: { class: 'naif-reorder__handle' } })
export class NaifReorderHandle {}

/** Roles that take `aria-posinset` / `aria-setsize`, and the elements that have one of them. */
const SET_MEMBER_ROLES = new Set([
  'listitem',
  'option',
  'row',
  'treeitem',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'radio',
  'tab',
  'article',
  'comment',
]);
const SET_MEMBER_TAGS = new Set(['LI', 'TR', 'OPTION', 'ARTICLE']);

function takesSetPosition(el: HTMLElement): boolean {
  const role = el.getAttribute('role')?.trim().split(/\s+/)[0];
  return role ? SET_MEMBER_ROLES.has(role) : SET_MEMBER_TAGS.has(el.tagName);
}

/** One item of a `[naifReorder]` list. */
@Directive({
  selector: '[naifReorderItem]',
  host: {
    '[attr.draggable]': '!list.reorderDisabled()',
    '[attr.tabindex]': 'hostTabindex()',
    '[class.naif-reorder--dragging]': 'isDragging()',
    '[class.naif-reorder--over]': 'isOver()',
    '[class.naif-reorder--after]': 'isAfter()',
    // A list to read says nothing of sorting: no role description, no
    // keys, no tab stop, no instructions that do not apply.
    '[attr.aria-roledescription]': "list.reorderDisabled() ? null : 'sortable'",
    '[attr.aria-keyshortcuts]': 'list.reorderDisabled() ? null : shortcuts()',
    // A place in a set only where the role is a set's member (axe aria-allowed-attr).
    '[attr.aria-posinset]': 'list.reorderDisabled() || !inSet ? null : index() + 1',
    '[attr.aria-setsize]': 'list.reorderDisabled() || !inSet ? null : list.items().length',
    '[attr.aria-describedby]':
      'list.reorderDisabled() || !list.hintText() ? null : list.instructionsId',
    '(pointerdown)': 'onPointerDown($event)',
    '(dragstart)': 'onDragStart($event)',
    '(dragover)': 'onDragOver($event)',
    '(drop)': 'onDrop($event)',
    '(dragend)': 'onDragEnd()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifReorderItem {
  protected readonly list = inject(NaifReorder);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  // Read before the binding writes one, so it never flips.
  private readonly hadOwnTabindex = this.el.nativeElement.hasAttribute('tabindex');
  /** Whether the element's role takes a place in a set. */
  protected readonly inSet = takesSetPosition(this.el.nativeElement);
  /** Where the last press landed: with a handle, only it starts a drag. */
  private fromHandle = false;

  protected hostTabindex(): number | null {
    if (this.hadOwnTabindex) return null;
    return this.list.reorderDisabled() ? null : 0;
  }

  /** The keys that apply: sideways only where there is somewhere to go. */
  protected shortcuts(): string {
    return this.list.group
      ? 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight'
      : 'Alt+ArrowUp Alt+ArrowDown';
  }

  protected index(): number {
    return this.list.indexOf(this.el.nativeElement);
  }

  protected isDragging(): boolean {
    return this.list.dragIndex() === this.index();
  }

  protected isOver(): boolean {
    return this.list.overIndex() === this.index() && this.list.dragIndex() !== this.index();
  }

  /** Coming from above in the same list, the item lands after this one. */
  protected isAfter(): boolean {
    const from = this.list.dragIndex();
    return this.isOver() && from !== null && from < this.index();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.fromHandle = !!(event.target as HTMLElement).closest('[naifReorderHandle]');
  }

  protected onDragStart(event: DragEvent): void {
    if (this.list.reorderDisabled()) return;
    if (this.el.nativeElement.querySelector('[naifReorderHandle]') && !this.fromHandle) {
      event.preventDefault();
      return;
    }
    this.list.dragIndex.set(this.index());
    this.list.group?.source.set({ list: this.list, index: this.index() });
    event.dataTransfer?.setData('text/plain', String(this.index()));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected onDragOver(event: DragEvent): void {
    if (this.list.dragIndex() == null && !this.list.group?.source()) return;
    event.preventDefault();
    this.list.overIndex.set(this.index());
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    const source = this.list.group?.source();
    if (source && source.list !== this.list) {
      this.list.acceptFrom(source.list, source.index, this.index());
      return;
    }
    const from = this.list.dragIndex();
    if (from == null) return;
    this.list.commit(from, this.index());
  }

  protected onDragEnd(): void {
    this.list.dragIndex.set(null);
    this.list.overIndex.set(null);
    this.list.group?.source.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.list.reorderDisabled() || !event.altKey) return;
    const group = this.list.group;
    // Alt+← / Alt+→: to the list beside, at the same place; the arrows
    // follow the reading, so right to left → is the previous list.
    if (group && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const back = this.list.rtl() ? 'ArrowRight' : 'ArrowLeft';
      const target = group.neighbour(this.list, event.key === back ? -1 : 1);
      if (!target) return;
      event.preventDefault();
      const index = this.index();
      target.acceptFrom(this.list, index, index);
      afterNextRender(() => target.items()[Math.min(index, target.items().length - 1)]?.focus(), {
        injector: target.injector,
      });
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const from = this.index();
    const to = event.key === 'ArrowUp' ? from - 1 : from + 1;
    if (to < 0 || to >= this.list.items().length) return;
    const list = this.list;
    list.commit(from, to);
    // The focus stays with the moved item once the consumer has drawn it.
    afterNextRender(() => list.items()[to]?.focus(), { injector: list.injector });
  }
}
