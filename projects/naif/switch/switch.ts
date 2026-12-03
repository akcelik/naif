import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextDescribed = 0;

/**
 * A switch (spec §8, as revised in docs/naif/naif-kararlar.md, K-8): a
 * setting that takes effect at once. A 30 × 16 track — a plate — and on it a
 * 10px square knob: quiet ink at the start when off; the accent at the end,
 * on the accent plate, when on. The knob changes place at once; nothing
 * slides.
 *
 *   <naif-switch [(checked)]="liveMigrate">Live migrate on maintenance</naif-switch>
 *
 * Native first: `<input type="checkbox" role="switch">`, so Space, the label
 * click and the form all work, with `aria-checked` following the state.
 * `disabledReason` keeps it focusable, sets `aria-disabled` and says why;
 * plain `disabled` uses the native attribute. `data-naif-state="hover|focus"`
 * shows a state for documentation only.
 */
@Component({
  selector: 'naif-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifSwitch), multi: true },
  ],
  template: `<label #row class="naif-switch__row">
      <span class="naif-switch__track">
        <input
          type="checkbox"
          role="switch"
          class="naif-switch__input"
          [checked]="checked()"
          [disabled]="nativeDisabled()"
          [attr.aria-checked]="checked() ? 'true' : 'false'"
          [attr.aria-disabled]="disabledReason() ? 'true' : null"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-describedby]="describedBy()"
          (click)="guard($event)"
          (change)="toggle($event)"
          (blur)="onTouched()"
        />
        <span class="naif-switch__knob" aria-hidden="true"></span>
      </span>
      <span class="naif-switch__label"><ng-content /></span>
    </label>
    @if (description()) {
      <span class="naif-switch__description" [id]="descriptionId">{{ description() }}</span>
    }`,
  host: {
    class: 'naif-switch',
    // Descriptions belong to the input, not to this generic wrapper.
    '[attr.aria-describedby]': 'null',
    '[class.naif-switch--checked]': 'checked()',
    '[class.naif-switch--off]': 'off()',
    '[attr.aria-label]': 'null',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8): the track is a plate, the knob a
         square mark on it. Row, hover and focus as the checkbox. */
      .naif-switch {
        display: inline-flex;
        flex-direction: column;
        vertical-align: middle;
      }
      /* The description: a quiet line under the words, set in from the
         row's edge by the row's padding, the 30px control and the gap,
         so it starts where the words start. Outside the label: it describes
         the choice, it is not part of its name (review R-37). */
      .naif-switch__description {
        padding-block-end: 4px;
        padding-inline: calc(8px + 30px + 8px) 8px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-switch__row {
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
      .naif-switch:not(.naif-switch--off) .naif-switch__row:hover,
      .naif-switch[data-naif-state~='hover']:not(.naif-switch--off) .naif-switch__row {
        background: var(--nf-fill-plate);
      }
      .naif-switch__track {
        position: relative;
        flex: none;
        width: 30px;
        height: 16px;
      }
      .naif-switch__input {
        appearance: none;
        display: block;
        width: 100%;
        height: 100%;
        margin: 0;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate-pressed);
        cursor: inherit;
      }
      /* Keyboard focus is a shadow, not a line (K-10): the soft accent halo
         round the plate; the transparent outline shows only under forced
         colours. */
      .naif-switch__input:focus-visible,
      .naif-switch[data-naif-state~='focus'] .naif-switch__input {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* The knob: 3px in from the start when off, 3px in from the end when
         on (30 − 3 − 10 = 17). Logical, so it follows the writing direction. */
      .naif-switch__knob {
        position: absolute;
        top: 3px;
        inset-inline-start: 3px;
        width: 10px;
        height: 10px;
        background: var(--nf-text-tertiary);
        pointer-events: none;
      }
      .naif-switch--checked .naif-switch__input {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-switch--checked .naif-switch__knob {
        inset-inline-start: 17px;
        background: var(--nf-accent);
      }
      .naif-switch__label:empty {
        display: none;
      }

      /* unavailable: the quiet plate, knob and label in the disabled ink; the
         knob's place still tells on from off */
      .naif-switch--off .naif-switch__row {
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-switch--off .naif-switch__input {
        background: var(--nf-fill-plate);
      }
      .naif-switch--off .naif-switch__knob {
        background: var(--nf-text-disabled);
      }

      /* Forced colours: the track keeps an edge; the knob draws itself — in
         the text colour when off, the highlight when on. */
      @media (forced-colors: active) {
        .naif-switch__input {
          border: 1px solid CanvasText;
        }
        .naif-switch__knob {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-switch--checked .naif-switch__knob {
          background: Highlight;
        }
        .naif-switch--off .naif-switch__input {
          border-color: GrayText;
        }
        .naif-switch--off .naif-switch__row {
          color: GrayText;
        }
        .naif-switch--off .naif-switch__knob {
          background: GrayText;
        }
      }
    `,
  ],
})
export class NaifSwitch implements ControlValueAccessor {
  /** Two-way: `[(checked)]`. Forms write it through the value accessor. */
  readonly checked = model(false);
  /** Unavailable, with the native attribute. Prefer `disabledReason` for permissions. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unavailable and why ("Requires Compute Operator role"): stays focusable, says so. */
  readonly disabledReason = input('');
  /** A quiet line under the words: what the choice does. Said after its name. */
  readonly description = input('');
  /** Descriptions of the page's own, written or bound; they reach the native control. */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  protected readonly descriptionId = `naif-switch-${nextDescribed++}-description`;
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
  /** The name when there is no visible label. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  private readonly formDisabled = signal(false);
  protected readonly off = computed(
    () => this.disabled() || this.formDisabled() || !!this.disabledReason(),
  );
  protected readonly nativeDisabled = computed(
    () => (this.disabled() || this.formDisabled()) && !this.disabledReason(),
  );

  private onChange: (value: boolean) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /** A switch that says it cannot change does not: the click is cancelled before it toggles. */
  protected guard(event: Event): void {
    if (this.off()) event.preventDefault();
  }

  protected toggle(event: Event): void {
    const box = event.target as HTMLInputElement;
    if (this.off()) {
      box.checked = this.checked();
      return;
    }
    this.checked.set(box.checked);
    this.onChange(box.checked);
  }

  writeValue(value: unknown): void {
    this.checked.set(!!value);
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
