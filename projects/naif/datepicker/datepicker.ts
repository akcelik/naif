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
import { NaifCalendar, NaifDatePanel, parseIso, todayIso } from './calendar';

let next = 0;

/** The panel's look, shared by the date pickers: a layer under the plate's start. */
export const PICKER_PANEL_STYLES = `
  .naif-datepicker__panel.naif-layer--inline {
    position: absolute;
    top: calc(100% + var(--nf-overlay-offset));
    inset-inline-start: 0;
  }
`;

/**
 * A date on a field's plate (UIStruct `strct-datepicker`, decision K-51).
 * The value is an ISO date, `yyyy-mm-dd` ('' for none); the plate shows it
 * in the app's language ("Mar 4, 2026"), Intl's words.
 *
 *   <naif-field label="Maintenance window starts">
 *     <naif-datepicker [(ngModel)]="day" />
 *   </naif-field>
 *
 * The input is read-only: a press on it, ↓, Enter or Space opens the
 * calendar, as does the calendar button after it. The calendar is a layer
 * under the plate — a non-modal `dialog` named by its month, holding the
 * ARIA grid (see the keys there); the keyboard's day takes the focus, a
 * choice or Esc gives it back to the input. A press outside or a scroll of
 * the page puts it away.
 *
 * `disabled` with a `disabledReason` keeps the input and the calendar button
 * focusable and `aria-disabled`, says why in the Naif tooltip and does not
 * open; `disabled` alone, and a form's, use the native attribute (review R-37).
 * A reason without `disabled` says nothing (K-64).
 *
 * `inline` draws the calendar open in place, with no layer — for
 * documentation and tests.
 */
@Component({
  selector: 'naif-datepicker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifCalendar],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifDatepicker) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifDatepicker), multi: true },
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
        [value]="value()"
        [(focused)]="focused"
        [monthNames]="monthNames()"
        [weekdayNames]="weekdayNames()"
        [weekdayNamesFull]="weekdayNamesFull()"
        [weekStart]="weekStart()"
        [prevMonthLabel]="prevMonthLabel()"
        [nextMonthLabel]="nextMonthLabel()"
        [showKeys]="inline()"
        (picked)="pick($event)"
        (dismissed)="close()"
      />
    </div>`,
  host: {
    class: 'naif-datepicker',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    PICKER_PANEL_STYLES,
    `
      /* The host gives way: the input and the calendar button are the
         plate's own row, as an input and its unit are. */
      .naif-datepicker {
        display: contents;
      }
      .naif-datepicker__input {
        cursor: pointer;
      }
      .naif-datepicker__input:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      .naif-datepicker__open.naif-button {
        flex: none;
        margin-inline-end: -6px;
      }
    `,
  ],
})
export class NaifDatepicker extends NaifFieldControl implements ControlValueAccessor {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-datepicker-${next++}`;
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
   * The plate's words while no day is chosen; unset: the words' ("Select a
   * date"); `''`: none, as UIStruct drew.
   */
  readonly placeholder = input<string>();
  /** Month names, January first; empty: Intl's in the app's language. */
  readonly monthNames = input<readonly string[] | null>(null);
  /** Short weekday names for the columns, Sunday first; empty: Intl's. */
  readonly weekdayNames = input<readonly string[] | null>(null);
  /** Full weekday names, Sunday first, for the days' names; empty: Intl's. */
  readonly weekdayNamesFull = input<readonly string[] | null>(null);
  /** The week's first day, 0 Sunday … 6 Saturday; null: the language's. */
  readonly weekStart = input<number | null>(null);
  /** The month buttons' names; empty: the words'. */
  readonly prevMonthLabel = input('');
  readonly nextMonthLabel = input('');
  /** The calendar button's name; empty: the words' ("Open calendar"). */
  readonly openLabel = input('');
  /** Unavailable, natively: the input and the button. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Maintenance Admin role"), said while
   * `disabled`: the input and the calendar button stay focusable and
   * `aria-disabled`, the Naif tooltip says why, the calendar does not open
   * (review R-37). A reason alone never disables (K-64).
   */
  readonly disabledReason = input('');
  /** Draw the calendar open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The chosen day, `yyyy-mm-dd`; '' for none. */
  readonly value = signal('');
  private readonly opened = signal(false);
  /** The calendar is open. */
  readonly open = this.opened.asReadonly();
  /** The keyboard's day in the calendar. */
  protected readonly focused = signal('');
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  /** Plain `disabled`, or a form's: the native attribute. A reason keeps the focus. */
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  protected readonly expanded = computed(() => this.inline() || this.opened());

  protected readonly display = computed(() => {
    const ymd = parseIso(this.value());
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
   * The input: the field's label is for it and its plate focuses it.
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
    else this.show();
  }

  /** Put the calendar away; `returnFocus` gives the focus back to the input. */
  close(returnFocus = true): void {
    this.panel.close(returnFocus);
  }

  /** A month back or on in the calendar. */
  shiftMonth(delta: number): void {
    this.calendar().shiftMonth(delta);
  }

  /** Choose a day, as a press in the calendar does: set the value and close. */
  pick(iso: string): void {
    if (!parseIso(iso)) return;
    this.value.set(iso);
    this.focused.set(iso);
    this.onChange(iso);
    this.onTouched();
    this.close();
  }

  private show(): void {
    this.focused.set(this.value() || todayIso());
    this.opened.set(true);
    this.panel.open();
    this.calendar().focusDay();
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
    // Focus gone to another control: close. Gone nowhere — a press on the
    // page, which the layer handles — the calendar stays as it is.
    if (to) this.close(false);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    const iso = parseIso(value) ? (value as string) : '';
    this.value.set(iso);
    this.focused.set(iso);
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
