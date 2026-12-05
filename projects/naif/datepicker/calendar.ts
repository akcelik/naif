import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifDismissReason, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** One day of the grid. */
interface Day {
  day: number;
  iso: string;
  inMonth: boolean;
}

/** A calendar date, months from 0. */
interface Ymd {
  y: number;
  m: number;
  d: number;
}

/** Zero-padded to two digits: "4" → "04" (UIStruct `strctDpPad`). */
export const naifDpPad = (n: number): string => String(n).padStart(2, '0');
const pad = naifDpPad;

/**
 * UIStruct's English month names, January first (`STRCT_DP_MONTHS`). Naif's
 * own default is Intl's names in the app's language; give these to a
 * picker's `monthNames` to keep UIStruct's words.
 */
export const NAIF_DP_MONTHS: string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
/** UIStruct's short weekday names, Sunday first (`STRCT_DP_DOW`); for `weekdayNames`. */
export const NAIF_DP_DOW: string[] = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
/** UIStruct's full weekday names, Sunday first (`STRCT_DP_DOW_FULL`); for `weekdayNamesFull`. */
export const NAIF_DP_DOW_FULL: string[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** A calendar date as ISO 8601: `yyyy-mm-dd`. */
export function isoOf(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${pad(m + 1)}-${pad(d)}`;
}

/** A `yyyy-mm-dd` read back, or null when it is not a real date. */
export function parseIso(value: string | null | undefined): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!m) return null;
  const y = +m[1];
  const month = +m[2] - 1;
  const d = +m[3];
  const date = new Date(y, month, d);
  if (date.getFullYear() !== y || date.getMonth() !== month || date.getDate() !== d) return null;
  return { y, m: month, d };
}

/** Today, in the user's time zone. */
export function todayIso(): string {
  const now = new Date();
  return isoOf(now.getFullYear(), now.getMonth(), now.getDate());
}

/** A JS date for a calendar date, at noon — a clock change never moves its day. */
function dateOf(ymd: Ymd): Date {
  return new Date(ymd.y, ymd.m, ymd.d, 12);
}

/** The first day of the week in this language: 0 Sunday … 6 Saturday. */
function localeWeekStart(locale: string): number {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (first) return first % 7;
  } catch {
    // A language Intl does not know: Sunday, as UIStruct had it.
  }
  return 0;
}

const rotate = <T>(list: readonly T[], by: number): T[] => {
  const k = ((by % 7) + 7) % 7;
  return [...list.slice(k), ...list.slice(0, k)];
};

/**
 * The month grid of the date pickers (UIStruct's `strct-datepicker` panel,
 * decision K-51): the month's name between its two buttons, then the ARIA
 * grid — the weekday heads, six weeks of day buttons. The keyboard's day is
 * the grid's one tab stop (roving): ← → a day, ↑ ↓ a week, Home and End
 * the week's ends, Page Up and Page Down a month (with Shift, a year), Enter
 * and Space choose, Esc puts the calendar away. Names and dates come from
 * Intl in the app's language, unless the page gives its own.
 *
 * A time axis reads left to right in every language (§9): the grid and its
 * head are `dir="ltr"`, the arrows keep their sides.
 *
 * Internal to the date pickers.
 */
@Component({
  selector: 'naif-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<div class="naif-calendar__head">
      <button
        naif-button
        variant="flat"
        size="sm"
        iconOnly
        icon="chev-l"
        [attr.aria-label]="prevMonthLabel() || words.previousMonth"
        (click)="shiftMonth(-1)"
      ></button>
      <span class="naif-calendar__title" aria-live="polite" [id]="titleId()">{{ title() }}</span>
      <button
        naif-button
        variant="flat"
        size="sm"
        iconOnly
        icon="chev-r"
        [attr.aria-label]="nextMonthLabel() || words.nextMonth"
        (click)="shiftMonth(1)"
      ></button>
    </div>
    <div class="naif-calendar__grid" role="grid" [attr.aria-labelledby]="titleId()">
      <div class="naif-calendar__week" role="row">
        @for (name of dow(); track $index; let i = $index) {
          <span class="naif-calendar__dow" role="columnheader" [attr.aria-label]="dowFull()[i]">{{
            name
          }}</span>
        }
      </div>
      @for (week of weeks(); track $index) {
        <div class="naif-calendar__week" role="row">
          @for (cell of week; track cell.iso) {
            <button
              type="button"
              role="gridcell"
              class="naif-calendar__day"
              [class.naif-calendar__day--out]="!cell.inMonth"
              [class.naif-calendar__day--today]="cell.iso === today"
              [class.naif-calendar__day--chosen]="cell.iso === value()"
              [class.naif-calendar__day--keys]="cell.iso === cursor()"
              [attr.data-iso]="cell.iso"
              [attr.tabindex]="cell.iso === cursor() ? 0 : -1"
              [attr.aria-selected]="cell.iso === value() ? 'true' : 'false'"
              [attr.aria-current]="cell.iso === today ? 'date' : null"
              [attr.aria-label]="dayName(cell)"
              (click)="choose(cell.iso)"
              (keydown)="onKeydown($event)"
            >
              {{ cell.day }}
            </button>
          }
        </div>
      }
    </div>`,
  host: {
    class: 'naif-calendar',
    dir: 'ltr',
    '[class.naif-calendar--shown]': 'showKeys()',
  },
  styles: [
    `
      /* Seven 32 px days, 12 px of the sheet round them. */
      .naif-calendar {
        display: block;
        padding: 8px 12px 12px;
        font: var(--nf-type-control);
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
      }
      .naif-calendar__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .naif-calendar__title {
        font-weight: 500;
        white-space: nowrap;
      }
      .naif-calendar__week {
        display: grid;
        grid-template-columns: repeat(7, var(--nf-control-m));
      }
      .naif-calendar__dow {
        display: flex;
        align-items: center;
        justify-content: center;
        height: var(--nf-control-s);
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      /* A day: the sheet's item. The pointer tints it, the keyboard's day
         turns the halo inward (K-14), the chosen one is the place of
         interaction — the accent's tint and ink (K-8). */
      .naif-calendar__day {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: var(--nf-control-m);
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        cursor: pointer;
      }
      .naif-calendar__day:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-calendar__day--out {
        color: var(--nf-text-tertiary);
      }
      .naif-calendar__day--chosen,
      .naif-calendar__day--chosen:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 500;
      }
      .naif-calendar__day:focus {
        outline: none;
      }
      .naif-calendar__day:focus-visible,
      .naif-calendar--shown .naif-calendar__day--keys {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* Today: its number at 600 over a 2 px mark — a fact, not a state. */
      .naif-calendar__day--today {
        font-weight: 600;
      }
      .naif-calendar__day--today::after {
        content: '';
        position: absolute;
        bottom: 5px;
        inset-inline: 11px;
        height: var(--nf-mark);
        background: currentColor;
      }

      /* Forced colours: the tones are gone. The chosen day is the system's
         highlight, the keyboard's day an inner line, today's mark stays. */
      @media (forced-colors: active) {
        .naif-calendar__day:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-calendar__day--chosen,
        .naif-calendar__day--chosen:is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-calendar__day:focus-visible,
        .naif-calendar--shown .naif-calendar__day--keys {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
        }
        .naif-calendar__day--today::after {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-calendar__day--chosen.naif-calendar__day--today::after {
          background: HighlightText;
        }
        .naif-calendar__day--out {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifCalendar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** The chosen day, `yyyy-mm-dd`; '' for none. */
  readonly value = input('');
  /** The keyboard's day, `yyyy-mm-dd`; the month shown is its month. */
  readonly focused = model('');
  /** Month names, January first; empty: Intl's in the app's language. */
  readonly monthNames = input<readonly string[] | null | undefined>(null);
  /** Short weekday names, Sunday first; empty: Intl's. */
  readonly weekdayNames = input<readonly string[] | null | undefined>(null);
  /** Full weekday names, Sunday first; empty: Intl's. */
  readonly weekdayNamesFull = input<readonly string[] | null | undefined>(null);
  /** The week's first day, 0 Sunday … 6 Saturday; null: the language's. */
  readonly weekStart = input<number | null | undefined>(null);
  readonly prevMonthLabel = input('');
  readonly nextMonthLabel = input('');
  /** Draw the keyboard's day as if the grid had the keys — documentation. */
  readonly showKeys = input(false);
  /** The month's title id: the grid and the dialog are named by it. */
  readonly titleId = input.required<string>();

  /** A day was chosen: a press, Enter or Space. */
  readonly picked = output<string>();
  /** Esc: put the calendar away. */
  readonly dismissed = output<void>();

  protected readonly today = todayIso();
  /** The keyboard's day as a date; today when there is none. */
  private readonly at = computed<Ymd>(
    () => parseIso(this.focused()) ?? parseIso(this.value()) ?? parseIso(this.today)!,
  );
  protected readonly cursor = computed(() => {
    const { y, m, d } = this.at();
    return isoOf(y, m, d);
  });
  private readonly start = computed(() => {
    const given = this.weekStart();
    return given === null || given === undefined
      ? localeWeekStart(this.locale)
      : ((Math.trunc(given) % 7) + 7) % 7;
  });

  protected readonly title = computed(() => {
    const { y, m } = this.at();
    const names = this.monthNames();
    if (names?.length === 12) return `${names[m]} ${y}`;
    return new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric' }).format(
      dateOf({ y, m, d: 1 }),
    );
  });

  /** Weekday names, Sunday first: given, else Intl's (2026-11-01 is a Sunday). */
  private names(given: readonly string[] | null | undefined, style: 'short' | 'long'): string[] {
    if (given?.length === 7) return [...given];
    const f = new Intl.DateTimeFormat(this.locale, { weekday: style });
    return Array.from({ length: 7 }, (_, i) => f.format(dateOf({ y: 2026, m: 10, d: 1 + i })));
  }
  protected readonly dow = computed(() =>
    rotate(this.names(this.weekdayNames(), 'short'), this.start()),
  );
  protected readonly dowFull = computed(() =>
    rotate(this.names(this.weekdayNamesFull(), 'long'), this.start()),
  );

  protected readonly weeks = computed<Day[][]>(() => {
    const { y, m } = this.at();
    const lead = (new Date(y, m, 1).getDay() - this.start() + 7) % 7;
    const days: Day[] = Array.from({ length: 42 }, (_, i) => {
      const d = new Date(y, m, 1 - lead + i);
      return {
        day: d.getDate(),
        iso: isoOf(d.getFullYear(), d.getMonth(), d.getDate()),
        inMonth: d.getMonth() === m,
      };
    });
    return Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  });

  private readonly dayFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
  );

  /** A day's name: "Tuesday, March 4, 2026". */
  protected dayName(cell: Day): string {
    const ymd = parseIso(cell.iso)!;
    const months = this.monthNames();
    const full = this.weekdayNamesFull();
    if (months?.length === 12 || full?.length === 7) {
      const weekday = this.names(full, 'long')[dateOf(ymd).getDay()];
      const month =
        months?.length === 12
          ? months[ymd.m]
          : new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(dateOf(ymd));
      return `${weekday}, ${month} ${ymd.d}, ${ymd.y}`;
    }
    return this.dayFormat().format(dateOf(ymd));
  }

  /** A month back or on, the keyboard's day kept (cut to the month's end). */
  shiftMonth(by: number): void {
    this.moveTo(this.monthOff(this.at(), by));
  }

  /** Give the keyboard's day the focus, once it is drawn. */
  focusDay(): void {
    afterNextRender(
      () =>
        this.host
          .querySelector<HTMLElement>(`.naif-calendar__day[data-iso="${this.cursor()}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  protected choose(iso: string): void {
    this.focused.set(iso);
    this.picked.emit(iso);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.target instanceof HTMLElement) || !event.target.matches('.naif-calendar__day'))
      return;
    const at = this.at();
    const days = (n: number): Ymd => {
      const d = new Date(at.y, at.m, at.d + n);
      return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
    };
    const offset = (dateOf(at).getDay() - this.start() + 7) % 7;
    let next: Ymd | null = null;
    switch (event.key) {
      case 'ArrowLeft':
        next = days(-1);
        break;
      case 'ArrowRight':
        next = days(1);
        break;
      case 'ArrowUp':
        next = days(-7);
        break;
      case 'ArrowDown':
        next = days(7);
        break;
      case 'Home':
        next = days(-offset);
        break;
      case 'End':
        next = days(6 - offset);
        break;
      case 'PageUp':
        next = this.monthOff(at, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = this.monthOff(at, event.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.choose(this.cursor());
        return;
      case 'Escape':
        event.preventDefault();
        // Consumed: a dialog round the picker stays open.
        event.stopPropagation();
        this.dismissed.emit();
        return;
      default:
        return;
    }
    event.preventDefault();
    this.moveTo(next);
    this.focusDay();
  }

  private moveTo(ymd: Ymd): void {
    this.focused.set(isoOf(ymd.y, ymd.m, ymd.d));
  }

  /** The same day `by` months away, cut to that month's last day. */
  private monthOff(at: Ymd, by: number): Ymd {
    const first = new Date(at.y, at.m + by, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return { y: first.getFullYear(), m: first.getMonth(), d: Math.min(at.d, last) };
  }
}

/**
 * The open and close of a picker's panel, a layer below the field's plate
 * (spec §17): placed and put away by `NaifLayer`; a press outside or a
 * scroll of the page puts it away; Esc and a choice give the focus back.
 * Internal to the date pickers.
 */
export class NaifDatePanel {
  private layer: NaifLayer | null = null;
  private shown = false;

  constructor(
    private readonly panel: () => HTMLElement,
    private readonly anchor: () => HTMLElement,
    private readonly back: () => HTMLElement,
    private readonly onClose: () => void,
  ) {}

  get isOpen(): boolean {
    return this.shown;
  }

  open(): void {
    if (this.shown) return;
    const panel = this.panel();
    this.layer ??= new NaifLayer(panel, {
      anchor: () => this.anchor(),
      placement: { side: 'below', align: 'start' },
      dismiss: (reason: NaifDismissReason) =>
        this.close(reason === 'scroll' && panel.contains(panel.ownerDocument.activeElement)),
    });
    this.shown = true;
    this.layer.open();
  }

  close(returnFocus = true): void {
    if (!this.shown) return;
    this.shown = false;
    if (returnFocus) this.back().focus({ preventScroll: true });
    this.layer?.close();
    this.onClose();
  }

  destroy(): void {
    this.layer?.destroy();
  }
}
