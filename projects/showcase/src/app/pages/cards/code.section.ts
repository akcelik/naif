import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifButton, NaifCode, NaifDialog, NaifDialogFooter } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const CLOUD_INIT = `#cloud-config
hostname: web-03
fqdn: web-03.corp.example
timezone: Etc/UTC
users:
  - name: ops
    groups: [wheel]
    shell: /bin/bash
package_update: true
packages: [chrony, nfs-utils]
runcmd:
  - [systemctl, enable, --now, chronyd]
`;

const JOIN = `Test-Cluster -Node HV-DC2-N06 -Include Inventory, Network
Add-ClusterNode -Cluster DC2.TnD.CL.01 -Name HV-DC2-N06
`;

const LOG = `2026-12-03T11:40:02Z INFO  migration 7f3c started: SQL-PRD-01 from HV-DC2-N02 to HV-DC2-N04, 64 GB of memory, live
2026-12-03T11:40:09Z INFO  memory pass 1: 64.0 GB copied in 6.8 s (9.4 GB/s)
2026-12-03T11:40:15Z INFO  memory pass 2: 7.9 GB dirty, copied in 0.9 s
2026-12-03T11:40:52Z WARN  memory pass 3: dirty rate 1.2 GB/s above the 0.8 GB/s threshold; the guest is slowed by 20% until the pass ends
2026-12-03T11:41:30Z INFO  memory pass 4: 0.6 GB dirty, copied in 0.1 s
2026-12-03T11:41:31Z INFO  storage: VHDX stays on DC2.CSV.Prd.Int.T01.L001, no copy
2026-12-03T11:41:31Z INFO  guest paused for the last pass
2026-12-03T11:41:31Z INFO  guest resumed on HV-DC2-N04
2026-12-03T11:41:52Z INFO  migration 7f3c done: downtime 212 ms, 4 memory passes, 72.5 GB moved
`;

const KEY =
  'ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQRWp8QRRNVgUSewIdSM4e9E/avqYJ5p8RIkXL5bwnNv7ZwrdtE5xoJLMO7AgsUkBbxrn2URhpFgXAVFHIY7Lg776HqYneobuez7OkQZepD37oX+k1WSegyQQ/f7afbEs1amLVYSSVdI0Wj2IP4YOc5wef24uooYXFSVFNKy4Cn0cMZvHeGgCf6pO2XJ5HdHAzVEX4PqWghPSpOX4HJv0FmPhD2HoYLJw2yBDkFxCxIfpky5opFaqyqcG1ctvZ5mOm1UdhxGbiYCm1huIHElKXpNX4sWo7Ul1w4pM30PTwZOyFibUArmmXCN7Zo9vqd6bOlqoOO+iTOuU5DwwVn8le ops@bastion';

/** Decision K-45: text to be read as it is written. */
@Component({
  selector: 'app-code-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifButton, NaifCode, NaifDialog, NaifDialogFooter],
  template: `
    <section class="component" id="code" aria-labelledby="code-h">
      <div class="component__label nf-cetvel" lang="en">§19 · Code</div>
      <h2 id="code-h" class="component__title">Kod</h2>
      <p class="component__lead">
        Yazıldığı gibi okunacak metin: bir yapılandırma dosyası, çalıştırılacak bir komut, bir
        anahtar, bir isteğin gövdesi, bir günlüğün satırları. Hata durumunun kod kutusunun
        büyümüş hâlidir: zeminin tonunda, çerçeveyle kapanan mono metin. Adı ya da dili varsa
        üstüne bir band şerit gelir; ad kendi harfiyle yazılır, çünkü bir dosyanın adı büyütülünce
        başka bir ad olur. Kopyala butonu ya şeridin sonunda ya da başsız kutunun köşesinde, kendi
        kolonunda durur; hiçbir sözün üstüne binmez. Dilin renkleri yoktur: Naif'te renk durumdur,
        kırmızı bir söz hata diye okunur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b><code>surface-ground</code>, 1 px <code>line-frame</code>; hata durumunun kod
          kutusu (§19)
        </p>
        <p class="nf-note">
          <b>Baş</b>band şerit, en az 40 px, altında <code>line-frame</code>; ad 12.5/500 kendi
          harfiyle, dil LABEL <code>text-tertiary</code>; kopyala 28 px ghost, sonda
        </p>
        <p class="nf-note">
          <b>Metin</b>mono 12.5 <code>text-primary</code>, iç boşluk 12 16; satır numarası
          <code>text-tertiary</code>, 12 px ara; çizilir, seçilmez, kopyalanmaz
        </p>
        <p class="nf-note">
          <b>Başsız</b>kopyala kendi kolonunda, ilk satırın ortasında, köşeye üstten ve yandan eşit
          uzak
        </p>
        <p class="nf-note">
          <b>Uzun</b>satır yana kayar, numaralar yerinde kalır; <code>wrap</code> her yerden kırar,
          numarasız. <code>maxLines</code> kadar satırdan sonra kayar
        </p>
        <p class="nf-note">
          <b>Odak</b>sığmayan metin klavyeyle kaydırılsın diye odak alır: içe dönük hâle (K-14)
        </p>
        <p class="nf-note">
          <b>Yön</b>kod her dilde soldan sağa; baş ve kopyala sayfanın yönünde
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §4, §5, §19; K-45</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir dosya: adı, dili, satırları"
        description="Bir sanal makinenin ilk açılış yapılandırması. Şeritte dosyanın adı kendi harfiyle, yanında dili LABEL olarak, sonda kopyala. Satır numaraları çizilir: metni seçip kopyalayan numaraları almaz, ekran okuyucu onları okumaz."
      >
        <ng-template>
          <naif-code
            class="wide"
            [code]="cloudInit"
            label="cloud-init.yaml"
            language="yaml"
            lineNumbers
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Pencerede bir komut"
        description="Adı olmayan kısa bir metin şerit taşımaz: kopyala butonu kutunun köşesinde, kendi kolonunda durur. Pencerenin yüzeyinde kutu zeminin tonuyla bir basamak içeride okunur."
      >
        <ng-template>
          <naif-dialog inline heading="Add HV-DC2-N06 to DC2.TnD.CL.01" size="m">
            <p class="ask">Run these on HV-DC2-N06, as an administrator, then come back:</p>
            <naif-code [code]="join" />
            <naif-dialog-footer>
              <button naif-button variant="quiet">Cancel</button>
              <button naif-button variant="primary">Check HV-DC2-N06</button>
            </naif-dialog-footer>
          </naif-dialog>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Uzun satırlar: kayar ya da kırılır"
        description="Bir göçün günlüğü altı satırdan sonra kayar; uzun satırlar yana kayar, numaralar yerinde kalır. Sığmayan metin klavyeyle kaydırılabilsin diye odak alır: burada odak data-naif-state ile sabitlendi. Bir açık anahtar ise bölünemez bir sözdür: wrap onu kutunun kenarında, herhangi bir yerinden kırar."
      >
        <ng-template>
          <div class="stack" [appForceState]="{ '.log .naif-code__scroll': 'focus' }">
            <naif-code
              class="log"
              [code]="log"
              label="Migration 7f3c"
              language="log"
              lineNumbers
              [maxLines]="6"
            />
            <naif-code [code]="key" label="authorized_keys" wrap />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifCode"
        [rows]="[
          ['naif-code', 'component', '—', 'Yazıldığı gibi okunacak metin; mono, zeminin tonunda'],
          ['code', 'string', 'zorunlu', 'Metin; kopyala onu olduğu gibi kopyalar'],
          ['label', 'string', '—', 'Şeritteki ad: dosya adı, Request body; kendi harfiyle'],
          ['language', 'string', '—', 'Şeritteki dil, LABEL: yaml, json, powershell'],
          ['copyable', 'boolean', 'true', 'Kopyala butonu'],
          ['wrap', 'boolean', 'false', 'Satırı kenarda, her yerden kırar; numarasız'],
          ['lineNumbers', 'boolean', 'false', 'Satır numaraları; çizilir, kopyalanmaz'],
          ['maxLines', 'number | null', 'null', 'Bu kadar satırdan sonra kayar'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .wide {
        max-width: 640px;
      }
      .stack {
        display: grid;
        gap: 24px;
        max-width: 640px;
      }
      .ask {
        margin: 0 0 12px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class CodeSection {
  protected readonly cloudInit = CLOUD_INIT;
  protected readonly join = JOIN;
  protected readonly log = LOG;
  protected readonly key = KEY;
}
