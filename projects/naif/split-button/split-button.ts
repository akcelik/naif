import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  type InputSignal,
} from '@angular/core';
import { NaifButton, NaifButtonGroup } from '@akcelik/naif/button';
import {
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  type NaifMenuItem,
} from '@akcelik/naif/dropdown';
import type { NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/**
 * An action and its variants (UIStruct `strct-split-button`): "Deploy ▾ →
 * Deploy with snapshot · Deploy paused". The split of spec §7 — the action's
 * plate and a square chevron beside it, a hair of the surface between them,
 * both in the primary's quiet accent tint (K-7) — the chevron opening a
 * Naif menu of the variants at its end.
 *
 *   <naif-split-button label="Deploy" icon="start" [items]="variants"
 *                      (action)="deploy()" (select)="deploy($event)" />
 *
 * The action's plate says `(action)`; an entry of the menu says which
 * (`select`, and UIStruct's `picked`). The entries' own `action` is not run
 * here, as in UIStruct: the page decides. An unavailable entry is reached
 * and says why (`hint`), never chosen; dividers divide.
 *
 * `disabled` takes both plates out of use; `disabledReason` says why in the
 * Naif tooltip, and then they keep their tab stop (`aria-disabled`), as the
 * button does (K-64). The chevron's name is `menuLabel` and the action's
 * ("More actions: Deploy"); the pointer reads it in the tooltip. `solid` is
 * UIStruct's filled look: every Naif plate is solid already, so it adds no
 * fill (K-7).
 */
@Component({
  selector: 'naif-split-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NaifButton,
    NaifButtonGroup,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifDropdownTrigger,
    NaifTooltip,
  ],
  template: `<naif-button-group split>
      <button
        naif-button
        variant="primary"
        class="naif-split-button__action"
        [icon]="icon()"
        [disabled]="disabled()"
        [disabledReason]="disabledReason()"
        (click)="action.emit()"
      >
        {{ label() }}
      </button>
      <button
        naif-button
        variant="primary"
        class="naif-split-button__more"
        icon="chev-d"
        iconOnly
        [disabled]="disabled()"
        [disabledReason]="disabledReason()"
        [naifDropdownTrigger]="menu"
        [attr.aria-label]="moreLabel()"
        [naifTooltip]="moreLabel()"
      ></button>
    </naif-button-group>
    <naif-dropdown #menu align="end">
      @for (item of items(); track $index) {
        @if (item.divider) {
          <naif-dropdown-divider />
        } @else {
          <button
            naifDropdownItem
            [icon]="item.icon"
            [critical]="!!item.critical"
            [disabled]="!!item.disabled"
            [hint]="item.hint ?? ''"
            (click)="choose(item)"
          >
            {{ item.label }}
          </button>
        }
      }
    </naif-dropdown>`,
  host: { class: 'naif-split-button' },
  styles: `
    .naif-split-button {
      display: inline-flex;
      vertical-align: middle;
    }
  `,
})
export class NaifSplitButton {
  protected readonly text = inject(NAIF_TEXT);

  /** The action's words. */
  readonly label = input.required<string>();
  /** The variants: entries of a Naif menu (`NaifMenuItem`); `children` are not opened. */
  readonly items = input<readonly NaifMenuItem[]>([]);
  /** A Naif icon name before the action's words. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /** UIStruct's filled look. Every Naif plate is solid already: no fill is added (K-7). */
  readonly solid = input(false, { transform: booleanAttribute });
  /** Both plates out of use. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Why, while `disabled`: said in the Naif tooltip; the plates keep their tab stop (K-64). */
  readonly disabledReason = input('');
  /** The chevron's name, before the action's words. Unset: `NaifText.moreActions`. */
  readonly menuLabel = input('');

  /** The action's plate was pressed. */
  readonly action = output<void>();
  /** An entry of the menu was chosen. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- the canonical name (K-62); the split button holds no field whose native event could reach it
  readonly select = output<NaifMenuItem>();
  /** UIStruct's name for {@link select}. */
  readonly picked = output<NaifMenuItem>();

  /** The chevron's name: "More actions: Deploy". */
  protected readonly moreLabel = computed(
    () => `${this.menuLabel() || this.text.moreActions}: ${this.label()}`,
  );

  protected choose(item: NaifMenuItem): void {
    if (item.disabled) return;
    this.select.emit(item);
    this.picked.emit(item);
  }
}
