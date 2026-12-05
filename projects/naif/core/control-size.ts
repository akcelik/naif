import { Directive, computed, inject, input, type Signal } from '@angular/core';

/**
 * The one size scale every single-line control shares (UIStruct
 * `StrctControlSize`, K-61): a field's plate, a select's trigger, a search
 * box, a segmented choice. Each size is one of the buttons' three heights
 * (spec §6 `control-s / m / l`): `sm` 28 px beside a small button in a
 * toolbar, `md` 32 px, `lg` 40 px where the pointer is a finger (§15).
 */
export type NaifControlSize = 'sm' | 'md' | 'lg';

const HEIGHT: Record<NaifControlSize, string> = {
  sm: 'var(--nf-control-s)',
  md: 'var(--nf-control-m)',
  lg: 'var(--nf-control-l)',
};

const ICON: Record<NaifControlSize, string> = {
  sm: 'var(--nf-icon-m)',
  md: 'var(--nf-icon-m)',
  lg: 'var(--nf-icon)',
};

/** The height a size stands for, as a CSS value (`var(--nf-control-s)` …). */
export function naifControlHeight(size: NaifControlSize): string {
  return HEIGHT[size];
}

/**
 * The icon size that goes with a control size, as a CSS value: 14 px at
 * `sm` and `md`, 16 px at `lg` — Naif's two control icon sizes.
 */
export function naifIconSize(size: NaifControlSize): string {
  return ICON[size];
}

/**
 * Sets the control size for everything inside it (UIStruct
 * `[strctControlSize]`, K-61):
 *
 *   <div naifControlSize="sm">
 *     <naif-field label="Filter" labelHidden><input naif-input /></naif-field>
 *     <naif-segmented [options]="views" />
 *     <button naif-button>Apply</button>
 *   </div>
 *
 * A row of controls agrees without each being told. A control that states
 * its own `size` wins; the nearest directive wins over one further out.
 * Controls find it through the injector; a button, which has no size of its
 * own to leave unset, reads the height it sets (`--naif-control-h`).
 */
@Directive({
  selector: '[naifControlSize]',
  host: { '[style.--naif-control-h]': 'height()' },
})
export class NaifControlSizeDirective {
  /** The size for the controls inside. */
  readonly naifControlSize = input<NaifControlSize, NaifControlSize | ''>('md', {
    // A bare attribute (`<div naifControlSize>`) is the default size.
    transform: (size) => size || 'md',
  });
  protected readonly height = computed(() => naifControlHeight(this.naifControlSize()));
}

/**
 * A control's size in force: its own, else the nearest `[naifControlSize]`
 * round it, else none (the control's default). Called in an injection
 * context.
 */
export function naifControlSizeOf(
  own: () => NaifControlSize | null | undefined,
): Signal<NaifControlSize | undefined> {
  const around = inject(NaifControlSizeDirective, { optional: true });
  return computed(() => own() || around?.naifControlSize() || undefined);
}
