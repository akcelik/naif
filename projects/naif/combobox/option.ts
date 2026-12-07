import type { NaifIconKey } from '@akcelik/naif/icon';

/**
 * One choice in a `naif-select` or a `naif-combobox` (UIStruct `StrctOption`,
 * K-61): its value, its words, and what more it may say.
 *
 *   readonly policies: NaifOption[] = [
 *     { value: 'least', label: 'Least-loaded node' },
 *     { value: 'none', label: 'Do not move', disabled: true, disabledReason: 'locked by policy' },
 *   ];
 *
 * A disabled option is not hidden (CLAUDE.md): it stays in the list,
 * `aria-disabled`, in the disabled ink. The select's arrows reach it, so its
 * reason is read; nothing chooses it.
 */
export interface NaifOption<T = unknown> {
  /** What choosing the option sets the value to; matched with `compareWith`. */
  value: T;
  /** Its words: in the list, on the trigger, for the filter and type-ahead. */
  label: string;
  /** Unavailable: `aria-disabled`, never chosen; `disabledReason` says why. */
  disabled?: boolean;
  /** Options with one group's words are drawn under one header, in their order. */
  group?: string;
  /** A Naif glyph before the words, 14 px; and on the chip of a `multiple` combobox. */
  icon?: NaifIconKey;
  /** A second line under the words, quieter. */
  description?: string;
  /**
   * Why it is unavailable, drawn on the right ("locked by policy") while it
   * is `disabled`. A reason alone never disables (K-64). Naif's own.
   */
  disabledReason?: string;
}

/**
 * True when an option's value is the chosen one. `null` and `undefined` are
 * one value, "nothing": an option that carries it (a "None") is chosen while
 * nothing is, as UIStruct's `===` chose it, and shows its words in place of
 * the placeholder. `compareWith` only ever sees two real values, so one
 * written for objects (`a.id === b.id`) is never handed a null.
 */
export function naifSameValue<T>(
  compare: (a: T, b: T) => boolean,
  value: T | null | undefined,
  current: T | null | undefined,
): boolean {
  const none = (v: unknown) => v === null || v === undefined;
  if (none(current) || none(value)) return none(current) && none(value);
  return compare(value as T, current as T);
}

/** True where the option may not be chosen: `disabled`. A reason alone never disables (K-64). */
export function naifOptionOff(option: NaifOption<unknown>): boolean {
  return !!option.disabled;
}

/** A row of a drawn list: a group's header, or an option with its place among the options. */
export interface NaifOptionRow<T> {
  key: string;
  header?: string;
  option?: NaifOption<T>;
  index: number;
}

/** The rows of a list: each group's header before its first option. */
export function naifOptionRows<T>(
  options: readonly NaifOption<T>[],
  shown: (option: NaifOption<T>) => boolean = () => true,
): NaifOptionRow<T>[] {
  const rows: NaifOptionRow<T>[] = [];
  let group: string | undefined;
  options.forEach((option, index) => {
    if (!shown(option)) return;
    if (option.group !== undefined && option.group !== group)
      rows.push({ key: `h${index}`, header: option.group, index: -1 });
    group = option.group;
    rows.push({ key: `o${index}`, option, index });
  });
  return rows;
}

/**
 * The rows of a select's and a combobox's list (spec §17): 32 px, 0 12, the
 * menu's words. Hover is the row tone, the keyboard's place the soft halo
 * turned inward (K-14); the chosen one is 500 with a check on the right. A
 * group's header is a LABEL; a second line is small and quiet.
 */
export const NAIF_LISTBOX_STYLES = `
  .naif-listbox__option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: var(--nf-menu-item-h);
    padding: 0 12px;
    font: var(--nf-type-control);
    font-weight: 400;
    letter-spacing: var(--nf-type-control-tracking);
    color: var(--nf-text-primary);
    white-space: nowrap;
    cursor: pointer;
  }
  .naif-listbox__option[hidden] {
    display: none;
  }
  .naif-listbox__option--described {
    padding-block: 6px;
  }
  .naif-listbox__icon {
    flex: none;
    color: var(--nf-text-secondary);
  }
  .naif-listbox__text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .naif-listbox__label,
  .naif-listbox__description {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .naif-listbox__description {
    font: var(--nf-type-small);
    color: var(--nf-text-tertiary);
  }
  /* What was typed, found in the words: their weight, not a colour (colour
     is a state). */
  .naif-listbox__match {
    font-weight: 600;
  }
  .naif-listbox__option:not([aria-disabled='true']):is(:hover, [data-naif-state~='hover']) {
    background: var(--nf-surface-hover);
  }
  /* The keyboard's place, while the control holds the focus: the soft
     halo turned inward, no line (K-14). */
  :is(.naif-select, .naif-combobox):has(:focus) .naif-listbox__option--active {
    box-shadow: var(--nf-focus-halo-inset);
  }
  .naif-listbox__option--selected {
    font-weight: 500;
  }
  .naif-listbox__check {
    flex: none;
  }
  .naif-listbox__option[aria-disabled='true'] {
    color: var(--nf-text-disabled);
    cursor: not-allowed;
  }
  .naif-listbox__option[aria-disabled='true'] :is(.naif-listbox__icon, .naif-listbox__description) {
    color: var(--nf-text-disabled);
  }
  .naif-listbox__reason {
    flex: none;
    font: var(--nf-type-small);
    color: var(--nf-text-tertiary);
  }
  .naif-listbox__group {
    padding: 10px 12px 4px;
    font: var(--nf-type-label);
    letter-spacing: var(--nf-type-label-tracking);
    text-transform: uppercase;
    color: var(--nf-text-tertiary);
  }
  .naif-listbox__empty {
    margin: 0;
    padding: 0 12px;
    font: var(--nf-type-control);
    font-weight: 400;
    line-height: var(--nf-menu-item-h);
    color: var(--nf-text-tertiary);
  }
  .naif-listbox__empty:empty {
    display: none;
  }

  /* Forced colours: the keyboard's halo becomes an outline, the pointer's
     row the highlight, a disabled option the grey text. */
  @media (forced-colors: active) {
    :is(.naif-select, .naif-combobox):has(:focus) .naif-listbox__option--active {
      outline: 1px solid Highlight;
      outline-offset: -1px;
    }
    .naif-listbox__option:not([aria-disabled='true']):is(:hover, [data-naif-state~='hover']) {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
      outline-color: HighlightText;
      box-shadow: none;
    }
    .naif-listbox__option[aria-disabled='true'],
    .naif-listbox__reason {
      color: GrayText;
    }
  }
`;
