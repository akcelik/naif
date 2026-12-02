import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { TreeSection } from './tree/tree.section';

/**
 * Phase 5, the tree (spec §14): the navigator's inventory, where depth is
 * told by thin joining lines rather than deep indents, and trouble rises to
 * the branch that hides it.
 */
@Component({
  selector: 'app-tree-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Fihrist, TreeSection],
  template: `
    <app-page
      label="Faz 5 · §14"
      heading="Ağaç"
      lead="Bir envanter derindir: veri merkezi, cluster, host, sanal makine. Ağaç bu derinliği büyük girintilerle değil, ince bağlantı çizgileriyle söyler; kapalı bir dalın içindeki sorun dalın kendisine yükselir, açmadan görülür. Bin iki yüz makinede de akıcıdır, klavyeyle baştan sona gezilir."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>30 px satır · 16 px seviye · line-divider bağlantı · sinyal sağda
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §14; kararlar K-14, K-16</p>
      </div>
      <app-fihrist route="agac" [entries]="entries" />
      <app-tree-section />
    </app-page>
  `,
})
export class TreePage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/agac');
}
