import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  type InputSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** What `outsidePointer` carries: where the pointer landed, and a veto (UIStruct `StrctWindowOutsidePointer`). */
export interface NaifWindowOutsidePointer {
  target: Node;
  /** Keep the window as it is; nothing more is done with this press. */
  cancel: () => void;
}

/** Where a window stands and how big it is, in viewport px (UIStruct `StrctWindowBounds`). */
export interface NaifWindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The words of a window's own controls (UIStruct `StrctWindowLabels`). */
export interface NaifWindowLabels {
  minimize: string;
  maximize: string;
  restore: string;
  close: string;
  /** The dock's name. */
  dock: string;
  /**
   * What each control's tooltip says when it says more than its name — a
   * console's minimize "stays connected". Empty: the tooltip is the name.
   */
  minimizeHint: string;
  maximizeHint: string;
  restoreHint: string;
  closeHint: string;
}

/** A window's corner, by the compass: the grip that resizes it. */
export type NaifWindowCorner = 'nw' | 'ne' | 'sw' | 'se';

/** The title bar's height: what must stay on screen to drag a window back. */
const TITLE_H = 40;
/** As much of the title bar as a pointer needs, at either side. */
const KEEP = 48;

let windowCounter = 0;

/**
 * Which windows exist, which is on top and which are minimized — so the dock
 * can list them and a press can raise one (UIStruct `StrctWindowService`).
 */
@Injectable({ providedIn: 'root' })
export class NaifWindowService {
  private topZ = 0;
  /** Every window, in the order they were made. */
  readonly windows = signal<NaifWindow[]>([]);
  /** The minimized ones, in the order they were opened. */
  readonly minimized = computed(() => this.windows().filter((w) => w.open() && w.minimized()));

  /** A window came: each `naif-window` registers itself. */
  register(w: NaifWindow): void {
    this.windows.update((ws) => [...ws, w]);
  }
  /** A window went. */
  unregister(w: NaifWindow): void {
    this.windows.update((ws) => ws.filter((x) => x !== w));
  }
  /**
   * The next stacking offset: a window raised takes it and stands over
   * every window with a lower one (`NaifWindow.raise()` does this).
   */
  raise(): number {
    return ++this.topZ;
  }
}

/**
 * Work that lives in a window beside the page: a VM's console stays open
 * while the operator browses (UIStruct `strct-window`, decision K-55). It
 * moves, resizes and minimizes, and comes back from the dock. A dialog
 * blocks the page and a drawer is pinned to an edge; neither is a window.
 *
 *   <naif-window [(open)]="open" [(minimized)]="min" title="APP01" palette="dark">
 *     <naif-badge naifWindowTitleMeta status="success">Running</naif-badge>
 *     <button naifWindowActions naif-button variant="flat" size="sm">Send Ctrl+Alt+Del</button>
 *     …the console…
 *     <span naifWindowStatus>Connected · 1280 × 800</span>
 *   </naif-window>
 *   <naif-window-dock />
 *
 * - A non-modal dialog (`role="dialog"`, `aria-modal="false"`): the page
 *   stays live, nothing is trapped. Opened or restored, the focus goes to
 *   its title bar; minimized or closed, back to where it was.
 * - It is a layer: the sheet and its shadow, the title bar a band. It stands
 *   under menus and tooltips (`--nf-z-popover`), the one pressed last over
 *   the others. Write it at the app's root, outside any scrolling column.
 * - The title bar moves it, by the pointer or Alt+arrows (Shift: 64 px); a
 *   double click maximizes it (`titleDblclick`). Esc minimizes: a window is
 *   not dismissed. It never goes so far off screen that its title bar
 *   cannot be taken.
 * - Four corner grips resize it down to `minWidth` × `minHeight`: by the
 *   pointer, or focused, by the arrows. They show only under the focus.
 * - `palette` holds a colour scheme inside it (a console is dark).
 * - The controls are flat icon buttons with their names in Naif tooltips;
 *   `labels` and their hints replace the words.
 */
@Component({
  selector: 'naif-window',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifTooltip],
  template: `@if (open() && !minimized()) {
    <div
      #frame
      class="naif-layer naif-window__frame"
      role="dialog"
      aria-modal="false"
      [class.naif-layer--inline]="inline()"
      [class.naif-window__frame--max]="maximized()"
      [attr.aria-labelledby]="titleId"
      [style.z-index]="inline() ? null : zIndex()"
      [style.left.px]="inline() || maximized() ? null : rect().x"
      [style.top.px]="inline() || maximized() ? null : rect().y"
      [style.width.px]="maximized() ? null : rect().width"
      [style.height.px]="maximized() ? null : rect().height"
      (pointerdown)="raise()"
      (keydown)="onFrameKey($event)"
    >
      <!-- What the window holds, in its own scheme: the frame and its shadow
           keep the page's. -->
      <div
        class="naif-window__scheme"
        [style.color-scheme]="palette() === 'inherit' ? null : palette()"
      >
        <!-- The title bar moves the window: by the pointer, or Alt+arrows. -->
        <div
          class="naif-window__title"
          tabindex="0"
          [attr.aria-label]="shownTitle()"
          (pointerdown)="onDragStart($event)"
          (keydown)="onTitleKey($event)"
          (dblclick)="onTitleDblclick()"
        >
          @if (icon()) {
            <naif-icon class="naif-window__icon" [name]="icon()!" [size]="14" />
          }
          <span class="naif-window__heading" [id]="titleId">{{ shownTitle() }}</span>
          <span class="naif-window__meta"><ng-content select="[naifWindowTitleMeta]" /></span>
          <span class="naif-window__actions"><ng-content select="[naifWindowActions]" /></span>
          <span class="naif-window__controls">
            <button
              naif-button
              variant="flat"
              size="sm"
              iconOnly
              icon="minus"
              [attr.aria-label]="words().minimize"
              [naifTooltip]="words().minimizeHint || words().minimize"
              [attr.aria-description]="words().minimizeHint || null"
              (click)="minimize()"
            ></button>
            <button
              naif-button
              variant="flat"
              size="sm"
              iconOnly
              [icon]="maximized() ? 'exit-fullscreen' : 'fullscreen'"
              [attr.aria-label]="maximized() ? words().restore : words().maximize"
              [naifTooltip]="
                maximized()
                  ? words().restoreHint || words().restore
                  : words().maximizeHint || words().maximize
              "
              [attr.aria-description]="
                (maximized() ? words().restoreHint : words().maximizeHint) || null
              "
              (click)="toggleMaximized()"
            ></button>
            <button
              naif-button
              variant="flat"
              size="sm"
              iconOnly
              icon="close"
              [attr.aria-label]="words().close"
              [naifTooltip]="words().closeHint || words().close"
              [attr.aria-description]="words().closeHint || null"
              (click)="close()"
            ></button>
          </span>
        </div>
        <div class="naif-window__body"><ng-content /></div>
        <div class="naif-window__status"><ng-content select="[naifWindowStatus]" /></div>
      </div>
      @if (resizable() && !maximized()) {
        <!-- Buttons, so a window resizes without a pointer too. -->
        @for (corner of corners; track corner) {
          <button
            type="button"
            class="naif-window__grip naif-window__grip--{{ corner }}"
            [attr.aria-label]="resizeText(corner)"
            (pointerdown)="onResizeStart($event, corner)"
            (keydown)="onResizeKey($event, corner)"
          ></button>
        }
      }
    </div>
  }`,
  // `title` is the title bar's words, not the browser's tooltip (K-13).
  host: { class: 'naif-window', '[attr.title]': 'null' },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-window {
        display: contents;
      }
      /* The frame: the layer's sheet and shadow, a column of title, body and
         status. Fixed in the viewport where it was put. */
      .naif-layer.naif-window__frame {
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow: hidden;
      }
      .naif-layer.naif-window__frame--max {
        inset: var(--nf-overlay-mat);
        width: auto;
        height: auto;
      }
      .naif-layer.naif-layer--inline.naif-window__frame {
        max-width: 100%;
      }

      /* The title bar: the band, its line under it; taken to move the
         window. */
      .naif-window__title {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        min-height: 40px;
        padding-block: 0;
        /* The controls stand clear of the corner grip: 24 px round its
           centre touch nothing else (WCAG 2.5.8). */
        padding-inline: 16px 20px;
        border-bottom: 1px solid var(--nf-line-row);
        background: var(--nf-surface-band);
        cursor: move;
        touch-action: none;
      }
      .naif-window__frame--max .naif-window__title,
      .naif-layer--inline .naif-window__title {
        cursor: default;
      }
      .naif-window__title:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-window__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-window__heading {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-body);
        font-weight: 600;
        letter-spacing: var(--nf-type-body-tracking);
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .naif-window__meta,
      .naif-window__actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .naif-window__actions {
        margin-inline-start: auto;
      }
      .naif-window__controls {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 2px;
      }
      .naif-window__scheme {
        display: contents;
        color: var(--nf-text-primary);
      }
      .naif-window__body {
        flex: 1 1 auto;
        background: var(--nf-surface-sheet);
        min-height: 0;
        overflow: auto;
      }
      .naif-window__status:empty {
        display: none;
      }
      .naif-window__status {
        flex: none;
        padding-block: 4px;
        padding-inline: 16px;
        border-top: 1px solid var(--nf-line-row);
        background: var(--nf-surface-band);
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }

      /* The corner grips: nothing to see until the keyboard is on one.
         They are the compass's corners, so right to left they stay put. */
      .naif-window__grip {
        position: absolute;
        z-index: 1;
        width: 14px;
        height: 14px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
      }
      .naif-window__grip:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-window__grip--nw,
      .naif-window__grip--ne {
        inset-block-start: 0;
      }
      .naif-window__grip--sw,
      .naif-window__grip--se {
        inset-block-end: 0;
      }
      .naif-window__grip--nw,
      .naif-window__grip--sw {
        inset-inline-start: 0;
      }
      .naif-window__grip--ne,
      .naif-window__grip--se {
        inset-inline-end: 0;
      }
      .naif-window__frame:dir(rtl) > :is(.naif-window__grip--nw, .naif-window__grip--sw) {
        inset-inline-start: auto;
        inset-inline-end: 0;
      }
      .naif-window__frame:dir(rtl) > :is(.naif-window__grip--ne, .naif-window__grip--se) {
        inset-inline-end: auto;
        inset-inline-start: 0;
      }
      .naif-window__grip--nw,
      .naif-window__grip--se {
        cursor: nwse-resize;
      }
      .naif-window__grip--ne,
      .naif-window__grip--sw {
        cursor: nesw-resize;
      }

      @media (forced-colors: active) {
        .naif-window__title:is(:focus-visible, [data-naif-state~='focus']),
        .naif-window__grip:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
          box-shadow: none;
        }
      }
    `,
  ],
})
export class NaifWindow {
  private readonly service = inject(NaifWindowService);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly text = inject(NAIF_TEXT);

  /** The window is on screen (two-way). */
  readonly open = model(false);
  /** Minimized to the dock (two-way). */
  readonly minimized = model(false);
  /** Filling the viewport, less the mat — not the browser's full screen (two-way). */
  readonly maximized = model(false);
  /** Where it stands and its size, in px (two-way); null: it places itself. */
  readonly bounds = model<NaifWindowBounds | null>(null);
  /** The title bar's words, and the window's name. */
  readonly title = input('');
  /** UIStruct's name for {@link title}. */
  readonly heading = input('');
  /** Corner grips to resize it. */
  readonly resizable = input(true, { transform: booleanAttribute });
  readonly minWidth = input(480);
  readonly minHeight = input(320);
  /** `dark` or `light` holds that scheme inside the window (a console is dark). */
  readonly palette = input<'inherit' | 'dark' | 'light'>('inherit');
  /** What a press outside does. A window is not dismissed as a dialog is. */
  readonly closeOnOutside = input<'none' | 'minimize'>('none');
  /** Its controls' words, over the defaults. */
  readonly labels = input<Partial<NaifWindowLabels>>({});
  /** Each corner grip's name. Unset: "Resize (north-west)". */
  readonly resizeLabel = input<((corner: NaifWindowCorner) => string) | null>(null);
  /** An icon before the title. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** Whatever the app knows the window by — a session id, the object it shows. The dock's chip template gets it. */
  readonly data = input<unknown>(null);
  /** What a double click on the title bar does; `none` leaves it to `titleDblclicked`. */
  readonly titleDblclick = input<'maximize' | 'none'>('maximize');
  /** Drawn in the flow of the page, not over it — for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The window was closed. */
  readonly closed = output<void>();
  /** The title bar was double-clicked, whatever then happened. */
  readonly titleDblclicked = output<void>();
  /**
   * A press outside the window, with `closeOnOutside="minimize"`, before it
   * is acted on; `cancel()` keeps the window as it is.
   */
  readonly outsidePointer = output<NaifWindowOutsidePointer>();

  protected readonly corners: readonly NaifWindowCorner[] = ['nw', 'ne', 'sw', 'se'];
  protected readonly titleId = `naif-window-${++windowCounter}`;
  protected readonly words = computed<NaifWindowLabels>(() => ({
    minimize: this.text.windowMinimize,
    maximize: this.text.windowMaximize,
    restore: this.text.windowRestore,
    close: this.text.close,
    dock: this.text.windowDock,
    minimizeHint: '',
    maximizeHint: '',
    restoreHint: '',
    closeHint: '',
    ...this.labels(),
  }));
  /**
   * The title as shown: `title`, else UIStruct's `heading`. The dock names
   * its chip with it.
   * @internal
   */
  readonly shownTitle = computed(() => this.title() || this.heading());
  private readonly zOffset = signal(0);
  /**
   * The stacking offset it was last raised to (`NaifWindowService.raise()`):
   * the shown window with the highest stands on top.
   * @internal
   */
  readonly stackOffset = this.zOffset.asReadonly();
  /** Under menus and tooltips, one step lower for each shown window over it. */
  protected readonly zIndex = computed(() => {
    const mine = this.zOffset();
    const over = this.service
      .windows()
      .filter((w) => w !== this && w.open() && !w.minimized() && w.stackOffset() > mine).length;
    return `calc(var(--nf-z-popover) - ${1 + over})`;
  });
  /** Where it stands until told: a little in from the corner, a comfortable size. */
  private readonly fallback = signal<NaifWindowBounds>({ x: 80, y: 80, width: 720, height: 460 });
  /** Where it stands. */
  readonly rect = computed(() => this.bounds() ?? this.fallback());
  private restoreTo: HTMLElement | null = null;

  constructor() {
    this.service.register(this);
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      this.service.unregister(this);
      this.dragEnd();
      this.resizeEnd();
    });

    // Opened or restored: over the others, the focus on its title bar.
    effect(() => {
      if (!this.open() || this.minimized()) return;
      untracked(() => {
        const active = this.doc.activeElement;
        if (!this.restoreTo && active instanceof HTMLElement && !this.host.contains(active))
          this.restoreTo = active;
        this.raise();
        // Drawn in the page (documentation), it leaves the focus where it is.
        if (!this.inline())
          afterNextRender(() => this.titleBar()?.focus(), { injector: this.injector });
      });
    });

    // A press outside, when asked: added only while it is wanted, and a
    // turn later, so the press that opened the window does not minimize it.
    effect((onCleanup) => {
      if (this.closeOnOutside() !== 'minimize' || !this.open() || this.minimized()) return;
      const view = this.doc.defaultView;
      if (!view) return;
      const timer = view.setTimeout(() =>
        this.doc.addEventListener('pointerdown', this.onOutside, true),
      );
      onCleanup(() => {
        view.clearTimeout(timer);
        this.doc.removeEventListener('pointerdown', this.onOutside, true);
      });
    });
  }

  private frame(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(':scope > .naif-window__frame');
  }
  private titleBar(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('.naif-window__title');
  }
  protected resizeText(corner: NaifWindowCorner): string {
    return (this.resizeLabel() ?? this.text.windowResize)(corner);
  }

  /** Put the window over the others. */
  raise(): void {
    this.zOffset.set(this.service.raise());
  }

  /** To the dock; the focus goes back to where it was. */
  minimize(): void {
    if (!this.open()) return;
    this.minimized.set(true);
    this.giveFocusBack();
  }

  /** Back from the dock, over the others. */
  restore(): void {
    this.minimized.set(false);
    this.open.set(true);
  }

  /** Closed; the focus goes back to where it was. */
  close(): void {
    this.open.set(false);
    this.minimized.set(false);
    this.closed.emit();
    this.giveFocusBack();
    this.restoreTo = null;
  }

  private giveFocusBack(): void {
    const back = this.restoreTo;
    if (back?.isConnected) back.focus();
  }

  protected toggleMaximized(): void {
    this.maximized.set(!this.maximized());
  }

  protected onTitleDblclick(): void {
    this.titleDblclicked.emit();
    if (this.titleDblclick() === 'maximize') this.toggleMaximized();
  }

  protected onFrameKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    this.minimize();
  }

  /** A press outside: inside a layer the window opened (a menu, a dialog), it is not outside. */
  private readonly onOutside = (event: Event): void => {
    if (this.closeOnOutside() !== 'minimize' || !this.open() || this.minimized()) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    const frame = this.frame();
    if (frame?.contains(target)) return;
    const el = target instanceof Element ? target : target.parentElement;
    if (el?.closest('.naif-layer, dialog[open], [popover]')) return;
    let vetoed = false;
    this.outsidePointer.emit({ target, cancel: () => (vetoed = true) });
    if (!vetoed) this.minimize();
  };

  // ── Moving ──
  private dragFrom: { x: number; y: number; rect: NaifWindowBounds } | null = null;
  private readonly onMove = (e: PointerEvent) => this.dragMove(e);
  private readonly onUp = () => this.dragEnd();

  protected onDragStart(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized() || this.inline()) return;
    if (event.target instanceof Element && event.target.closest('button, a, input')) return;
    event.preventDefault();
    this.dragFrom = { x: event.clientX, y: event.clientY, rect: this.rect() };
    this.doc.addEventListener('pointermove', this.onMove);
    this.doc.addEventListener('pointerup', this.onUp);
    this.doc.addEventListener('pointercancel', this.onUp);
  }

  private dragMove(event: PointerEvent): void {
    const from = this.dragFrom;
    if (!from) return;
    this.setRect({
      ...from.rect,
      x: from.rect.x + (event.clientX - from.x),
      y: from.rect.y + (event.clientY - from.y),
    });
  }

  private dragEnd(): void {
    this.dragFrom = null;
    this.doc.removeEventListener('pointermove', this.onMove);
    this.doc.removeEventListener('pointerup', this.onUp);
    this.doc.removeEventListener('pointercancel', this.onUp);
  }

  /** Alt+arrows move the window 16 px, with Shift 64; on screen, they are physical. */
  protected onTitleKey(event: KeyboardEvent): void {
    if (!event.altKey || this.maximized() || this.inline()) return;
    const step = event.shiftKey ? 64 : 16;
    const r = this.rect();
    const moves: Record<string, Partial<NaifWindowBounds>> = {
      ArrowLeft: { x: r.x - step },
      ArrowRight: { x: r.x + step },
      ArrowUp: { y: r.y - step },
      ArrowDown: { y: r.y + step },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.setRect({ ...r, ...move });
  }

  // ── Resizing ──
  private resizeFrom: {
    x: number;
    y: number;
    rect: NaifWindowBounds;
    corner: NaifWindowCorner;
  } | null = null;
  private readonly onResizeMove = (e: PointerEvent) => this.resizeMove(e);
  private readonly onResizeUp = () => this.resizeEnd();

  protected onResizeStart(event: PointerEvent, corner: NaifWindowCorner): void {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    this.resizeFrom = { x: event.clientX, y: event.clientY, rect: this.rect(), corner };
    this.doc.addEventListener('pointermove', this.onResizeMove);
    this.doc.addEventListener('pointerup', this.onResizeUp);
    this.doc.addEventListener('pointercancel', this.onResizeUp);
  }

  private resizeMove(event: PointerEvent): void {
    const from = this.resizeFrom;
    if (!from) return;
    this.setRect(
      this.resized(from.rect, from.corner, event.clientX - from.x, event.clientY - from.y),
    );
  }

  private resizeEnd(): void {
    this.resizeFrom = null;
    this.doc.removeEventListener('pointermove', this.onResizeMove);
    this.doc.removeEventListener('pointerup', this.onResizeUp);
    this.doc.removeEventListener('pointercancel', this.onResizeUp);
  }

  /** The arrows resize from a focused grip, 16 px, with Shift 64. */
  protected onResizeKey(event: KeyboardEvent, corner: NaifWindowCorner): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? 64 : 16;
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    this.setRect(this.resized(this.rect(), corner, delta[0], delta[1]));
  }

  /**
   * A corner moves the two edges it touches; the west and north ones move
   * the window's origin too, so the opposite corner stays put.
   */
  private resized(
    rect: NaifWindowBounds,
    corner: NaifWindowCorner,
    dx: number,
    dy: number,
  ): NaifWindowBounds {
    const west = corner.includes('w');
    const north = corner.includes('n');
    const width = Math.max(this.minWidth(), rect.width + (west ? -dx : dx));
    const height = Math.max(this.minHeight(), rect.height + (north ? -dy : dy));
    return {
      x: west ? rect.x + (rect.width - width) : rect.x,
      y: north ? rect.y + (rect.height - height) : rect.y,
      width,
      height,
    };
  }

  /** It may hang off any edge, never past its own title bar. */
  private clamp(next: NaifWindowBounds): NaifWindowBounds {
    const view = this.doc.defaultView;
    if (!view) return next;
    const maxX = view.innerWidth - KEEP;
    const maxY = view.innerHeight - TITLE_H;
    return {
      ...next,
      x: Math.min(Math.max(next.x, KEEP - next.width), maxX),
      y: Math.min(Math.max(next.y, 0), Math.max(0, maxY)),
    };
  }

  private setRect(next: NaifWindowBounds): void {
    const clamped = this.clamp(next);
    if (this.bounds()) this.bounds.set(clamped);
    else this.fallback.set(clamped);
  }
}

/**
 * What a dock chip shows when the title is not enough — a status, an
 * icon, a count. The window is the context (UIStruct `strctWindowDockItem`):
 *
 *   <ng-template naifWindowDockItem let-w let-data="data">
 *     <naif-badge [status]="stateOf(data)">{{ w.title() }}</naif-badge>
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[naifWindowDockItem]' })
export class NaifWindowDockItem {}

/**
 * Where minimized windows wait (UIStruct `strct-window-dock`): put it in a
 * toolbar or the taskbar. Each chip is a button that restores its window —
 * or asks the app to, with `restoreMode="request"` — and its × closes it.
 * Nothing minimized, nothing drawn.
 */
@Component({
  selector: 'naif-window-dock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifTooltip, NgTemplateOutlet],
  // naif-windock__*: UIStruct's classes for the same chip and controls,
  // hooks for the apps written on it (K-69); no style reads them.
  template: `@for (w of service.minimized(); track w) {
    <span class="naif-window-dock__chip naif-windock__chip">
      <button
        naif-button
        size="sm"
        class="naif-window-dock__open naif-windock__open"
        [attr.aria-label]="restoreText(w)"
        (click)="onRestore(w)"
      >
        @if (itemTpl(); as tpl) {
          <ng-container
            [ngTemplateOutlet]="tpl"
            [ngTemplateOutletContext]="{ $implicit: w, window: w, data: w.data() }"
          />
        } @else {
          {{ w.shownTitle() }}
        }
      </button>
      <button
        naif-button
        variant="flat"
        size="sm"
        iconOnly
        icon="close"
        class="naif-window-dock__close naif-windock__close"
        [attr.aria-label]="closeText(w.shownTitle())"
        [naifTooltip]="closeText(w.shownTitle())"
        (click)="w.close()"
      ></button>
    </span>
  }`,
  host: {
    class: 'naif-window-dock',
    role: 'group',
    '[attr.aria-label]': 'label() || text.windowDock',
  },
  styles: [
    `
      .naif-window-dock {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .naif-window-dock__chip {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        min-width: 0;
      }
      .naif-button.naif-window-dock__open {
        max-width: 220px;
      }
    `,
  ],
})
export class NaifWindowDock {
  protected readonly service = inject(NaifWindowService);
  protected readonly text = inject(NAIF_TEXT);
  /** The dock's name. Empty: the words' "Minimized windows". */
  readonly label = input('');
  /** Each chip's × name. Unset: "Close APP01". */
  readonly closeLabel = input<((title: string) => string) | null>(null);
  /** Each chip's name, what restoring does. Unset: "Restore APP01". */
  readonly restoreLabel = input<((w: NaifWindow) => string) | null>(null);
  /** Who restores a window when its chip is pressed: the dock, or the app on `restoreRequest`. */
  readonly restoreMode = input<'dock' | 'request'>('dock');
  /** A chip was pressed; with `restoreMode="request"`, the only thing that happens. */
  readonly restoreRequest = output<NaifWindow>();

  protected readonly itemTpl = contentChild(NaifWindowDockItem, { read: TemplateRef });

  protected restoreText(w: NaifWindow): string {
    const custom = this.restoreLabel();
    return custom ? custom(w) : this.text.windowRestoreChip(w.shownTitle());
  }
  protected closeText(title: string): string {
    return (this.closeLabel() ?? this.text.windowCloseChip)(title);
  }

  protected onRestore(w: NaifWindow): void {
    this.restoreRequest.emit(w);
    if (this.restoreMode() === 'dock') w.restore();
  }
}
