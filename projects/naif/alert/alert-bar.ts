import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  InjectionToken,
  LOCALE_ID,
  Provider,
  ViewEncapsulation,
  type WritableSignal,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { naifCheckHostDisplay, type NaifTextPart } from '@akcelik/naif/core';
import { NAIF_TEXT, NAIF_TEXT_EN, type NaifAlertBarLabels } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifAlert, NaifAlertActions, type NaifAlertType } from './alert';

/** A boolean attribute that may be left unset: `undefined` stays `undefined`. */
function maybeBoolean(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}

/** One alert in a bar (UIStruct `StrctAlertBarItem`). */
export interface NaifAlertBarItem {
  /**
   * Its identity. With one, a dismissed or a newly arrived alert keeps the
   * reader on the alert they were reading; without one the bar knows it by
   * the object, then by its text.
   */
  id?: string | number;
  /** The sentence. */
  text: string;
  /** What it is about; `info` unset. */
  type?: NaifAlertType;
}

/** The alert bar's words in English (UIStruct `STRCT_ALERT_BAR_LABELS`): `NaifText.alertBar`. */
export const NAIF_ALERT_BAR_LABELS: NaifAlertBarLabels = NAIF_TEXT_EN.alertBar;

/** The words an app gave with `provideNaifAlertBarText`. */
const NAIF_ALERT_BAR_TEXT = new InjectionToken<NaifTextPart<NaifAlertBarLabels>>(
  'NAIF_ALERT_BAR_TEXT',
);

/**
 * The alert bar's words in the app's language; what is not given stays as
 * `NaifText.alertBar` has it (`provideNaifText`), and a bar's own `labels`
 * still win (K-64).
 */
export function provideNaifAlertBarText(text: NaifTextPart<NaifAlertBarLabels>): Provider {
  return { provide: NAIF_ALERT_BAR_TEXT, useValue: text };
}

/**
 * How bad each type is. `success` ranks under `info`: it says a thing is
 * resolved, so a bar of one success and one info is an informational bar.
 */
const RANK: Record<NaifAlertType, number> = { success: 0, info: 1, warning: 2, critical: 3 };

/** The ledger's order, the worst first. */
const LEDGER: readonly NaifAlertType[] = ['critical', 'warning', 'info', 'success'];

interface Ledger {
  type: NaifAlertType;
  count: number;
  /** Where its first alert is. */
  first: number;
  /** The alert being read is of this type. */
  active: boolean;
  label: string;
}

const typeOf = (item: NaifAlertBarItem): NaifAlertType => item.type ?? 'info';
const keyOf = (item: NaifAlertBarItem): string =>
  item.id === undefined ? `t:${item.text}` : `i:${item.id}`;
const same = (a: NaifAlertBarItem, b: NaifAlertBarItem): boolean =>
  a === b || keyOf(a) === keyOf(b);

/**
 * The system's alerts in one band, paged, in place of a stack of alerts
 * (UIStruct `strct-alert-bar`):
 *
 *   <naif-alert-bar [alerts]="alerts()" (dismissed)="drop($event)" />
 *
 * - **One alert** is a plain `naif-alert`: its mark, its sentence, its ×,
 *   and its own live region. Paging one alert would be noise.
 * - **Two and more** are one `naif-alert` that pages. The mark and the
 *   colour are always the worst alert's, whichever is being read: a bar
 *   that holds a critical reads as critical at arm's length. At its end the
 *   ledger counts each type present, the worst first — its mark and its
 *   count; the type being read is on the accent's faint plate, and pressing
 *   one goes to its first alert — then the place, "2 / 5", between the two
 *   page buttons. ← and → page too, in the page's direction.
 * - It opens on the first of the worst alerts and then follows the one being
 *   read: an alert dismissed or arriving elsewhere does not move the reader.
 * - **Said:** paging, it is a named `group`, not a live region; the alert
 *   turned to is said politely. A critical that arrives is said at once,
 *   once, even while the reader is on another one.
 * - `dismissible` (UIStruct's `closable`, on by default) draws the ×; it
 *   says `dismissed` with the alert being read, and the page removes it.
 * - The words are `NaifText.alertBar`; `provideNaifAlertBarText` gives an
 *   app's, `labels` a bar's own.
 *
 * It is a band in the page, not a toast and not a layer: alarms and system
 * events are never toasts. No motion: a page changes the sentence at once.
 */
@Component({
  selector: 'naif-alert-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifAlert, NaifAlertActions, NaifButton, NaifIcon, NaifTooltip],
  template: `@if (shownItem(); as item) {
      <naif-alert
        class="naif-alert-bar__alert"
        [class.naif-alert-bar__alert--paged]="paged()"
        [status]="paged() ? worst() : typeOf(item)"
        [live]="!paged()"
        [dismissible]="isDismissible()"
        [closeLabel]="L().dismiss"
        [attr.aria-label]="paged() ? L().region : null"
        (closed)="dismissCurrent()"
      >
        <span class="naif-alert-bar__text">{{ item.text }}</span>
        @if (paged()) {
          <span naifAlertActions class="naif-alert-bar__controls">
            <span class="naif-alert-bar__ledger" role="group" [attr.aria-label]="L().ledger">
              @for (s of ledger(); track s.type) {
                <button
                  naif-button
                  variant="flat"
                  size="sm"
                  class="naif-alert-bar__count"
                  [class.naif-alert-bar__count--on]="s.active"
                  [attr.data-type]="s.type"
                  [attr.aria-label]="s.label"
                  [attr.aria-pressed]="s.active ? 'true' : 'false'"
                  (click)="jump(s.first)"
                >
                  <naif-icon class="naif-alert-bar__mark" [name]="s.type" [size]="14" />
                  <span class="naif-alert-bar__number">{{ number(s.count) }}</span>
                </button>
              }
            </span>
            <span class="naif-alert-bar__sep" aria-hidden="true"></span>
            <span class="naif-alert-bar__pager">
              <button
                naif-button
                variant="flat"
                size="sm"
                icon="chev-l"
                iconOnly
                class="naif-alert-bar__step"
                [attr.aria-label]="L().prev"
                [naifTooltip]="L().prev"
                (click)="step(-1)"
              ></button>
              <span class="naif-alert-bar__place" aria-hidden="true" dir="ltr">{{
                position()
              }}</span>
              <span class="naif-alert-bar__sr">{{ positionLabel() }}</span>
              <button
                naif-button
                variant="flat"
                size="sm"
                icon="chev-r"
                iconOnly
                class="naif-alert-bar__step"
                [attr.aria-label]="L().next"
                [naifTooltip]="L().next"
                (click)="step(1)"
              ></button>
            </span>
          </span>
        }
      </naif-alert>
    }
    <span class="naif-alert-bar__sr" aria-live="polite">{{ saidPolitely() }}</span>
    <span class="naif-alert-bar__sr" aria-live="assertive">{{ saidAtOnce() }}</span>`,
  host: {
    class: 'naif-alert-bar',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [
    `
      .naif-alert-bar {
        position: relative;
        display: block;
        container: naif-alert-bar / inline-size;
      }
      /* Paging, the sentence keeps its column and the controls their place
         at the end, so the next button stays under the pointer from one
         alert to the next; the sentence wraps rather than being cut. */
      .naif-alert-bar__alert--paged .naif-alert__row {
        align-items: flex-start;
      }
      /* The mark and the LABEL stand by the sentence's first line. */
      @container naif-alert-bar (width >= 560px) {
        .naif-alert-bar__alert--paged .naif-alert__icon {
          margin-block-start: var(--nf-space-2);
        }
        .naif-alert-bar__alert--paged .naif-alert__label {
          margin-block-start: var(--nf-space-4);
        }
      }
      .naif-alert-bar__alert--paged
        .naif-alert__row
        > :is(.naif-alert__action, .naif-alert__close) {
        margin-block: -4px;
      }
      .naif-alert-bar__controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      /* The pagination's measure between its buttons: a focus halo does
         not reach the next one. */
      .naif-alert-bar__ledger,
      .naif-alert-bar__pager {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      /* A count: the type's mark in its colour, the number in the quiet ink;
         the type being read is the place of interaction — the accent's
         faint plate, its number in the accent (K-8), as the current page of
         a pager. */
      .naif-alert-bar .naif-alert-bar__count.naif-button {
        min-width: var(--nf-control-s);
        padding-inline: 6px;
        font-weight: 400;
        color: var(--nf-text-secondary);
      }
      .naif-alert-bar .naif-alert-bar__count.naif-button:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-alert-bar .naif-alert-bar__count.naif-alert-bar__count--on.naif-button--flat {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 500;
        --naif-button-wash: var(--nf-fill-accent-plate-hover);
        --naif-button-press: var(--nf-fill-accent-plate-pressed);
      }
      .naif-alert-bar__count > .naif-button__label {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .naif-alert-bar__number,
      .naif-alert-bar__place {
        font: var(--nf-type-mono);
      }
      .naif-alert-bar__mark {
        color: var(--nf-accent);
      }
      .naif-alert-bar__count[data-type='success'] .naif-alert-bar__mark {
        color: var(--nf-status-ok);
      }
      .naif-alert-bar__count[data-type='warning'] .naif-alert-bar__mark {
        color: var(--nf-status-watch);
      }
      .naif-alert-bar__count[data-type='critical'] .naif-alert-bar__mark {
        color: var(--nf-status-critical);
      }
      .naif-alert-bar__sep {
        flex: none;
        height: 16px;
        border-inline-start: 1px solid var(--nf-line-divider);
      }
      .naif-alert-bar__place {
        min-width: 36px;
        color: var(--nf-text-secondary);
        text-align: center;
      }
      /* Right to left, previous points right and next left. */
      .naif-alert-bar__step .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-alert-bar__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Narrow, the alert folds its own line (the controls under the
         sentence, at the end); they stand in it at their own height. */
      @container naif-alert-bar (width < 560px) {
        .naif-alert-bar__alert--paged .naif-alert__row > .naif-alert__action {
          margin-block: 0;
        }
      }
      @media (forced-colors: active) {
        .naif-alert-bar .naif-alert-bar__count.naif-alert-bar__count--on.naif-button--flat {
          forced-color-adjust: none;
          border-color: Highlight;
          background: Highlight;
          color: HighlightText;
        }
      }
    `,
  ],
})
export class NaifAlertBar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly words = inject(NAIF_TEXT);
  private readonly given = inject(NAIF_ALERT_BAR_TEXT, { optional: true });
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  /** The alerts, in the page's own order (most often the newest first). */
  readonly alerts = input<readonly NaifAlertBarItem[]>([]);
  /** Draw the × that says `dismissed`; on unless said. */
  readonly dismissible = input<boolean | undefined, unknown>(undefined, {
    transform: maybeBoolean,
  });
  /** UIStruct's name for {@link dismissible}. */
  readonly closable = input<boolean | undefined, unknown>(undefined, { transform: maybeBoolean });
  /** This bar's words, laid over the app's (`NaifText.alertBar`, `provideNaifAlertBarText`). */
  readonly labels = input<Partial<NaifAlertBarLabels>>({});
  /** The alert the reader dismissed. The page owns the list: it removes it. */
  readonly dismissed = output<NaifAlertBarItem>();
  /** The alert now shown, after a page or a jump. */
  readonly shown = output<NaifAlertBarItem>();

  /** The words in use: the bar's own, the app's, `NaifText`'s. */
  protected readonly L = computed<NaifAlertBarLabels>(() => ({
    ...this.words.alertBar,
    ...this.given,
    ...this.labels(),
  }));
  protected readonly isDismissible = computed(() => this.dismissible() ?? this.closable() ?? true);
  /** Two alerts and more: the bar pages. */
  protected readonly paged = computed(() => this.alerts().length > 1);

  /**
   * Where the reader is. It opens on the first of the worst alerts, then
   * follows the one being read through any change to the list; when that one
   * goes, it stays at its place.
   */
  private readonly index = linkedSignal<readonly NaifAlertBarItem[], number>({
    source: () => this.alerts(),
    computation: (items, previous) => {
      if (!items.length) return 0;
      if (previous) {
        const was = previous.source[previous.value];
        if (was) {
          const still = items.findIndex((item) => same(item, was));
          if (still >= 0) return still;
        }
        return Math.min(previous.value, items.length - 1);
      }
      return this.firstWorst(items);
    },
  });

  /** The alert shown: the one alert, or the one being read. */
  protected readonly shownItem = computed<NaifAlertBarItem | null>(() => {
    const items = this.alerts();
    return items[Math.min(this.index(), items.length - 1)] ?? null;
  });

  /** The worst type present: the bar's standing word. */
  protected readonly worst = computed<NaifAlertType>(() => {
    let worst: NaifAlertType = 'info';
    for (const item of this.alerts()) if (RANK[typeOf(item)] > RANK[worst]) worst = typeOf(item);
    return worst;
  });

  protected readonly ledger = computed<Ledger[]>(() => {
    const items = this.alerts();
    const total = items.length;
    const reading = this.shownItem();
    const words = this.L();
    const out: Ledger[] = [];
    for (const type of LEDGER) {
      let count = 0;
      let first = -1;
      items.forEach((item, i) => {
        if (typeOf(item) !== type) return;
        count++;
        if (first < 0) first = i;
      });
      if (!count) continue;
      out.push({
        type,
        count,
        first,
        active: !!reading && typeOf(reading) === type,
        label: words.severity(words[type], count, total),
      });
    }
    return out;
  });

  protected readonly position = computed(
    () => `${this.number(this.index() + 1)} / ${this.number(this.alerts().length)}`,
  );
  protected readonly positionLabel = computed(() =>
    this.L().position(this.index() + 1, this.alerts().length),
  );

  /** What the two hidden lines say: a page politely, a new critical at once. */
  protected readonly saidPolitely = signal('');
  protected readonly saidAtOnce = signal('');
  private readonly drawn = signal(false);
  /** The criticals already in the list. */
  private seen = new Set<string>();

  protected readonly typeOf = typeOf;

  constructor() {
    afterNextRender(() => {
      this.drawn.set(true);
      // Dev only (UIStruct's check): a display set on the bar breaks it.
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostDisplay(this.host, 'naif-alert-bar', 'block');
    });
    // The bar pages, so it is no live region: a critical that arrives while
    // the reader is on another alert is said at once, without moving them —
    // once, when several arrive together. A lone alert is its own live region.
    effect(() => {
      const items = this.alerts();
      if (!this.drawn()) return;
      const seen = new Set<string>();
      let fresh: NaifAlertBarItem | null = null;
      for (const item of items) {
        if (typeOf(item) !== 'critical') continue;
        const key = keyOf(item);
        seen.add(key);
        if (!this.seen.has(key) && !fresh) fresh = item;
      }
      this.seen = seen;
      if (fresh && items.length > 1) this.say(this.saidAtOnce, fresh.text);
    });
  }

  protected number(n: number): string {
    return this.numbers.format(n);
  }

  /** A page forward (1) or back (-1), round at both ends. */
  protected step(delta: number): void {
    const total = this.alerts().length;
    if (total < 2) return;
    this.goTo((this.index() + delta + total) % total);
  }

  protected jump(to: number): void {
    this.goTo(to);
  }

  protected dismissCurrent(): void {
    const item = this.shownItem();
    if (item) this.dismissed.emit(item);
  }

  /** ← and →, in the page's direction. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (this.alerts().length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const rtl = this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    this.step(forward ? 1 : -1);
  }

  private goTo(to: number): void {
    const items = this.alerts();
    if (to < 0 || to >= items.length || to === this.index()) return;
    this.index.set(to);
    const item = items[to];
    this.say(this.saidPolitely, item.text);
    this.shown.emit(item);
  }

  /** The same words again are said again: the line empties first. */
  private say(line: WritableSignal<string>, text: string): void {
    line.set('');
    queueMicrotask(() => line.set(text));
  }

  private firstWorst(items: readonly NaifAlertBarItem[]): number {
    let at = 0;
    let rank = -1;
    items.forEach((item, i) => {
      const r = RANK[typeOf(item)];
      if (r > rank) {
        rank = r;
        at = i;
      }
    });
    return at;
  }
}
