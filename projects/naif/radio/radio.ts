import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import {
  NaifControlDescription,
  ɵnaifHostAria as naifHostAria,
  ɵnaifWarn as naifWarn,
} from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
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
 *   <naif-radio-group ariaLabel="Migration" [(value)]="migration">
 *     <naif-radio value="live">Live migration</naif-radio>
 *     <naif-radio value="quick">Quick migration</naif-radio>
 *   </naif-radio-group>
 *
 * The radios are native and share one `name`, so the arrow keys move and
 * choose as the platform does, and Tab stops once. The name is the group's
 * alone: two groups given one `name` on a page never share their radios.
 * A name the page writes on the element stays and names the group —
 * `aria-labelledby="…"`, `aria-label`, either bound with `[attr.…]` — and
 * so does its `aria-describedby`, before a field's hint and error.
 *
 * `variant="card"` draws each choice as a tile — a plate, felt like the
 * controls (K-8), with room for an icon and a sentence: a choice between a
 * few kinds of thing, each needing a word of explanation. As many tiles as
 * fit stand in a row (`--naif-radio-card-min`, 220px), then they stack; it
 * stays one native radio group.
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
    '[attr.aria-label]': 'hostLabel()',
    '[attr.aria-labelledby]': 'hostLabelledBy()',
    '[attr.aria-describedby]': 'hostDescribedBy()',
    '[attr.aria-invalid]': "field?.invalid() ? 'true' : null",
    '[class.naif-radio-group--card]': "variant() === 'card'",
  },
  styles: [
    `
      .naif-radio-group {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      .naif-radio-group--card {
        display: grid;
        grid-template-columns: repeat(
          auto-fit,
          minmax(min(var(--naif-radio-card-min, 220px), 100%), 1fr)
        );
        align-items: stretch;
        gap: 8px;
      }
    `,
  ],
})
export class NaifRadioGroup<T = unknown> implements ControlValueAccessor {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /** Two-way: `[(value)]`; the chosen radio's value, `null` when none is chosen. */
  readonly value = model<T | null>(null);
  /** The group's accessible name ("Migration"). */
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
   * (`host`): a radio group inside another component is that component's.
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
  /** `card`: each choice a tile, with room for an icon and a sentence. */
  readonly variant = input<'default' | 'card'>('default');
  /**
   * The group's name on the page (`name="policy"`, a form's `[(ngModel)]`).
   * Its native radios take it with a number of this group's own after it,
   * so two groups of one name never share their radios.
   */
  readonly name = input('');
  private readonly instance = nextGroup++;
  /**
   * The native radios' shared `name`: the page's, made this group's alone.
   * @internal
   */
  readonly nativeName = computed(() => `${this.name() || 'naif-radio-group'}-${this.instance}`);
  /** Every radio unavailable, with the native attribute. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly radios = contentChildren<NaifRadio<unknown>>(NaifRadio, { descendants: true });
  private readonly formDisabled = signal(false);
  /** Every radio unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: T | null) => void = () => undefined;
  /**
   * @internal
   * @internal
   */
  onTouched: () => void = () => undefined;

  constructor() {
    // 2 and "2" look alike and never match: say which to write. After the
    // render, when every radio has its value: a radio written by an @for in
    // a layer drawn later is in the list before its inputs are (K-70).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterRenderEffect(() => {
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

  /** Choose this value, as a radio's press does: the form hears it, and it is touched. */
  select(value: T): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
  }

  /**
   * @internal Puts every native radio back to the group's value.
   * @internal
   */
  sync(): void {
    for (const radio of this.radios()) radio.sync();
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

/**
 * One choice in a `naif-radio-group`: a 16px round plate, and on it, when
 * chosen, a 6px dot in the primary ink. Like the checkbox, the radio and its
 * label are one row and one target. In a `card` group it is a tile, and an
 * `icon` stands before its words.
 *
 * `disabled` with a `disabledReason` keeps the radio focusable, sets
 * `aria-disabled`, says why in the Naif tooltip, and the choice does not move
 * to it; a reason without `disabled` says nothing (K-64).
 * `data-naif-state="hover|focus"` shows a state for documentation only.
 */
@Component({
  selector: 'naif-radio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<label #row class="naif-radio__row">
      <span class="naif-radio__box">
        <input
          #input
          type="radio"
          class="naif-radio__input"
          [name]="group.nativeName()"
          [value]="nativeValue()"
          [checked]="checked()"
          [disabled]="nativeDisabled()"
          [attr.aria-disabled]="reason() ? 'true' : null"
          [attr.aria-describedby]="describedBy()"
          (click)="guard($event)"
          (change)="pick()"
          (blur)="group.onTouched()"
        />
        <span class="naif-radio__dot" aria-hidden="true"></span>
      </span>
      @if (card() && glyph(); as name) {
        <naif-icon class="naif-radio__icon" [name]="name" />
      }
      <span class="naif-radio__label"><ng-content /></span>
    </label>
    @if (description()) {
      <span class="naif-radio__description" [id]="descriptionId">{{ description() }}</span>
    }
    @if (projected()) {
      <span class="naif-radio__description" [id]="projectedId"
        ><ng-content select="[naifControlDescription]"
      /></span>
    }`,
  host: {
    class: 'naif-radio',
    // Descriptions belong to the input, not to this generic wrapper.
    '[attr.aria-describedby]': 'null',
    '[class.naif-radio--checked]': 'checked()',
    '[class.naif-radio--off]': 'off()',
    '[class.naif-radio--card]': 'card()',
    '(click)': 'pressTile($event)',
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

      /* A card: the tile is a plate (K-8), felt, not drawn — the row and
         its description on it, the whole tile one target. Under the pointer
         it deepens; chosen, it takes the accent's pale plate. */
      .naif-radio--card {
        box-sizing: border-box;
        padding: 8px 4px;
        background: var(--nf-fill-plate);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-radio--card:not(.naif-radio--off):is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate-hover);
      }
      .naif-radio--card.naif-radio--checked {
        background: var(--nf-fill-accent-plate);
      }
      .naif-radio--card.naif-radio--checked:not(.naif-radio--off):is(
          :hover,
          [data-naif-state~='hover']
        ) {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-radio--card.naif-radio--off {
        cursor: default;
      }
      /* Unavailable, the round plate keeps one tone over the tile's. */
      .naif-radio--card.naif-radio--off .naif-radio__input {
        background: var(--nf-fill-plate-hover);
      }
      .naif-radio--card .naif-radio__row,
      .naif-radio--card:not(.naif-radio--off) .naif-radio__row:hover,
      .naif-radio--card[data-naif-state~='hover'] .naif-radio__row {
        background: none;
      }
      .naif-radio--card .naif-radio__label {
        font-weight: 500;
      }
      .naif-radio--card .naif-radio__description {
        color: var(--nf-text-secondary);
      }
      .naif-radio__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      /* The description keeps its ink, as the checkbox's does: the row's
         disabled label and plate say the radio is unavailable. */
      .naif-radio--off .naif-radio__icon {
        color: var(--nf-text-disabled);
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
        .naif-radio--card {
          border: 1px solid CanvasText;
        }
        .naif-radio--card.naif-radio--checked {
          outline: 1px solid Highlight;
          outline-offset: -2px;
        }
      }
    `,
  ],
})
export class NaifRadio<T = unknown> {
  protected readonly group = inject<NaifRadioGroup<T>>(NaifRadioGroup);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  /** What the group's value becomes when this radio is chosen, of its own type. */
  readonly value = input.required<T>();
  /** The native radio's value: the same, as text. */
  protected readonly nativeValue = computed(() => String(this.value()));
  /**
   * Unavailable. Alone it is the native attribute; with a `disabledReason`
   * it stays focusable and says why.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable, said while it or its group is `disabled`: it
   * stays focusable and says so. A reason alone never disables (K-64).
   */
  readonly disabledReason = input('');
  /** A quiet line under the words: what the choice does. Said after its name. */
  readonly description = input('');
  /** An icon before the words; a `card` group's tiles only. */
  readonly icon = input<NaifIconKey | ''>('');
  /** Descriptions of the page's own, written or bound; they reach the native control. */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** A description with words of its own markup: `<span naifControlDescription>`. */
  protected readonly projected = contentChild(NaifControlDescription);
  private readonly described = nextDescribed++;
  protected readonly descriptionId = `naif-radio-${this.described}-description`;
  protected readonly projectedId = `naif-radio-${this.described}-projected`;
  protected readonly card = computed(() => this.group.variant() === 'card');
  protected readonly glyph = computed(() => this.icon() || null);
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
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  protected readonly checked = computed(() => this.group.value() === this.value());
  protected readonly off = computed(() => this.group.isDisabled() || this.disabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.off() ? this.disabledReason() : ''));
  protected readonly nativeDisabled = computed(() => this.off() && !this.reason());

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
    this.group.select(this.value());
  }

  /** A card's press off its row — on its description, its padding — chooses it too. */
  protected pressTile(event: MouseEvent): void {
    if (!this.card()) return;
    const target = event.target as Element;
    if (target.closest('label, a, button, input')) return;
    this.input().nativeElement.click();
  }

  /**
   * @internal
   * @internal
   */
  sync(): void {
    this.input().nativeElement.checked = this.checked();
  }
}
