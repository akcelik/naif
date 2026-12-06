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
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** The star of Naif's icon set, on its 16 grid. */
const STAR = 'M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z';

/**
 * Stars to rate with (UIStruct `strct-rating`, decision K-56). The value is
 * the count chosen, 0 to `max`; a press on the chosen star clears it to 0.
 *
 *   <naif-field label="How useful was this runbook?">
 *     <naif-rating [formControl]="score" />
 *   </naif-field>
 *   <naif-rating readonly ariaLabel="Driver quality" [ngModel]="4" />
 *
 * A radio group of star buttons with one tab stop, on the chosen star (or
 * the first): the arrows move along the stars, Home and End go to the
 * ends, Enter, Space and a press choose. The stars run in the page's
 * direction, as a meter fills.
 *
 * Stars, not plates: a star is the line of the icon set's `star`, a chosen
 * one (and those under the pointer) the accent's line on its pale plate,
 * the others the quiet ink. Read only, the chosen ones are ink; the
 * field's error turns them critical.
 */
@Component({
  selector: 'naif-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifRating) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifRating), multi: true },
  ],
  template: `<!-- A radiogroup: the arrows' keydown bubbles up from the focused star. -->
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
    <div
      class="naif-rating__stars"
      role="radiogroup"
      [attr.id]="id() || null"
      [attr.aria-label]="groupLabel()"
      [attr.aria-readonly]="readonly() || null"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="field?.error() ? 'true' : null"
      (keydown)="onKeydown($event)"
      (pointerleave)="hover.set(0)"
    >
      @for (star of stars(); track star) {
        <button
          #star
          type="button"
          role="radio"
          class="naif-rating__star"
          [class.naif-rating__star--on]="star <= (hover() || value())"
          [attr.tabindex]="star === stop() ? 0 : -1"
          [attr.aria-checked]="star === value()"
          [attr.aria-label]="starLabel(star)"
          [disabled]="isDisabled()"
          (pointerenter)="enter(star)"
          (click)="pick(star)"
          (blur)="onTouched()"
        >
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            [style.width.px]="size()"
            [style.height.px]="size()"
          >
            <path [attr.d]="path" />
          </svg>
        </button>
      }
    </div>`,
  host: {
    class: 'naif-rating',
    '[class.naif-rating--readonly]': 'readonly()',
    '[class.naif-rating--off]': 'isDisabled()',
  },
  styles: [
    `
      .naif-rating {
        display: inline-flex;
      }
      .naif-rating__stars {
        display: inline-flex;
        gap: 2px;
      }
      .naif-rating__star {
        display: inline-flex;
        margin: 0;
        padding: 3px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-tertiary);
        cursor: pointer;
      }
      .naif-rating__star svg {
        display: block;
        overflow: visible;
      }
      .naif-rating__star path {
        fill: none;
        stroke: currentColor;
        stroke-width: var(--nf-icon-stroke-ui);
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      /* Chosen, or under the pointer: the accent's line on its pale plate. */
      .naif-rating__star--on {
        color: var(--nf-accent);
      }
      .naif-rating__star--on path {
        fill: var(--nf-fill-accent-plate-hover);
      }
      .naif-rating__star:hover,
      :is(.naif-field, .naif-rating)[data-naif-state~='hover'] .naif-rating__star--on {
        color: var(--nf-accent-hover);
      }
      :is(.naif-field, .naif-rating)[data-naif-state~='focus'] .naif-rating__star[tabindex='0'] {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      /* Read only: a value shown, not asked for — ink, no pointer. */
      .naif-rating--readonly .naif-rating__star {
        cursor: default;
      }
      .naif-rating--readonly .naif-rating__star--on,
      .naif-rating--readonly .naif-rating__star:hover {
        color: var(--nf-text-secondary);
      }
      .naif-rating--readonly .naif-rating__star--on path {
        fill: var(--nf-fill-plate-pressed);
      }
      .naif-rating--readonly .naif-rating__star:not(.naif-rating__star--on):hover {
        color: var(--nf-text-tertiary);
      }
      /* The field's error: the critical line and its pale plate. */
      .naif-field--error .naif-rating__star,
      .naif-field--error .naif-rating__star:hover {
        color: var(--nf-status-critical);
      }
      .naif-field--error .naif-rating__star--on path {
        fill: var(--nf-fill-critical-quiet);
      }
      .naif-rating--off .naif-rating__star,
      .naif-rating--off .naif-rating__star:hover {
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-rating--off .naif-rating__star--on path {
        fill: var(--nf-fill-plate-hover);
      }
      @media (forced-colors: active) {
        .naif-rating__star {
          forced-color-adjust: none;
          color: CanvasText;
        }
        .naif-rating__star--on,
        .naif-rating__star:hover {
          color: Highlight;
        }
        .naif-rating__star--on path {
          fill: Highlight;
        }
        .naif-rating--off .naif-rating__star {
          color: GrayText;
        }
        .naif-rating--off .naif-rating__star--on path {
          fill: GrayText;
        }
      }
    `,
  ],
})
export class NaifRating extends NaifFieldControl implements ControlValueAccessor {
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('star');
  private readonly words = inject(NAIF_TEXT);
  private readonly count = new Intl.NumberFormat(inject(LOCALE_ID));
  protected readonly path = STAR;

  /** @internal */
  readonly kind = 'input' as const;
  /** @internal */
  override readonly ownsPlate = true;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** How many stars. */
  readonly max = input(5);
  /** A star's width and height, in px. */
  readonly size = input(18);
  /** A value shown, not asked for: the stars stay reachable, so the value is read. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** The group's name where no field names it; empty: the words' ("Rating"). */
  readonly ariaLabel = input('');

  /** @internal Outside a field, its ariaLabel names it. */
  protected override standsAlone(): boolean {
    return !!this.ariaLabel();
  }
  /** Each star's name, from its place and the count; null: the words' ("3 of 5"). */
  readonly starAriaLabel = input<((star: number, max: number) => string) | null>(null);
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The stars chosen, 0 to `max`. */
  readonly value = signal(0);
  /** The star under the pointer; 0 for none. */
  protected readonly hover = signal(0);
  private readonly formsDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());

  protected readonly stars = computed(() =>
    Array.from({ length: Math.max(0, Math.floor(this.max())) }, (_, i) => i + 1),
  );
  /** The one tab stop: the chosen star, else the first. */
  protected readonly stop = computed(() => (this.value() > 0 ? this.value() : 1));
  protected readonly groupLabel = computed(
    () => this.ariaLabel() || this.field?.label() || this.words.rating,
  );

  /**
   * The star with the tab stop: a press on the field's plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    const at = this.buttons()[this.stop() - 1] ?? this.buttons()[0];
    return at?.nativeElement ?? (this.host as NaifFieldElement);
  }

  private onChange: (value: number) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected starLabel(star: number): string {
    const own = this.starAriaLabel();
    return own
      ? own(star, this.max())
      : this.words.ratingStar(this.count.format(star), this.count.format(this.max()));
  }

  protected enter(star: number): void {
    if (!this.readonly() && !this.isDisabled()) this.hover.set(star);
  }

  /** Choose `star`; the chosen one again clears to 0. */
  protected pick(star: number): void {
    if (this.readonly() || this.isDisabled()) return;
    const next = this.value() === star ? 0 : star;
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  /** The arrows, Home and End move the focus along the stars (radio group). */
  protected onKeydown(event: KeyboardEvent): void {
    const buttons = this.buttons().map((b) => b.nativeElement);
    if (!buttons.length) return;
    const rtl = getComputedStyle(buttons[0]).direction === 'rtl';
    const forward = ['ArrowDown', rtl ? 'ArrowLeft' : 'ArrowRight'];
    const backward = ['ArrowUp', rtl ? 'ArrowRight' : 'ArrowLeft'];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else if (forward.includes(event.key)) next = at < 0 ? 0 : (at + 1) % buttons.length;
    else if (backward.includes(event.key))
      next = at < 0 ? buttons.length - 1 : (at - 1 + buttons.length) % buttons.length;
    else return;
    event.preventDefault();
    buttons[next].focus();
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: number | null): void {
    if (this.lifetime.destroyed) return;
    const n = Math.round(Number(value) || 0);
    this.value.set(Math.max(0, Math.min(this.max(), n)));
  }
  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
