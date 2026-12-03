import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * One segment: the value it stands for — of its own type, matched with `===`
 * and given to a form as it is (review R-38) — its word, and an optional count.
 */
export interface NaifSegmentedOption<T = string> {
  value: T;
  label: string;
  /** Drawn after the word in mono, formatted for the locale ("1,284"). */
  count?: number;
  /**
   * A troubled segment says so in its status colour, word and count
   * ("Drift 9" in a datagrid's filter, spec §12).
   */
  tone?: 'watch' | 'critical';
}

let nextSegmented = 0;

/**
 * A segmented choice (spec §8, as revised in docs/naif/naif-kararlar.md,
 * K-8): two to four plates side by side, a hair of surface between them, one
 * of them chosen. The chosen plate takes the accent's quiet tint and its word
 * the accent; no underline.
 *
 *   <naif-segmented label="Range" [options]="ranges" [(value)]="range" />
 *   <naif-segmented label="Filter by status" [options]="[
 *     { value: 'all', label: 'All', count: 1284 },
 *     { value: 'watch', label: 'Watch', count: 3 },
 *     { value: 'critical', label: 'Critical', count: 1 },
 *   ]" [(value)]="filter" />
 *
 * Native first: a `radiogroup` of real radios, visually hidden, each inside
 * the label that is its plate — so the arrow keys move and choose, Tab stops
 * once, and forms read the value. `data-naif-state="hover|focus"` shows a
 * state for documentation only: hover on the segment after the chosen one,
 * focus on the chosen one.
 */
@Component({
  selector: 'naif-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifSegmented), multi: true },
  ],
  template: `@for (option of options(); track option.value) {
    <label
      class="naif-segmented__segment"
      [class.naif-segmented__segment--checked]="option.value === value()"
      [class.naif-segmented__segment--watch]="option.tone === 'watch'"
      [class.naif-segmented__segment--critical]="option.tone === 'critical'"
    >
      <input
        type="radio"
        class="naif-segmented__input"
        [name]="name()"
        [value]="'' + option.value"
        [checked]="option.value === value()"
        [disabled]="off()"
        [attr.aria-label]="
          option.count === undefined ? null : option.label + ' ' + format(option.count)
        "
        (change)="choose(option.value)"
        (blur)="onTouched()"
      />
      <span class="naif-segmented__text" [attr.data-text]="option.label">{{ option.label }}</span>
      @if (option.count !== undefined) {
        <span class="naif-segmented__count">{{ format(option.count) }}</span>
      }
    </label>
  }`,
  host: {
    class: 'naif-segmented',
    role: 'radiogroup',
    '[class.naif-segmented--off]': 'off()',
    '[attr.aria-label]': 'label() || ariaLabel()',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8): plates side by side with a 1px
         hair of the surface between them, no edge around them. The chosen
         plate is the accent's quiet tint, its word the accent at 500. Too
         narrow a place (a toolbar on a phone, 400% zoom) and the plates wrap
         onto the next line, the same hair between the rows; nothing runs
         past the sheet (WCAG 1.4.10). */
      .naif-segmented {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 1px;
        max-width: 100%;
        vertical-align: middle;
      }
      .naif-segmented__segment {
        position: relative;
        display: inline-flex;
        align-items: center;
        height: 30px;
        padding: 0 12px;
        background: var(--nf-fill-plate);
        color: var(--nf-text-secondary);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      /* The radio is there for the keyboard, the form and the screen reader;
         the plate is what the eye reads. */
      .naif-segmented__input {
        appearance: none;
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }
      /* The word keeps the width of its 500 weight, so choosing a segment
         moves nothing beside it. */
      .naif-segmented__text {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
      }
      .naif-segmented__text::after {
        content: attr(data-text);
        height: 0;
        overflow: hidden;
        visibility: hidden;
        font-weight: 500;
      }
      .naif-segmented__count {
        margin-left: 6px;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-tertiary);
      }

      .naif-segmented:not(.naif-segmented--off)
        .naif-segmented__segment:not(.naif-segmented__segment--checked):hover,
      .naif-segmented[data-naif-state~='hover']:not(.naif-segmented--off)
        .naif-segmented__segment--checked
        + .naif-segmented__segment {
        background: var(--nf-fill-plate-hover);
      }
      /* On the hover plate the tertiary ink falls under 4.5:1; the count
         steps up to the secondary ink there. */
      .naif-segmented:not(.naif-segmented--off)
        .naif-segmented__segment:not(.naif-segmented__segment--checked):hover
        .naif-segmented__count,
      .naif-segmented[data-naif-state~='hover']:not(.naif-segmented--off)
        .naif-segmented__segment--checked
        + .naif-segmented__segment
        .naif-segmented__count {
        color: var(--nf-text-secondary);
      }

      /* A troubled segment: word and count in the status colour (spec §12).
         On the hover plate that ink falls under 4.5:1 in the light theme, so
         there the word steps back to the secondary ink, as the count does
         (K-8). Chosen, the word takes the accent and the count keeps the
         status. */
      .naif-segmented__segment--watch,
      .naif-segmented__segment--watch .naif-segmented__count {
        color: var(--nf-status-watch);
      }
      .naif-segmented__segment--critical,
      .naif-segmented__segment--critical .naif-segmented__count {
        color: var(--nf-status-critical);
      }
      .naif-segmented:not(.naif-segmented--off)
        .naif-segmented__segment:not(.naif-segmented__segment--checked):hover,
      .naif-segmented[data-naif-state~='hover']:not(.naif-segmented--off)
        .naif-segmented__segment--checked
        + .naif-segmented__segment {
        color: var(--nf-text-secondary);
      }

      .naif-segmented__segment--checked {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 500;
        cursor: default;
      }

      /* Keyboard focus is a shadow, not a line (K-10): the soft accent halo
         round the plate, lifted over its neighbours; the transparent outline
         shows only under forced colours. */
      .naif-segmented__segment:has(.naif-segmented__input:focus-visible),
      .naif-segmented[data-naif-state~='focus'] .naif-segmented__segment--checked {
        position: relative;
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: -3px;
        box-shadow: var(--nf-focus-halo);
      }

      /* unavailable: quiet plates, the disabled ink; the chosen plate one
         tone deeper, so the value can still be read */
      .naif-segmented--off .naif-segmented__segment {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-segmented--off .naif-segmented__segment--checked {
        background: var(--nf-fill-plate-pressed);
      }
      .naif-segmented--off .naif-segmented__count {
        color: var(--nf-text-disabled);
      }

      /* Forced colours: every plate keeps an edge; the chosen one takes the
         highlight, the pointer's one a highlight edge. The keyboard's line
         is drawn inside the plate in the ink of the plate's words: the halo
         is gone there, and the chosen plate keeps its own colours, so its
         line has to be named. */
      @media (forced-colors: active) {
        .naif-segmented__segment {
          border: 1px solid CanvasText;
        }
        .naif-segmented:not(.naif-segmented--off)
          .naif-segmented__segment:not(.naif-segmented__segment--checked):hover,
        .naif-segmented[data-naif-state~='hover']:not(.naif-segmented--off)
          .naif-segmented__segment--checked
          + .naif-segmented__segment {
          border-color: Highlight;
        }
        .naif-segmented__segment--checked {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-segmented__segment--checked .naif-segmented__count {
          color: HighlightText;
        }
        .naif-segmented__segment:has(.naif-segmented__input:focus-visible),
        .naif-segmented[data-naif-state~='focus'] .naif-segmented__segment--checked {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
          box-shadow: none;
        }
        .naif-segmented__segment--checked:has(.naif-segmented__input:focus-visible),
        .naif-segmented[data-naif-state~='focus'] .naif-segmented__segment--checked {
          outline-color: HighlightText;
        }
        .naif-segmented--off .naif-segmented__segment {
          border-color: GrayText;
          color: GrayText;
        }
        /* Unavailable, the chosen plate is the grey itself, its words the
           canvas: still read, never live. */
        .naif-segmented--off .naif-segmented__segment--checked,
        .naif-segmented--off .naif-segmented__segment--checked .naif-segmented__count {
          background: GrayText;
          color: Canvas;
        }
      }
    `,
  ],
})
export class NaifSegmented<T = string> implements ControlValueAccessor {
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  /** The segments, two to four. */
  readonly options = input.required<readonly NaifSegmentedOption<T>[]>();
  /** Two-way: `[(value)]`; the chosen option's value. */
  readonly value = model<T | null>(null);
  /** The group's accessible name ("Range"). `aria-label` on the element works too. */
  readonly label = input('');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** The radios' shared `name`; unique unless given. */
  readonly name = input(`naif-segmented-${nextSegmented++}`);
  /** Every segment unavailable, with the native attribute. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  protected readonly off = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: T | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected format(count: number): string {
    return this.numbers.format(count);
  }

  protected choose(value: T): void {
    this.value.set(value);
    this.onChange(value);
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
