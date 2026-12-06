import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { NaifControlDescription } from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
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
 *   <naif-toggle [(checked)]="liveMigrate">Live migrate on maintenance</naif-toggle>
 *
 * Native first: `<input type="checkbox" role="switch">`, so Space, the label
 * click and the form all work, with `aria-checked` following the state.
 * `disabled` with a `disabledReason` keeps it focusable, sets `aria-disabled`
 * and says why; `disabled` alone uses the native attribute. A reason without
 * `disabled` says nothing (K-64). `data-naif-state="hover|focus"`
 * shows a state for documentation only.
 */
@Component({
  selector: 'naif-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifToggle), multi: true },
  ],
  template: `<label #row class="naif-toggle__row">
      <span class="naif-toggle__track">
        <input
          type="checkbox"
          role="switch"
          class="naif-toggle__input"
          [checked]="checked()"
          [disabled]="nativeDisabled()"
          [attr.aria-checked]="checked() ? 'true' : 'false'"
          [attr.aria-disabled]="reason() ? 'true' : null"
          [attr.aria-label]="shownAriaLabel()"
          [attr.aria-labelledby]="labelledBy()"
          [attr.aria-describedby]="describedBy()"
          (click)="guard($event)"
          (change)="onToggle($event)"
          (blur)="onTouched()"
        />
        <span class="naif-toggle__knob" aria-hidden="true"></span>
      </span>
      <span class="naif-toggle__label" [id]="wordsId"><ng-content /></span>
    </label>
    @if (description()) {
      <span class="naif-toggle__description" [id]="descriptionId">{{ description() }}</span>
    }
    @if (projected()) {
      <span class="naif-toggle__description" [id]="projectedId"
        ><ng-content select="[naifControlDescription]"
      /></span>
    }`,
  host: {
    class: 'naif-toggle',
    // Descriptions belong to the input, not to this generic wrapper.
    '[attr.aria-describedby]': 'null',
    '[class.naif-toggle--checked]': 'checked()',
    '[class.naif-toggle--off]': 'off()',
    '[attr.aria-label]': 'null',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8): the track is a plate, the knob a
         square mark on it. Row, hover and focus as the checkbox. */
      .naif-toggle {
        display: inline-flex;
        flex-direction: column;
        vertical-align: middle;
      }
      /* The description: a quiet line under the words, set in from the
         row's edge by the row's padding, the 30px control and the gap,
         so it starts where the words start. Outside the label: it describes
         the choice, it is not part of its name (review R-37). */
      .naif-toggle__description {
        padding-block-end: 4px;
        padding-inline: calc(8px + 30px + 8px) 8px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-toggle__row {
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
      .naif-toggle:not(.naif-toggle--off) .naif-toggle__row:hover,
      .naif-toggle[data-naif-state~='hover']:not(.naif-toggle--off) .naif-toggle__row {
        background: var(--nf-fill-plate);
      }
      .naif-toggle__track {
        position: relative;
        flex: none;
        width: 30px;
        height: 16px;
      }
      .naif-toggle__input {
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
      .naif-toggle__input:focus-visible,
      .naif-toggle[data-naif-state~='focus'] .naif-toggle__input {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* The knob: 3px in from the start when off, 3px in from the end when
         on (30 − 3 − 10 = 17). Logical, so it follows the writing direction. */
      .naif-toggle__knob {
        position: absolute;
        top: 3px;
        inset-inline-start: 3px;
        width: 10px;
        height: 10px;
        background: var(--nf-text-tertiary);
        pointer-events: none;
      }
      .naif-toggle--checked .naif-toggle__input {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-toggle--checked .naif-toggle__knob {
        inset-inline-start: 17px;
        background: var(--nf-accent);
      }
      .naif-toggle__label:empty {
        display: none;
      }

      /* unavailable: the quiet plate, knob and label in the disabled ink; the
         knob's place still tells on from off */
      .naif-toggle--off .naif-toggle__row {
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-toggle--off .naif-toggle__input {
        background: var(--nf-fill-plate);
      }
      .naif-toggle--off .naif-toggle__knob {
        background: var(--nf-text-disabled);
      }

      /* Forced colours: the track keeps an edge; the knob draws itself — in
         the text colour when off, the highlight when on. */
      @media (forced-colors: active) {
        .naif-toggle__input {
          border: 1px solid CanvasText;
        }
        .naif-toggle__knob {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-toggle--checked .naif-toggle__knob {
          background: Highlight;
        }
        .naif-toggle--off .naif-toggle__input {
          border-color: GrayText;
        }
        .naif-toggle--off .naif-toggle__row {
          color: GrayText;
        }
        .naif-toggle--off .naif-toggle__knob {
          background: GrayText;
        }
      }
    `,
  ],
})
export class NaifToggle implements ControlValueAccessor {
  /** Two-way: `[(checked)]`. Forms write it through the value accessor. */
  readonly checked = model(false);
  /**
   * Unavailable. Alone it is the native attribute; with a `disabledReason`
   * it stays focusable and says why.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Compute Operator role"), said while
   * `disabled`: it stays focusable and says so. Without `disabled` it says
   * nothing; a reason alone never disables (K-64).
   */
  readonly disabledReason = input('');
  /** A quiet line under the words: what the choice does. Said after its name. */
  readonly description = input('');
  /** Descriptions of the page's own, written or bound; they reach the native control. */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** A description with words of its own markup: `<span naifControlDescription>`. */
  protected readonly projected = contentChild(NaifControlDescription);
  private readonly described = nextDescribed++;
  protected readonly descriptionId = `naif-toggle-${this.described}-description`;
  protected readonly projectedId = `naif-toggle-${this.described}-projected`;
  private readonly row = viewChild<ElementRef<HTMLElement>>('row');
  /** The reason is said in the Naif tooltip of the whole row (spec §17). */
  protected readonly tipId = injectNaifTooltip(
    () => this.row()?.nativeElement,
    () => this.reason(),
    1,
  );
  /** The page's descriptions, the description line, then why it is unavailable. */
  protected readonly describedBy = computed(
    () =>
      [
        this.ownDescribedBy(),
        this.description() ? this.descriptionId : '',
        this.projected() ? this.projectedId : '',
        this.reason() ? this.tipId : '',
        ...(this.field?.describedBy() ?? []),
      ]
        .filter(Boolean)
        .join(' ') || null,
  );
  /** The name when there is no visible label. */
  readonly ariaLabel = input<string | null>(null);
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input<string | null>(null, {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  protected readonly shownAriaLabel = computed(
    () => this.ariaLabel() || this.ariaLabelAttribute() || null,
  );
  /**
   * The field it is written in, if any: its label names the toggle, its
   * hint and error describe it (K-69). Only the field of the same template
   * (`host`): a toggle inside another component is that component's.
   */
  protected readonly field = inject(NaifField, { optional: true, host: true });
  protected readonly wordsId = `naif-toggle-${this.described}-words`;
  /** Named by its field's label and its own words when it has no name of its own. */
  protected readonly labelledBy = computed(() =>
    !this.shownAriaLabel() && this.field?.label() ? `${this.field.labelId} ${this.wordsId}` : null,
  );

  private readonly formDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  protected readonly off = this.isDisabled;
  protected readonly nativeDisabled = computed(() => this.isDisabled() && !this.reason());

  private onChange: (value: boolean) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  /** A switch that says it cannot change does not: the click is cancelled before it toggles. */
  protected guard(event: Event): void {
    if (this.off()) event.preventDefault();
  }

  /** The native box changed: take its state, unless it says it cannot change. */
  onToggle(event: Event): void {
    const box = event.target as HTMLInputElement;
    if (this.off()) {
      box.checked = this.checked();
      return;
    }
    this.checked.set(box.checked);
    this.onChange(box.checked);
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: unknown): void {
    if (this.lifetime.destroyed) return;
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
