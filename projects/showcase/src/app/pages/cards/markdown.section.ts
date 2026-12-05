import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifMarkdown, NaifMarkdownToken, NaifMdToken, NaifTag } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const NOTE = `# Maintenance window, 6 December

HV-DC2-N04 and HV-DC2-N05 take **6 updates** each; the cluster keeps *one node* free
while a host restarts. Read the [runbook](/runbooks/patching) before you start, and the
[vendor's notes](https://learn.example.com/kb5044284) for KB5044284.

| Host | VMs | Downtime |
| :--- | ---: | ---: |
| HV-DC2-N04 | 12 | 0 s |
| HV-DC2-N05 | 9 | 0 s |

1. Drain the host: \`Suspend-ClusterNode -Drain\`
2. Install and restart
3. Resume it, then the next host

> Do not patch both hosts at once: the cluster loses its quorum.

---

Raw HTML stays text: <img src=x onerror="alert(1)">, and [this link](javascript:run) is only words.`;

const STREAM = `The check found two hosts behind. To bring them level, run:

\`\`\`powershell
Invoke-ClusterUpdate -Cluster DC2.TnD.CL.01 -Hosts HV-DC2-N05, HV-DC2-N06
Get-ClusterNode | Select Name, State`;

const PROSE = `Both hosts are level again. HV-DC2-N05 restarted at 14:02 and HV-DC2-N06 at
14:09; neither lost a VM. The next thing to check is`;

/** A host name in the text becomes an object chip. */
function hosts(text: string): NaifMdToken[] {
  const found: NaifMdToken[] = [];
  for (const m of text.matchAll(/HV-DC2-N\d\d/g))
    found.push({ start: m.index, length: m[0].length, token: 'host' });
  return found;
}

/** Decision K-54: Markdown as a tree of elements, never as HTML. */
@Component({
  selector: 'app-markdown-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifMarkdown, NaifMarkdownToken, NaifTag],
  template: `
    <section class="component" id="markdown" aria-labelledby="markdown-h">
      <div class="component__label nf-cetvel" lang="en">§5 · Markdown</div>
      <h2 id="markdown-h" class="component__title">Markdown</h2>
      <p class="component__lead">
        Bir modelin cevabı, bir sürüm notu, bir runbook adımı: Markdown, HTML olarak değil, bir
        öğeler ağacı olarak çizilir. Her söz sayfaya bir metin düğümü olarak gelir; ham HTML
        yazıldığı karakterlerle görünür, resim hiç yüklenmez. Bağlantı yalnızca açıkça http(s) ise
        yeni sekmede açılır; uygulama içi bir yol <code>(navigate)</code>'e verilir; ötekiler
        yazıldığı gibi söz kalır. Metnin başlıkları sayfanın ana hatlarını bozmasın diye aşağı
        çekilir. Akarken kapanmamış bir kod bloğu baştan koddur; satırın sonunda bir imleç durur ama
        yanıp sönmez.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Metin</b>14/400 <code>text-primary</code>; başlıklar 16/600, <code>#</code> h3 olur
          (<code>headingOffset</code> 2)
        </p>
        <p class="nf-note">
          <b>Bağlantı</b>accent ve altı çizili; renksiz de ayrılır. Dış bağlantıda
          <code>external</code> ikonu ve "(opens in a new tab)"
        </p>
        <p class="nf-note">
          <b>Blok</b>kod <code>naif-code</code>, sarılı; tablo <code>line-rule</code> satırları;
          alıntı 1 px <code>line-rule-strong</code> ile içeride
        </p>
        <p class="nf-note">
          <b>Güvenlik</b>innerHTML yok (K-40); her döngü sınırlı: 256 KiB, 20 000 satır, 8 düzey
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §5, §19; K-40, K-45, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir bakım notu"
        description="Başlık, vurgu, iki bağlantı, sağa yaslı sayılarıyla bir tablo, numaralı bir liste, bir alıntı ve bir çizgi. Sonda ham HTML ve javascript: bağlantısı yalnızca söz kalır. Sunucu adları bir token çözücüyle nesne etiketine döner. İlk bağlantı burada odakta, data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="text" [appForceState]="{ '.naif-markdown__link': 'focus' }">
            <naif-markdown [source]="note" [tokens]="hosts" (navigate)="went.set($event)">
              <ng-template naifMarkdownToken="host" let-text>
                <naif-tag>{{ text }}</naif-tag>
              </ng-template>
            </naif-markdown>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Akan bir cevap"
        description="Cevap daha gelirken kapanmamış kod bloğu baştan koddur, paragraf olarak yanıp sonra koda dönmez. Yazılan bir paragrafın sonunda imleç durur; Naif'in üç hareketi dışında bir şey kıpırdamaz, imleç yanıp sönmez."
      >
        <ng-template>
          <div class="text">
            <naif-markdown [source]="stream" streaming />
            <naif-markdown [source]="prose" streaming />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMarkdown"
        [rows]="[
          ['naif-markdown', 'component', '—', 'Markdown, öğeler ağacı olarak'],
          ['source', 'string', '—', 'Okunacak Markdown'],
          ['tree', 'NaifMdBlock[] | null', 'null', 'Başka yerde okunmuş ağaç'],
          ['streaming', 'boolean', 'false', 'Hâlâ geliyor: açık blok kod, sonda imleç'],
          ['headingOffset', 'number', '2', 'Başlıklar bu kadar aşağı çekilir'],
          ['linkPolicy', '(href) => external | internal | null', 'null', 'Bağlantı kuralı'],
          ['tokens', 'NaifMdTokenizer | null', 'null', 'Düz metinden token: nesne etiketi'],
          ['breaks', 'boolean', 'false', 'Tek satır sonu bir kırılma'],
          ['newTabLabel', 'string', 'NaifText.newTab', 'Dış bağlantıdan sonra duyulan'],
          ['(navigate)', 'string', '—', 'Uygulama içi bir bağlantı izlendi'],
          ['ng-template[naifMarkdownToken]', 'slot', '—', 'Bir token türünün çizimi'],
          [
            'inheritedTokens',
            'readonly NaifMarkdownToken[]',
            '[]',
            'Kendi şablonu olmayan iç markdown’a dışarıdan verilen token çizimleri',
          ],
          ['naifParseMarkdown()', '(source, options) => NaifMdBlock[]', '—', 'Okuyucunun kendisi'],
          [
            'naifClassifyHref()',
            '(href) => external | internal | null',
            '—',
            'Bağlantı ne yapabilir',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .text {
        display: grid;
        gap: 24px;
        max-width: 640px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class MarkdownSection {
  protected readonly note = NOTE;
  protected readonly stream = STREAM;
  protected readonly prose = PROSE;
  protected readonly hosts = hosts;
  protected readonly went = signal('');
}
