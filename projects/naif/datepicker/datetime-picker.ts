import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import { NaifCalendar, NaifDatePanel, naifDpPad as pad, parseIso, todayIso } from './calendar';
import { PICKER_PANEL_STYLES } from './datepicker';

let next = 0;

/**
 * A date and a time on one plate (UIStruct `strct-datetime-picker`,
 * decision K-51): the date picker's input and calendar, then the hour and
 * the minute, two native lists. The value is a local ISO date-time,
 * `yyyy-mm-ddTHH:mm` ('' until a day is chosen) — the user's clock.
 *
 *   <naif-field label="Run the backup at">
 *     <naif-datetime-picker [(ngModel)]="at" [minuteStep]="15" />
 *   </naif-field>
 *
 * A time chosen before a day keeps the value empty until the day comes.
 * The calendar's keys are the date picker's. The time reads left to right
 * in every language (§9).
 *
 * `disabled` with a `disabledReason` keeps the date's input and the calendar
 * button focusable and `aria-disabled`, says why in the Naif tooltip and does
 * not open; the hour and the minute, after them, are natively disabled.
 * `disabled` alone, and a form's, use the native attribute throughout (review
 * R-37). A reason without `disabled` says nothing (K-64).
 */
@Component({
  selector: 'naif-datetime-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifCalendar],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifDatetimePicker) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifDatetimePicker), multi: true },
  ],
  template: `<input
      #input
      type="text"
      readonly
      class="naif-input naif-datepicker__input"
      aria-haspopup="dialog"
      [attr.id]="id() || null"
      [attr.aria-describedby]="inputDescribedBy()"
      [attr.aria-disabled]="reason() ? 'true' : null"
      [attr.aria-invalid]="field?.invalid() ? 'true' : null"
      [attr.aria-required]="field?.required() ? 'true' : null"
      [value]="display()"
      [placeholder]="placeholder() ?? words.selectDate"
      [disabled]="nativeOff()"
      (click)="toggle()"
      (keydown)="onInputKeydown($event)"
    />
    <button
      naif-button
      class="naif-datepicker__open"
      variant="flat"
      iconOnly
      icon="calendar"
      aria-haspopup="dialog"
      [size]="field?.shownSize() === 'lg' ? 'md' : 'sm'"
      [attr.aria-label]="openLabel() || words.openCalendar"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      [disabled]="isDisabled()"
      [disabledReason]="disabledReason()"
      (click)="toggle()"
    ></button>
    <span class="naif-datetime-picker__time" dir="ltr">
      <select
        class="naif-datetime-picker__part"
        [attr.aria-label]="hourLabel() || words.hour"
        [disabled]="isDisabled()"
        (change)="onHour($event)"
      >
        @for (h of hours; track h) {
          <option [value]="h" [selected]="h === hour()">{{ h }}</option>
        }
      </select>
      <span class="naif-datetime-picker__colon" aria-hidden="true">:</span>
      <select
        class="naif-datetime-picker__part"
        [attr.aria-label]="minuteLabel() || words.minute"
        [disabled]="isDisabled()"
        (change)="onMinute($event)"
      >
        @for (m of minutes(); track m) {
          <option [value]="m" [selected]="m === minute()">{{ m }}</option>
        }
      </select>
    </span>
    <div
      #panel
      class="naif-layer naif-datepicker__panel"
      role="dialog"
      [id]="panelId"
      [attr.aria-labelledby]="titleId"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
    >
      <naif-calendar
        [titleId]="titleId"
        [value]="date()"
        [(focused)]="focused"
        [monthNames]="monthNames()"
        [weekdayNames]="weekdayNames()"
        [weekdayNamesFull]="weekdayNamesFull()"
        [weekStart]="weekStart()"
        [prevMonthLabel]="prevMonthLabel()"
        [nextMonthLabel]="nextMonthLabel()"
        [showKeys]="inline()"
        (picked)="pickDate($event)"
        (dismissed)="close()"
      />
    </div>`,
  host: {
    class: 'naif-datetime-picker',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    PICKER_PANEL_STYLES,
    `
      .naif-datetime-picker {
        display: contents;
      }
      /* The time: two lists on the plate, felt as its parts — a step deeper
         under the pointer, the accent's tint a step deeper where the keys
         are (K-8). No edge, no chevron. */
      .naif-datetime-picker__time {
        display: inline-flex;
        flex: none;
        align-self: stretch;
        align-items: center;
        font-family: var(--nf-font-mono);
      }
      .naif-datetime-picker__part {
        align-self: stretch;
        margin: 4px 0;
        padding: 0 4px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        appearance: none;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-datetime-picker__part:hover:not(:disabled) {
        background: var(--nf-fill-plate-pressed);
      }
      .naif-datetime-picker__part:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-datetime-picker__part:focus-visible {
        background: var(--nf-fill-accent-plate-pressed);
      }
      .naif-datetime-picker__part:disabled {
        cursor: default;
        opacity: 1;
      }
      .naif-datetime-picker__part option {
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-datetime-picker__colon {
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      @media (forced-colors: active) {
        .naif-datetime-picker__part:focus-visible {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifDatetimePicker extends NaifFieldControl implements ControlValueAccessor {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-datetime-picker-${next++}`;
  protected readonly panelId = `${this.uid}-panel`;
  protected readonly titleId = `${this.uid}-title`;

  /** @internal */
  readonly kind = 'input' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /**
   * The plate's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /**
   * The date's words while no day is chosen; unset: the words' ("Select a
   * date"); `''`: none, as UIStruct drew.
   */
  readonly placeholder = input<string>();
  /** The minute list's step: 1 every minute, 15 a quarter. */
  readonly minuteStep = input(1);
  /** The calendar's names and first day, as on the date picker. */
  readonly monthNames = input<readonly string[] | null>(null);
  readonly weekdayNames = input<readonly string[] | null>(null);
  readonly weekdayNamesFull = input<readonly string[] | null>(null);
  readonly weekStart = input<number | null>(null);
  readonly prevMonthLabel = input('');
  readonly nextMonthLabel = input('');
  /** The calendar button's name; empty: the words'. */
  readonly openLabel = input('');
  /** The two lists' names; empty: the words' ("Hour", "Minute"). */
  readonly hourLabel = input('');
  readonly minuteLabel = input('');
  /** Unavailable, natively, the time too. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Backup Admin role"), said while
   * `disabled`: the date's input and the calendar button stay focusable and
   * `aria-disabled`, the Naif tooltip says why, the calendar does not open
   * (review R-37). A reason alone never disables (K-64).
   */
  readonly disabledReason = input('');
  /** Draw the calendar open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The value, `yyyy-mm-ddTHH:mm`; '' until a day is chosen. */
  readonly value = signal('');
  /** The day, `yyyy-mm-dd`. */
  protected readonly date = signal('');
  /** The hour and the minute, two digits. */
  protected readonly hour = signal('00');
  protected readonly minute = signal('00');
  private readonly opened = signal(false);
  /** The calendar is open. */
  readonly open = this.opened.asReadonly();
  protected readonly focused = signal('');
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  /** Plain `disabled`, or a form's: the native attribute. A reason keeps the focus. */
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  protected readonly expanded = computed(() => this.inline() || this.opened());

  protected readonly hours = Array.from({ length: 24 }, (_, h) => pad(h));
  /** The minutes at the step; a value off the step stays choosable. */
  protected readonly minutes = computed(() => {
    const step = Math.max(1, Math.min(60, Math.trunc(this.minuteStep()) || 1));
    const out: string[] = [];
    for (let m = 0; m < 60; m += step) out.push(pad(m));
    if (!out.includes(this.minute())) out.push(this.minute());
    return out.sort();
  });

  protected readonly display = computed(() => {
    const ymd = parseIso(this.date());
    if (!ymd) return '';
    const names = this.monthNames();
    if (names?.length === 12) return `${names[ymd.m].slice(0, 3)} ${ymd.d}, ${ymd.y}`;
    return new Intl.DateTimeFormat(this.locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ymd.y, ymd.m, ymd.d, 12));
  });

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  /** The reason is said in the Naif tooltip of the input; the button says it in its own. */
  private readonly tipId = injectNaifTooltip(
    () => this.input().nativeElement,
    () => this.reason(),
    1,
  );
  protected readonly inputDescribedBy = computed(
    () => [this.describedBy(), this.reason() ? this.tipId : ''].filter(Boolean).join(' ') || null,
  );
  private readonly panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly calendar = viewChild.required(NaifCalendar);
  private readonly panel = new NaifDatePanel(
    () => this.panelRef().nativeElement,
    () => this.host.closest<HTMLElement>('.naif-field__plate') ?? this.input().nativeElement,
    () => this.input().nativeElement,
    () => this.opened.set(false),
  );

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /**
   * The date's input: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.panel.destroy());
  }

  /** Open the calendar, or put it away. */
  toggle(): void {
    if (this.isDisabled() || this.inline()) return;
    if (this.opened()) this.close();
    else {
      this.focused.set(this.date() || todayIso());
      this.opened.set(true);
      this.panel.open();
      this.calendar().focusDay();
    }
  }

  /** Put the calendar away; `returnFocus` gives the focus back to the input. */
  close(returnFocus = true): void {
    this.panel.close(returnFocus);
  }

  /** A day chosen in the calendar. */
  protected pickDate(iso: string): void {
    this.date.set(iso);
    this.close();
    this.commit();
  }

  protected onHour(event: Event): void {
    this.hour.set((event.target as HTMLSelectElement).value);
    this.commit();
  }

  protected onMinute(event: Event): void {
    this.minute.set((event.target as HTMLSelectElement).value);
    this.commit();
  }

  /** The day and the time made one value, and told to the form. */
  private commit(): void {
    const day = this.date();
    const value = day ? `${day}T${this.hour()}:${this.minute()}` : '';
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (event.key === 'Escape' && this.opened()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (this.opened()) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.toggle();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    this.onTouched();
    if (to) this.close(false);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    const text = value ?? '';
    const [day, time] = text.split('T');
    const ymd = parseIso(day);
    this.date.set(ymd ? day : '');
    this.focused.set(ymd ? day : '');
    const [h, m] = (time ?? '').split(':');
    if (/^\d{1,2}$/.test(h ?? '') && +h < 24) this.hour.set(pad(+h));
    if (/^\d{1,2}$/.test(m ?? '') && +m < 60) this.minute.set(pad(+m));
    this.value.set(ymd ? `${day}T${this.hour()}:${this.minute()}` : '');
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
