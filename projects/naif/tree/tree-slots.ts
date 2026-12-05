import {
  DestroyRef,
  Directive,
  InjectionToken,
  TemplateRef,
  WritableSignal,
  inject,
} from '@angular/core';
import { NaifDropdown } from '@akcelik/naif/dropdown';
import { NaifTreeNodeData } from './tree-model';

/** What a tree's row action template is given. */
export interface NaifTreeRowActionContext {
  $implicit: NaifTreeNodeData;
  node: NaifTreeNodeData;
  /** "Actions for HV-DC2-N03". */
  label: string;
}

/**
 * The objects' menu (D-5), written once for the whole tree: put a
 * `naif-dropdown` in it with `naifTreeRowMenu`. The tree opens it for one object
 * at a time, and `let-node` is that object:
 *
 *   <naif-tree [nodes]="inventory">
 *     <ng-template naifTreeRowAction let-node>
 *       <naif-dropdown naifTreeRowMenu [title]="node.label">
 *         <button naifDropdownItem icon="migrate" (click)="migrate(node)">Live migrate…</button>
 *       </naif-dropdown>
 *     </ng-template>
 *   </naif-tree>
 *
 * The keyboard opens it with Shift+F10 or the Menu key on the active row;
 * Esc gives the focus back to the tree. The pointer has a quiet ⋯ at the
 * end of the row under it and of the active row, and the right button.
 * The ⋯ is never a tab stop: the tree is one (spec §14).
 */
@Directive({ selector: 'ng-template[naifTreeRowAction]' })
export class NaifTreeRowAction {
  /** @internal */
  readonly template = inject<TemplateRef<NaifTreeRowActionContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifTreeRowActionContext {
    return true;
  }
}

/** @internal Where a row menu tells its tree it is there. */
export const NAIF_TREE_ROW_MENU = new InjectionToken<WritableSignal<NaifDropdown | null>>(
  'NAIF_TREE_ROW_MENU',
);

/** Marks the `naif-dropdown` of a `naifTreeRowAction` template as the objects' menu. */
@Directive({ selector: 'naif-dropdown[naifTreeRowMenu]' })
export class NaifTreeRowMenu {
  constructor() {
    const slot = inject(NAIF_TREE_ROW_MENU, { optional: true });
    const menu = inject(NaifDropdown);
    slot?.set(menu);
    inject(DestroyRef).onDestroy(() => {
      if (slot?.() === menu) slot.set(null);
    });
  }
}
