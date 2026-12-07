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
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  naifControlHeight,
  ɵnaifHostAria as naifHostAria,
  type NaifControlSize,
  type NaifStatus,
} from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';

import { NaifTooltip, injectNaifTooltip } from '@akcelik/naif/tooltip';

/**
 * One segment: the value it stands for — of its own type, matched with `===`
 * and given to a form as it is (review R-38) — its word, and an optional
 * glyph and count.
 */
export interface NaifSegmentedOption<T = unknown> {
  value: T;
  label: string;
  /**
   * A glyph before the word, 14 px, in the word's ink: the sun and the moon
   * of a theme switch. The word still names the segment, even where
   * `iconOnly` keeps it from the eye.
   */
  icon?: NaifIconKey;
  /** Drawn after the word in mono, formatted for the locale ("1,284"). */
  count?: number;
  /**
   * A count that is itself the news, in its status colour: "Failed 3" in
   * `critical`. `neutral` is the quiet ink; the word keeps its own.
   */
  countStatus?: NaifStatus;
  /**
   * What the count is called, for the segment's name: given
   * `(n) => n + ' runs'`, it reads "History, 14 runs".
   */
  countLabel?: (count: number) => string;
  /**
   * Just this segment unavailable. Alone it is the native attribute; with a
   * `disabledReason` the segment stays focusable and says why.
   */
  disabled?: boolean;
  /**
   * A troubled segment says so in its status colour, word and count
   * ("Drift 9" in a datagrid's filter, spec §12).
   */
  status?: 'warning' | 'critical';
  /**
   * Why the segment is not open to this user, said while it is `disabled`:
   * it stays, focusable and `aria-disabled`, says why in the Naif tooltip,
   * and is never chosen. A reason alone never disables (K-64).
   */
  disabledReason?: string;
}

/** A segmented choice's height: the controls' three words (`sm` 28, `md` 30, `lg` 40 px). */
export type NaifSegmentedSize = NaifControlSize;

let nextSegmented = 0;

/**
 * A segmented choice (spec §8, as revised in docs/naif/naif-kararlar.md,
 * K-8): two to four plates side by side, a hair of surface between them, one
 * of them chosen. The chosen plate takes the accent's quiet tint and its word
 * the accent; no underline.
 *
 *   <naif-segmented ariaLabel="Range" [options]="ranges" [(value)]="range" />
 *   <naif-segmented ariaLabel="Filter by status" [options]="[
 *     { value: 'all', label: 'All', count: 1284 },
 *     { value: 'watch', label: 'Watch', count: 3 },
 *     { value: 'critical', label: 'Critical', count: 1 },
 *   ]" [(value)]="filter" />
 *
 *   <naif-segmented ariaLabel="View" iconOnly [options]="[
 *     { value: 'table', label: 'Table', icon: 'list-view' },
 *     { value: 'cards', label: 'Cards', icon: 'grid' },
 *   ]" [(value)]="view" />
 *   <naif-segmented ariaLabel="Theme" iconOnly round [options]="themes" [(value)]="theme" />
 *
 * `size` is the controls' three (`sm` 28, `md` 30, `lg` 40 px); `block`
 * stretches the plates over the width they stand in, each an equal share.
 *
 * Native first: a `radiogroup` of real radios, visually hidden, each inside
 * the label that is its plate — so the arrow keys move and choose, Tab stops
 * once, and forms read the value. `data-naif-state="hover|focus"` shows a
 * state for documentation only: hover on the segment after the chosen one,
 * focus on the chosen one.
 *
 * A name the page writes on the element stays and names the group:
 * `aria-labelledby="…"` (a visible label beside it), `aria-label`, either
 * bound with `[attr.…]`; so does its `aria-describedby`, before a field's
 * hint and error.
 */
@Component({
  selector: 'naif-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifSegmented), multi: true },
  ],
  imports: [NaifIcon, NaifTooltip],
  template: `@for (option of options(); track option.value) {
    <label
      class="naif-segmented__segment"
      [class.naif-segmented__segment--checked]="option.value === value()"
      [class.naif-segmented__segment--warning]="option.status === 'warning'"
      [class.naif-segmented__segment--critical]="option.status === 'critical'"
      [class.naif-segmented__segment--off]="optionOff(option)"
      [class.naif-segmented__segment--glyph]="wordless(option)"
      [naifTooltip]="tipOf(option)"
    >
      <input
        type="radio"
        class="naif-segmented__input"
        [name]="nativeName()"
        [value]="'' + option.value"
        [checked]="option.value === value()"
        [disabled]="nativeOff() || (!!option.disabled && !reasonOf(option))"
        [attr.aria-disabled]="reasonOf(option) ? 'true' : null"
        [attr.aria-describedby]="reasonOf(option) ? tipId : null"
        [attr.aria-label]="countName(option)"
        (click)="guard($event, option)"
        (change)="choose(option)"
        (blur)="onTouched()"
      />
      @if (option.icon) {
        <naif-icon class="naif-segmented__icon" [name]="option.icon" />
      }
      <span
        class="naif-segmented__text"
        [class.naif-segmented__text--hidden]="wordless(option)"
        [attr.data-text]="option.label"
        >{{ option.label }}</span
      >
      @if (option.count !== undefined) {
        <span
          class="naif-segmented__count"
          [class]="option.countStatus ? 'naif-segmented__count--' + option.countStatus : ''"
          >{{ format(option.count) }}</span
        >
      }
    </label>
  }`,
  host: {
    class: 'naif-segmented',
    role: 'radiogroup',
    '[class.naif-segmented--off]': 'off()',
    '[class.naif-segmented--round]': 'round()',
    '[class.naif-segmented--block]': 'block()',
    '[style.--naif-segmented-h]': 'height()',
    '[attr.aria-label]': 'hostLabel()',
    '[attr.aria-labelledby]': 'hostLabelledBy()',
    '[attr.aria-describedby]': 'hostDescribedBy()',
    '[attr.aria-invalid]': "field?.invalid() ? 'true' : null",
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
        height: var(--naif-segmented-h, 30px);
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
      /* The glyph takes the word's ink, chosen, troubled or unavailable;
         the button's size. */
      .naif-segmented__icon {
        --naif-icon-size: 14px;
        margin-inline-end: 6px;
      }
      /* Glyphs only: the plate squares to its own height and the word
         stays the radio's name, for the ear alone; the tooltip says it to the
         eye. */
      .naif-segmented__segment--glyph {
        justify-content: center;
        width: var(--naif-segmented-h, 30px);
        padding: 0;
      }
      /* Block: the plates share the width, each its equal part, the words
         at their middle. */
      .naif-segmented--block {
        display: flex;
        width: 100%;
      }
      .naif-segmented--block .naif-segmented__segment {
        flex: 1 1 0;
        justify-content: center;
        min-width: 0;
      }
      .naif-segmented__segment--glyph .naif-segmented__icon {
        margin-inline-end: 0;
      }
      /* Round: each glyph a circle, the shape of the radio it is (K-33),
         four apart. At rest only the glyph; the plate comes with the
         pointer, fading in and out like a flat button's (the plates' own
         tone transition), above the square plates' hover; the chosen circle
         keeps the accent's tint. */
      .naif-segmented--round {
        gap: 4px;
      }
      .naif-segmented--round .naif-segmented__segment--glyph {
        border-radius: 50%;
      }
      .naif-segmented--round
        .naif-segmented__segment--glyph:not(.naif-segmented__segment--checked) {
        background: transparent;
      }
      .naif-segmented.naif-segmented--round:not(.naif-segmented--off)
        .naif-segmented__segment--glyph:not(
          .naif-segmented__segment--checked,
          .naif-segmented__segment--off
        ):hover,
      .naif-segmented.naif-segmented--round[data-naif-state~='hover']:not(.naif-segmented--off)
        .naif-segmented__segment--checked
        + .naif-segmented__segment--glyph {
        background: var(--nf-fill-plate);
      }
      .naif-segmented__text--hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-segmented__count {
        margin-inline-start: 6px;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-tertiary);
      }
      /* A count that is the news takes its status colour, on every plate
         but the unavailable one (UIStruct's countStatus). */
      .naif-segmented__segment .naif-segmented__count.naif-segmented__count--accent {
        color: var(--nf-accent);
      }
      .naif-segmented__segment .naif-segmented__count.naif-segmented__count--success {
        color: var(--nf-status-ok);
      }
      .naif-segmented__segment .naif-segmented__count.naif-segmented__count--warning {
        color: var(--nf-status-watch);
      }
      .naif-segmented__segment .naif-segmented__count.naif-segmented__count--critical {
        color: var(--nf-status-critical);
      }

      .naif-segmented:not(.naif-segmented--off)
        .naif-segmented__segment:not(
          .naif-segmented__segment--checked,
          .naif-segmented__segment--off
        ):hover,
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
      .naif-segmented__segment--warning,
      .naif-segmented__segment--warning .naif-segmented__count {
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
      .naif-segmented--off .naif-segmented__segment,
      .naif-segmented__segment--off {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-segmented--off .naif-segmented__segment--checked {
        background: var(--nf-fill-plate-pressed);
      }
      .naif-segmented--off .naif-segmented__count,
      .naif-segmented__segment--off .naif-segmented__count,
      .naif-segmented--off .naif-segmented__segment .naif-segmented__count[class*='--'],
      .naif-segmented__segment--off .naif-segmented__count[class*='--'] {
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
        .naif-segmented--off .naif-segmented__segment,
        .naif-segmented__segment--off,
        .naif-segmented__segment--off .naif-segmented__count {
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
export class NaifSegmented<T = unknown> implements ControlValueAccessor {
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  /** The segments, two to four. */
  readonly options = input<readonly NaifSegmentedOption<T>[]>([]);
  /** Two-way: `[(value)]`; the chosen option's value. */
  readonly value = model<T | null>(null);
  /** The group's accessible name ("Range"). */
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
   * The field it is written in, if any: its label names the group, its
   * hint and error describe it (K-69). Only the field of the same template
   * (`host`): a segmented inside another component is that component's.
   */
  protected readonly field = inject(NaifField, { optional: true, host: true });
  private readonly labelAttr = naifHostAria(this.host, 'aria-label');
  private readonly labelledByAttr = naifHostAria(this.host, 'aria-labelledby');
  private readonly describedByAttr = naifHostAria(this.host, 'aria-describedby', true);
  /** Its name: the page's own on the element, else `ariaLabel`. */
  protected hostLabel(): string | null {
    return this.labelAttr(this.shownAriaLabel(), this.ariaLabelAttribute());
  }
  /** The page's `aria-labelledby`; else, with no name of its own, its field's label. */
  protected hostLabelledBy(): string | null {
    const field = !this.hostLabel() && this.field?.label() ? this.field.labelId : null;
    return this.labelledByAttr(field);
  }
  /** The page's descriptions, then its field's hint and error. */
  protected hostDescribedBy(): string | null {
    return this.describedByAttr(this.field?.describedBy().join(' ') || null);
  }
  /** The plates' height: the controls' three (`sm` 28, `md` 30, `lg` 40 px). */
  readonly size = input<NaifSegmentedSize>('md');
  /** The plates share the whole width they stand in. */
  readonly block = input(false, { transform: booleanAttribute });
  /**
   * The group's name on the page (`name="tls"`, a form's `[(ngModel)]`).
   * Its native radios take it with a number of this group's own after it,
   * so two groups of one name never share their radios.
   */
  readonly name = input('');
  private readonly instance = nextSegmented++;
  /** The native radios' shared `name`: the page's, made this group's alone. */
  protected readonly nativeName = computed(
    () => `${this.name() || 'naif-segmented'}-${this.instance}`,
  );
  /**
   * Every segment unavailable. Alone it is the native attribute; with a
   * `disabledReason` the segments stay focusable and say why.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why every segment is unavailable ("Requires Reader role"), said while
   * `disabled`: they stay focusable and `aria-disabled`, the Naif tooltip
   * says why, the value stays (review R-37). A reason alone never disables
   * (K-64).
   */
  readonly disabledReason = input('');
  /**
   * Glyphs without their words, for a narrow place: each segment that has an
   * `icon` shows only it, says its word in the Naif tooltip and keeps it as
   * its name. A segment without an icon keeps its word.
   */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /**
   * With `iconOnly`: each glyph a circle, the radio's own shape (K-33), its
   * plate only under the pointer, the chosen one in the accent's tint.
   */
  readonly round = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  /** Every segment unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** `md` keeps the segment's own 30 px; `sm` and `lg` are the controls'. */
  protected readonly height = computed(() =>
    this.size() === 'md' ? null : naifControlHeight(this.size()),
  );
  /** The group's reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  protected readonly off = this.isDisabled;
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  /** The reason is said in the Naif tooltip of the whole group. */
  protected readonly tipId = injectNaifTooltip(
    () => this.host,
    () => this.reason(),
    1,
  );

  /** Shows its glyph without its word. */
  protected wordless(option: NaifSegmentedOption<T>): boolean {
    return this.iconOnly() && !!option.icon;
  }

  /**
   * What a segment's own tooltip says: why it cannot be chosen, else, shown
   * without its word, the word. The group's reason has the group's tooltip.
   */
  protected tipOf(option: NaifSegmentedOption<T>): string | null {
    if (this.reason()) return null;
    return this.reasonOf(option) || (this.wordless(option) ? option.label : null);
  }

  /** A segment cannot be chosen: it, or the whole group, is `disabled`. */
  protected optionOff(option: NaifSegmentedOption<T>): boolean {
    return this.isDisabled() || !!option.disabled;
  }

  /**
   * Why a segment cannot be chosen: the group's reason while the group is
   * `disabled`, else its own while it is `disabled`. A reason alone never
   * disables (K-64).
   */
  protected reasonOf(option: NaifSegmentedOption<T>): string {
    if (this.isDisabled()) return this.reason();
    return option.disabled ? (option.disabledReason ?? '') : '';
  }

  private onChange: (value: T | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected format(count: number): string {
    return this.numbers.format(count);
  }

  /** A segment with a count is named with it: "History, 14 runs", or "Watch 3". */
  protected countName(option: NaifSegmentedOption<T>): string | null {
    const count = option.count;
    if (count === undefined) return null;
    return option.countLabel
      ? `${option.label}, ${option.countLabel(count)}`
      : `${option.label} ${this.format(count)}`;
  }

  /** A segment that says it cannot be chosen is not: the click is cancelled before it lands. */
  protected guard(event: Event, option: NaifSegmentedOption<T>): void {
    if (!this.optionOff(option)) return;
    event.preventDefault();
    this.restore();
  }

  protected choose(option: NaifSegmentedOption<T>): void {
    // An arrow key checks the next radio natively; one that cannot be
    // chosen keeps the focus, for its reason, and the check goes back.
    if (this.optionOff(option)) {
      this.restore();
      return;
    }
    this.value.set(option.value);
    this.onChange(option.value);
  }

  /** Put every native radio back to the value. */
  private restore(): void {
    const value = this.value();
    const options = this.options();
    this.host
      .querySelectorAll<HTMLInputElement>('.naif-segmented__input')
      .forEach((input, i) => (input.checked = options[i]?.value === value));
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: unknown): void {
    if (this.lifetime.destroyed) return;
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
