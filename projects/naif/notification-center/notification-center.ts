import { type NaifStatus } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NaifTask, NaifTasks } from '@akcelik/naif/shell';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifBadge } from '@akcelik/naif/badge';
import { NAIF_TEXT, naifMoment } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** Past this the bell's count reads `99+`, so it never grows the bar. */
const MAX_COUNT = 99;

let nextId = 0;

/**
 * The bell in the top bar and what it holds: the results of the work the
 * user started, kept after their toasts have gone (UIStruct
 * `strct-notification-center`, decision K-55):
 *
 *   <naif-notification-center (activated)="openTask($event)" />
 *
 * It reads `NaifTasks`, the list the taskbar shows. A task ended — done or
 * failed — is a notification, unread until it is seen; a running task is
 * the taskbar's. Alarms and system events are not notifications: they are
 * the alarm summary's and the object's state (spec §17).
 *
 * - The bell is a flat button; with results unread it says how many
 *   beside the bell (the critical ink when a failure is among them), and
 *   its name says it too: "Notifications, 3 unread".
 * - It opens a non-modal panel (`role="dialog"`, the layer's sheet and
 *   mat) under it, focus on the panel; Esc closes it, focus back on the
 *   bell. A press outside closes it too.
 * - A result is a button: its state, its name, what it worked on, its
 *   detail and when it ended (in the user's time zone, UTC on hover).
 *   Pressing it marks it read and says `activated`; the panel closes.
 *   "Mark all read" and "Clear all" act on the shared list. Nothing yet is
 *   the empty state.
 */
@Component({
  selector: 'naif-notification-center',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifEmptyState, NaifBadge, NaifTooltip],
  template: `<button
      #bell
      naif-button
      class="naif-notification-center__bell"
      variant="flat"
      icon="bell"
      [iconOnly]="!unread().length"
      [attr.aria-label]="bellName()"
      [naifTooltip]="heading()"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      (click)="toggle()"
    >
      @if (unread().length) {
        <span
          class="naif-notification-center__count"
          [class.naif-notification-center__count--critical]="failedUnread()"
          aria-hidden="true"
          >{{ countText() }}</span
        >
      }
    </button>
    <div
      #panel
      class="naif-layer naif-notification-center__panel"
      role="dialog"
      [class.naif-layer--inline]="inline()"
      tabindex="-1"
      hidden
      [id]="panelId"
      [attr.aria-labelledby]="panelId + '-h'"
      (keydown)="onPanelKey($event)"
    >
      <div class="naif-notification-center__head">
        <span
          class="naif-notification-center__title"
          [id]="panelId + '-h'"
          [attr.lang]="text.lang"
          >{{ heading() }}</span
        >
        @if (items().length) {
          <button naif-button variant="flat" size="sm" (click)="tasks.markAllRead()">
            {{ markAllReadLabel() || text.notificationsMarkRead }}
          </button>
          <button naif-button variant="flat" size="sm" (click)="clearAll()">
            {{ clearLabel() || text.notificationsClear }}
          </button>
        }
      </div>
      @if (items().length) {
        <ul class="naif-notification-center__list">
          @for (task of items(); track task.id) {
            <li>
              <button
                type="button"
                class="naif-notification-center__item"
                [class.naif-notification-center__item--unread]="!tasks.isRead(task.id)"
                (click)="activate(task)"
              >
                <span class="naif-notification-center__body">
                  <naif-badge class="naif-notification-center__name" [status]="stateOf(task)">{{
                    task.name
                  }}</naif-badge>
                  @if (task.object) {
                    <span class="naif-notification-center__object">{{ task.object }}</span>
                  }
                  @if (task.detail) {
                    <span class="naif-notification-center__detail">{{ task.detail }}</span>
                  }
                </span>
                <span class="naif-notification-center__meta">
                  @if (momentOf(task); as m) {
                    <time [attr.datetime]="m.iso" [naifTooltip]="m.iso">{{ m.local }}</time>
                  }
                  @if (!tasks.isRead(task.id)) {
                    <span class="naif-notification-center__dot" aria-hidden="true"></span>
                  }
                </span>
              </button>
            </li>
          }
        </ul>
      } @else if (emptyText() !== '') {
        <naif-empty-state
          [level]="null"
          class="naif-notification-center__empty"
          variant="empty"
          icon="bell"
          noun="notifications"
          [title]="emptyText() ?? text.notificationsEmpty"
          [live]="false"
        />
      }
    </div>`,
  host: {
    class: 'naif-notification-center',
    '[class.naif-notification-center--inline]': 'inline()',
    '[attr.title]': 'null',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-notification-center {
        display: inline-flex;
      }
      /* Drawn open in the page, for documentation: the panel under the
         bell, its mat meeting it. */
      .naif-notification-center--inline {
        flex-direction: column;
        align-items: flex-end;
        gap: var(--nf-overlay-offset);
        max-width: 100%;
      }
      /* The count beside the bell: mono, the first ink; the critical one
         when a failure is among the unread. */
      .naif-notification-center__count {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-primary);
      }
      .naif-notification-center__count--critical {
        color: var(--nf-status-critical);
        font-weight: 600;
      }

      /* The panel: the layer's sheet, as wide as a toast. */
      /* No display of its own: a closed popover is the browser's to hide. */
      .naif-layer.naif-notification-center__panel {
        width: var(--nf-toast-w);
        max-width: calc(100% - 24px);
      }
      .naif-layer.naif-layer--inline.naif-notification-center__panel {
        max-width: 100%;
      }
      .naif-layer.naif-notification-center__panel[hidden] {
        display: none;
      }
      /* The panel itself takes the focus only while it is empty: the
         opened sheet is the sign, and its mat stays. */
      .naif-notification-center__panel:focus-visible {
        outline: 1px solid transparent;
      }
      .naif-notification-center__head {
        display: flex;
        flex: none;
        align-items: center;
        gap: 4px;
        min-height: 40px;
        padding-block: 0;
        padding-inline: 16px 8px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-notification-center__title {
        margin-inline-end: auto;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .naif-notification-center__list {
        max-height: var(--nf-listbox-max-h);
        margin: 0;
        padding: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        list-style: none;
      }
      .naif-notification-center__list > li + li {
        border-top: 1px solid var(--nf-line-row);
      }
      /* A result: a row of the sheet, felt, not drawn. */
      .naif-notification-center__item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        box-sizing: border-box;
        width: 100%;
        margin: 0;
        padding-block: 10px;
        padding-inline: 16px;
        border: 0;
        border-radius: 0;
        background: transparent;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
        text-align: start;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-notification-center__item:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-notification-center__item:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-notification-center__body {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .naif-notification-center__name {
        color: var(--nf-text-primary);
      }
      /* Unread: 600 and a dot — two signs, never colour alone. */
      .naif-notification-center__item--unread .naif-notification-center__name .naif-badge__text {
        font-weight: 600;
      }
      .naif-notification-center__object {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-secondary);
        overflow-wrap: anywhere;
      }
      .naif-notification-center__detail {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-notification-center__meta {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 8px;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-notification-center__dot {
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--nf-text-primary);
      }
      .naif-notification-center__empty {
        padding-block: 24px;
      }

      @media (prefers-reduced-motion: reduce) {
        .naif-notification-center__item {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .naif-notification-center__item:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-notification-center__item:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
          box-shadow: none;
        }
        .naif-notification-center__dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifNotificationCenter {
  private readonly doc = inject(DOCUMENT);
  private readonly locale = inject(LOCALE_ID);
  protected readonly tasks = inject(NaifTasks);
  protected readonly text = inject(NAIF_TEXT);
  private readonly bell = viewChild.required('bell', { read: ElementRef });
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  protected readonly panelId = `naif-notification-center-${nextId++}`;

  /** The panel's heading and the bell's tooltip. Empty: the words' "Notifications". */
  readonly title = input('');
  /** The button that clears every result. Empty: the words' "Clear all". */
  readonly clearLabel = input('');
  /** The button that marks every result read. Empty: the words' "Mark all read". */
  readonly markAllReadLabel = input('');
  /** Said when there is nothing. Unset: the words' "No notifications"; `''`: nothing, as UIStruct drew. */
  readonly emptyText = input<string>();
  /** At most this many results in the panel, the newest. */
  readonly maxItems = input(20);
  /** The bell's name from the unread count. Unset: "Notifications, 3 unread". */
  readonly bellLabelFormat = input<((unread: number) => string) | null>(null);
  /** A result's time, written your way. Unset: the time in the user's time zone. */
  readonly timeFormat = input<((timestamp: number) => string) | null>(null);
  /** The panel drawn open in the flow of the page, not over it — for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** A result was pressed (and marked read); the panel closed. */
  readonly activated = output<NaifTask>();

  private readonly opened = signal(false);
  /** The panel is open. */
  readonly open = this.opened.asReadonly();
  private layer: NaifLayer | null = null;
  private readonly numbers = new Intl.NumberFormat(this.locale);

  protected readonly heading = computed(() => this.title() || this.text.notificationsLabel);
  /** The results, newest ending first. */
  protected readonly items = computed(() =>
    this.tasks
      .all()
      .filter((t) => t.state !== 'running')
      .sort((a, b) => (b.ended?.getTime() ?? 0) - (a.ended?.getTime() ?? 0))
      .slice(0, Math.max(0, this.maxItems())),
  );
  protected readonly unread = this.tasks.unread;
  protected readonly failedUnread = computed(() => this.unread().some((t) => t.state === 'failed'));
  protected readonly countText = computed(() => {
    const n = this.unread().length;
    return n > MAX_COUNT ? `${this.numbers.format(MAX_COUNT)}+` : this.numbers.format(n);
  });
  protected readonly bellName = computed(() => {
    const n = this.unread().length;
    const custom = this.bellLabelFormat();
    if (custom) return custom(n);
    return n > 0 ? this.text.notificationsUnread(this.numbers.format(n)) : this.heading();
  });

  constructor() {
    afterNextRender(() => {
      if (this.inline()) {
        this.opened.set(true);
        this.panel().nativeElement.hidden = false;
        return;
      }
      this.layer = new NaifLayer(this.panel().nativeElement, {
        anchor: () => this.bell().nativeElement,
        placement: { side: 'below', align: 'end' },
        dismiss: () => this.close(false),
        closeOnScroll: false,
      });
    });
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  /** Open the panel, or close it back to the bell. */
  toggle(): void {
    if (this.open()) this.close(true);
    else this.show();
  }

  private show(): void {
    if (this.inline()) this.panel().nativeElement.hidden = false;
    else if (this.layer) this.layer.open();
    else return;
    this.opened.set(true);
    this.focusIn();
  }

  /** Into the panel: its first result, else the panel itself. */
  private focusIn(): void {
    const panel = this.panel().nativeElement;
    (panel.querySelector<HTMLElement>('.naif-notification-center__item') ?? panel).focus();
  }

  /** Close the panel; with `returnFocus`, focus goes back to the bell. */
  close(returnFocus = false): void {
    if (!this.open()) return;
    this.opened.set(false);
    const panel = this.panel().nativeElement;
    const hadFocus = panel.contains(this.doc.activeElement);
    if (this.inline()) panel.hidden = true;
    else this.layer?.close();
    if (returnFocus || hadFocus) (this.bell().nativeElement as HTMLElement).focus();
  }

  protected activate(task: NaifTask): void {
    this.tasks.markRead(task.id);
    this.activated.emit(task);
    this.close(true);
  }

  protected clearAll(): void {
    this.tasks.clearEnded();
    // The button pressed is gone with the list: the focus stays in the panel.
    this.panel().nativeElement.focus();
  }

  protected stateOf(task: NaifTask): NaifStatus {
    return task.state === 'running' ? 'accent' : task.state === 'done' ? 'success' : 'critical';
  }

  protected momentOf(task: NaifTask): { local: string; iso: string } | null {
    const at = task.ended ?? task.started;
    const moment = naifMoment(at, this.locale);
    if (!moment) return null;
    const custom = this.timeFormat();
    return custom ? { local: custom(at.getTime()), iso: moment.iso } : moment;
  }

  protected onPanelKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    // Consumed here: a dialog round it must not close with the panel.
    event.stopPropagation();
    this.close(true);
  }
}
