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
 * A checkbox (spec §8, as revised in docs/naif/naif-kararlar.md, K-8): felt,
 * not outlined — a 16px plate one tone deeper than the plate a button stands
 * on, and on it a mark. The box and its label are one row, one target; the
 * row takes the plate tone under the pointer.
 *
 *   <naif-checkbox [(checked)]="saved">Include saved VMs</naif-checkbox>
 *   <naif-checkbox [checked]="some" [indeterminate]="!all && some">Select all hosts</naif-checkbox>
 *   <naif-checkbox aria-label="Select CBS-APP-01" [(ngModel)]="row.selected" />
 *
 * Native first: a real `<input type="checkbox">` drawn with `appearance: none`
 * keeps Space, the label click, the form and the screen reader; the check is
 * an SVG in this template, so no data: URI is needed under a strict CSP.
 *
 * Unavailable settings stay on screen (spec §9). `disabled` with a
 * `disabledReason` keeps the box focusable, sets `aria-disabled`, says why in
 * the Naif tooltip, and the box does not change; `disabled` alone uses the
 * native attribute. A reason without `disabled` says nothing (K-64).
 *
 * `data-naif-state="hover|focus"` shows a state without the pointer or the
 * keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'naif-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifCheckbox), multi: true },
  ],
  template: `<label #row class="naif-checkbox__row">
      <span class="naif-checkbox__box">
        <input
          type="checkbox"
          class="naif-checkbox__input"
          [checked]="checked()"
          [indeterminate]="indeterminate()"
          [disabled]="nativeDisabled()"
          [attr.aria-disabled]="reason() ? 'true' : null"
          [attr.aria-label]="shownAriaLabel()"
          [attr.aria-labelledby]="labelledBy()"
          [attr.tabindex]="tabIndex()"
          [attr.aria-describedby]="describedBy()"
          (click)="guard($event)"
          (change)="onToggle($event)"
          (blur)="onTouched()"
        />
        <svg class="naif-checkbox__mark" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          @if (indeterminate()) {
            <path class="naif-checkbox__bar" d="M4 8h8" />
          } @else if (checked()) {
            <path class="naif-checkbox__check" d="M4 8.25l2.75 2.75L12 5.5" />
          }
        </svg>
      </span>
      <span class="naif-checkbox__label" [id]="wordsId"><ng-content /></span>
    </label>
    @if (description()) {
      <span class="naif-checkbox__description" [id]="descriptionId">{{ description() }}</span>
    }
    @if (projected()) {
      <span class="naif-checkbox__description" [id]="projectedId"
        ><ng-content select="[naifControlDescription]"
      /></span>
    }`,
  host: {
    class: 'naif-checkbox',
    // Descriptions belong to the input, not to this generic wrapper.
    '[attr.aria-describedby]': 'null',
    '[class.naif-checkbox--off]': 'off()',
    // The name belongs to the input, not to this generic wrapper.
    '[attr.aria-label]': 'null',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8). The box is a plate one tone deeper
         than the button's — no edge, no line — and the state is the mark on
         it. Its label shares one row and one target with it; under the
         pointer the whole row takes the plate tone. Nothing moves. */
      .naif-checkbox {
        display: inline-flex;
        flex-direction: column;
        vertical-align: middle;
      }
      /* The description: a quiet line under the words, set in from the
         row's edge by the row's padding, the 16px control and the gap,
         so it starts where the words start. Outside the label: it describes
         the choice, it is not part of its name (review R-37). */
      .naif-checkbox__description {
        padding-block-end: 4px;
        padding-inline: calc(8px + 16px + 8px) 8px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-checkbox__row {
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
      .naif-checkbox:not(.naif-checkbox--off) .naif-checkbox__row:hover,
      .naif-checkbox[data-naif-state~='hover']:not(.naif-checkbox--off) .naif-checkbox__row {
        background: var(--nf-fill-plate);
      }
      .naif-checkbox__box {
        position: relative;
        flex: none;
        width: 16px;
        height: 16px;
      }
      .naif-checkbox__input {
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
      .naif-checkbox__input:focus-visible,
      .naif-checkbox[data-naif-state~='focus'] .naif-checkbox__input {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* The mark: a 1.5 stroke in the primary ink, square-ended; the
         indeterminate bar 8 × 1.5, butt-ended so it is exactly 8 long. */
      .naif-checkbox__mark {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        color: var(--nf-text-primary);
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: square;
        stroke-linejoin: miter;
        pointer-events: none;
      }
      .naif-checkbox__mark path {
        vector-effect: non-scaling-stroke;
      }
      .naif-checkbox__bar {
        stroke-linecap: butt;
      }
      .naif-checkbox__label:empty {
        display: none;
      }

      /* unavailable: the quiet plate, mark and label in the disabled ink —
         still on screen, still saying what it is (spec §9) */
      .naif-checkbox--off .naif-checkbox__row {
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-checkbox--off .naif-checkbox__input {
        background: var(--nf-fill-plate);
      }
      .naif-checkbox--off .naif-checkbox__mark {
        color: var(--nf-text-disabled);
      }

      /* Forced colours paint every plate the canvas: there, and only there,
         the box keeps an edge of its own. The mark is a stroke in the text
         colour, so it stays. */
      @media (forced-colors: active) {
        .naif-checkbox__input {
          border: 1px solid CanvasText;
        }
        .naif-checkbox__mark {
          color: CanvasText;
        }
        .naif-checkbox--off .naif-checkbox__input {
          border-color: GrayText;
        }
        .naif-checkbox--off .naif-checkbox__row,
        .naif-checkbox--off .naif-checkbox__mark {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifCheckbox implements ControlValueAccessor {
  /** Two-way: `[(checked)]`. Forms write it through the value accessor. */
  readonly checked = model(false);
  /** Some, not all: the bar instead of the check (and the native property). Cleared by a toggle. */
  readonly indeterminate = model(false);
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
  /**
   * Out of the tab order (`-1`) where something round it holds the keys —
   * a grid that reaches the box with its arrows; `null` leaves the order alone.
   */
  readonly tabIndex = input<number | null>(null);
  /** Descriptions of the page's own, written or bound; they reach the native control. */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** A description with words of its own markup: `<span naifControlDescription>`. */
  protected readonly projected = contentChild(NaifControlDescription);
  private readonly described = nextDescribed++;
  protected readonly descriptionId = `naif-checkbox-${this.described}-description`;
  protected readonly projectedId = `naif-checkbox-${this.described}-projected`;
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
  /** The name when there is no visible label (a datagrid row's checkbox). */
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
   * The field it is written in, if any: its label names the checkbox, its
   * hint and error describe it (K-69). Only the field of the same template
   * (`host`): a checkbox inside another component is that component's.
   */
  protected readonly field = inject(NaifField, { optional: true, host: true });
  protected readonly wordsId = `naif-checkbox-${this.described}-words`;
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

  /** A box that says it cannot change does not: the click is cancelled before it toggles. */
  protected guard(event: Event): void {
    if (this.off()) event.preventDefault();
  }

  /** The native box changed: take its state, unless it says it cannot change. */
  onToggle(event: Event): void {
    const box = event.target as HTMLInputElement;
    if (this.off()) {
      box.checked = this.checked();
      box.indeterminate = this.indeterminate();
      return;
    }
    this.indeterminate.set(false);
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
