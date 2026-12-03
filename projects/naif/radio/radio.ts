import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextGroup = 0;

let nextDescribed = 0;

/**
 * A set of radios that hold one value (spec §8, as revised in
 * docs/naif/naif-kararlar.md, K-8). The group is the `radiogroup`, carries
 * the name and holds the value — `[(value)]`, `[(ngModel)]` or a form
 * control; each `naif-radio` inside it is one choice.
 *
 *   <naif-radio-group label="Migration" [(value)]="migration">
 *     <naif-radio value="live">Live migration</naif-radio>
 *     <naif-radio value="quick">Quick migration</naif-radio>
 *   </naif-radio-group>
 *
 * The radios are native and share one `name`, so the arrow keys move and
 * choose as the platform does, and Tab stops once.
 *
 * A value keeps its type: `<naif-radio [value]="2">` gives the form the
 * number 2, `value="2"` the string "2" (review R-38). A value is matched
 * with `===`, never through `String()`.
 */
@Component({
  selector: 'naif-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifRadioGroup), multi: true },
  ],
  template: '<ng-content />',
  host: {
    class: 'naif-radio-group',
    role: 'radiogroup',
    '[attr.aria-label]': 'label() || ariaLabel()',
  },
  styles: [
    `
      .naif-radio-group {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
    `,
  ],
})
export class NaifRadioGroup<T = string> implements ControlValueAccessor {
  /** Two-way: `[(value)]`; the chosen radio's value, `null` when none is chosen. */
  readonly value = model<T | null>(null);
  /** The group's accessible name ("Migration"). `aria-label` on the element works too. */
  readonly label = input('');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** The radios' shared `name`; unique unless given. */
  readonly name = input(`naif-radio-group-${nextGroup++}`);
  /** Every radio unavailable, with the native attribute. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly radios = contentChildren<NaifRadio<unknown>>(NaifRadio, { descendants: true });
  private readonly formDisabled = signal(false);
  /**
   * @internal
   * @internal
   */
  readonly off = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: T | null) => void = () => undefined;
  /**
   * @internal
   * @internal
   */
  onTouched: () => void = () => undefined;

  constructor() {
    // 2 and "2" look alike and never match: say which to write.
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const value = this.value();
        const values = this.radios().map((r) => r.value());
        if (value == null || values.some((v) => v === value)) return;
        const near = values.find((v) => String(v) === String(value));
        if (near === undefined) return;
        naifWarn(
          'naif-radio-group',
          `The value ${JSON.stringify(value)} (${typeof value}) matches no radio; a radio's ` +
            `value is ${JSON.stringify(near)} (${typeof near}). Values match by ===: write ` +
            `[value]="${String(value)}" for a number.`,
          `${typeof value}\u0000${String(value)}`,
        );
      });
  }

  /**
   * @internal A radio was chosen.
   * @internal
   */
  choose(value: T): void {
    this.value.set(value);
    this.onChange(value);
  }

  /**
   * @internal Puts every native radio back to the group's value.
   * @internal
   */
  sync(): void {
    for (const radio of this.radios()) radio.sync();
  }

  writeValue(value: unknown): void {
    this.value.set((value ?? null) as T | null);
  }
  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/**
 * One choice in a `naif-radio-group`: a 16px round plate, and on it, when
 * chosen, a 6px dot in the primary ink. Like the checkbox, the radio and its
 * label are one row and one target.
 *
 * `disabledReason` keeps the radio focusable, sets `aria-disabled`, says why
 * in the Naif tooltip, and the choice does not move to it. `data-naif-state="hover|focus"`
 * shows a state for documentation only.
 */
@Component({
  selector: 'naif-radio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<label #row class="naif-radio__row">
      <span class="naif-radio__box">
        <input
          #input
          type="radio"
          class="naif-radio__input"
          [name]="group.name()"
          [value]="nativeValue()"
          [checked]="checked()"
          [disabled]="nativeDisabled()"
          [attr.aria-disabled]="disabledReason() ? 'true' : null"
          [attr.aria-describedby]="describedBy()"
          (click)="guard($event)"
          (change)="pick()"
          (blur)="group.onTouched()"
        />
        <span class="naif-radio__dot" aria-hidden="true"></span>
      </span>
      <span class="naif-radio__label"><ng-content /></span>
    </label>
    @if (description()) {
      <span class="naif-radio__description" [id]="descriptionId">{{ description() }}</span>
    }`,
  host: {
    class: 'naif-radio',
    // Descriptions belong to the input, not to this generic wrapper.
    '[attr.aria-describedby]': 'null',
    '[class.naif-radio--checked]': 'checked()',
    '[class.naif-radio--off]': 'off()',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8): a round plate, and the choice is
         the dot on it. Row, hover and focus as the checkbox. */
      .naif-radio {
        display: inline-flex;
        flex-direction: column;
        vertical-align: middle;
      }
      /* The description: a quiet line under the words, set in from the
         row's edge by the row's padding, the 16px control and the gap,
         so it starts where the words start. Outside the label: it describes
         the choice, it is not part of its name (review R-37). */
      .naif-radio__description {
        padding-block-end: 4px;
        padding-inline: calc(8px + 16px + 8px) 8px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-radio__row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 8px;
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-radio:not(.naif-radio--off) .naif-radio__row:hover,
      .naif-radio[data-naif-state~='hover']:not(.naif-radio--off) .naif-radio__row {
        background: var(--nf-fill-plate);
      }
      .naif-radio__box {
        position: relative;
        flex: none;
        width: 16px;
        height: 16px;
      }
      .naif-radio__input {
        appearance: none;
        display: block;
        width: 100%;
        height: 100%;
        margin: 0;
        border: 0;
        border-radius: 50%;
        background: var(--nf-fill-plate-pressed);
        cursor: inherit;
      }
      /* Keyboard focus is a shadow, not a line (K-10): the soft accent halo
         round the plate; the transparent outline shows only under forced
         colours. */
      .naif-radio__input:focus-visible,
      .naif-radio[data-naif-state~='focus'] .naif-radio__input {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-radio__dot {
        display: none;
        position: absolute;
        top: 5px;
        inset-inline-start: 5px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--nf-text-primary);
        pointer-events: none;
      }
      .naif-radio--checked .naif-radio__dot {
        display: block;
      }
      .naif-radio__label:empty {
        display: none;
      }

      /* unavailable: the quiet plate, dot and label in the disabled ink */
      .naif-radio--off .naif-radio__row {
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-radio--off .naif-radio__input {
        background: var(--nf-fill-plate);
      }
      .naif-radio--off .naif-radio__dot {
        background: var(--nf-text-disabled);
      }

      /* Forced colours: the round plate keeps an edge, the dot draws itself
         in the text colour. */
      @media (forced-colors: active) {
        .naif-radio__input {
          border: 1px solid CanvasText;
        }
        .naif-radio__dot {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-radio--off .naif-radio__input {
          border-color: GrayText;
        }
        .naif-radio--off .naif-radio__row {
          color: GrayText;
        }
        .naif-radio--off .naif-radio__dot {
          background: GrayText;
        }
      }
    `,
  ],
})
export class NaifRadio<T = string> {
  protected readonly group = inject<NaifRadioGroup<T>>(NaifRadioGroup);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  /** What the group's value becomes when this radio is chosen, of its own type. */
  readonly value = input.required<T>();
  /** The native radio's value: the same, as text. */
  protected readonly nativeValue = computed(() => String(this.value()));
  /** Unavailable, with the native attribute. Prefer `disabledReason` for permissions. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unavailable and why: stays focusable, says so. */
  readonly disabledReason = input('');
  /** A quiet line under the words: what the choice does. Said after its name. */
  readonly description = input('');
  /** Descriptions of the page's own, written or bound; they reach the native control. */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  protected readonly descriptionId = `naif-radio-${nextDescribed++}-description`;
  private readonly row = viewChild<ElementRef<HTMLElement>>('row');
  /** The reason is said in the Naif tooltip of the whole row (spec §17). */
  protected readonly tipId = injectNaifTooltip(
    () => this.row()?.nativeElement,
    () => this.disabledReason(),
    1,
  );
  /** The page's descriptions, the description line, then why it is unavailable. */
  protected readonly describedBy = computed(
    () =>
      [
        this.ownDescribedBy(),
        this.description() ? this.descriptionId : '',
        this.disabledReason() ? this.tipId : '',
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  protected readonly checked = computed(() => this.group.value() === this.value());
  protected readonly off = computed(
    () => this.group.off() || this.disabled() || !!this.disabledReason(),
  );
  protected readonly nativeDisabled = computed(
    () => (this.group.off() || this.disabled()) && !this.disabledReason(),
  );

  /**
   * A radio that says it cannot be chosen is not: the click is cancelled
   * before it lands, and the group's radios are put back at once (not every
   * engine restores the previously checked radio on a cancelled click).
   */
  protected guard(event: Event): void {
    if (!this.off()) return;
    event.preventDefault();
    this.group.sync();
  }

  protected pick(): void {
    if (this.off()) {
      this.group.sync();
      return;
    }
    this.group.choose(this.value());
  }

  /**
   * @internal
   * @internal
   */
  sync(): void {
    this.input().nativeElement.checked = this.checked();
  }
}
