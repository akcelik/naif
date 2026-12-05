import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifButton, NaifCommandItem, NaifCommandPalette } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** What a search for "sql-prd" finds across three products. */
const FOUND: NaifCommandItem[] = [
  {
    id: 'vm-1',
    label: 'SQL-PRD-01',
    section: 'Compute',
    group: 'Virtual machine',
    icon: 'vm',
    description: 'HV-DC2-N03 · 8 vCPU · 32 GB',
    badge: { label: 'Running', status: 'success' },
  },
  {
    id: 'vm-2',
    label: 'SQL-PRD-02',
    section: 'Compute',
    group: 'Virtual machine',
    icon: 'vm',
    description: 'HV-DC2-N04 · 8 vCPU · 32 GB',
    badge: { label: 'Saved', status: 'warning' },
  },
  {
    id: 'bk-1',
    label: 'SQL-PRD-01 nightly',
    section: 'Backup',
    group: 'Backup job',
    icon: 'backup',
    badge: { label: 'Failed', status: 'critical' },
  },
  {
    id: 'dr-1',
    label: 'SQL-PRD failover',
    section: 'Site Recovery',
    group: 'Recovery plan',
    icon: 'replicate',
    badge: { label: 'DC3' },
  },
];

/** The console's commands and places, for the live palette. */
const COMMANDS: NaifCommandItem[] = [
  { id: 'migrate', label: 'Live migrate', group: 'Actions', icon: 'migrate', hint: 'G M' },
  { id: 'checkpoint', label: 'Create checkpoint', group: 'Actions', icon: 'snapshot', hint: 'G C' },
  { id: 'maintenance', label: 'Enter maintenance mode', group: 'Actions', icon: 'maintenance' },
  {
    id: 'certificate',
    label: 'Renew certificate',
    group: 'Actions',
    icon: 'certificate',
    keywords: ['tls', 'ssl'],
  },
  { id: 'hosts', label: 'Go to hosts', group: 'Navigate', icon: 'host', keywords: ['nodes'] },
  { id: 'vms', label: 'Go to virtual machines', group: 'Navigate', icon: 'vm', keywords: ['vm'] },
  { id: 'volumes', label: 'Go to volumes', group: 'Navigate', icon: 'csv', keywords: ['csv'] },
  { id: 'networks', label: 'Go to networks', group: 'Navigate', icon: 'net', keywords: ['vlan'] },
  {
    id: 'kamer',
    label: 'Switch to Kamer',
    group: 'Theme',
    icon: 'moon',
    keywords: ['dark', 'appearance'],
  },
  { id: 'sems', label: 'Switch to Şems', group: 'Theme', icon: 'sun', keywords: ['light'] },
];

/** §17: the command palette, Ctrl K over everything (K-52). */
@Component({
  selector: 'app-command-palette-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifCommandPalette],
  template: `
    <section class="component" id="command-palette" aria-labelledby="command-palette-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Command palette</div>
      <h2 id="command-palette-h" class="component__title">Komut paleti</h2>
      <p class="component__lead">
        Konsolun yapabildiği ve gösterebildiği her şey için tek bir alan: Ctrl K (⌘K) her yerden
        açar, yazılan sorgu eylemleri ve yerleri bulur, Enter seçer. Sonuçlar ürünlerine göre
        bölümlenir; aranan şey etiketidir, grubu sona çekilir ve önce o yer verir. Bu kitabın kendi
        araması aynı sıralamayla bulur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>640 px (<code>dialog-w-m</code>); pencerenin yedide biri kadar aşağıda; en
          fazla <code>60vh</code>, yalnız liste kayar
        </p>
        <p class="nf-note">
          <b>Satır</b>menünün satırı; imleç tonu <code>surface-hover</code>, klavyenin yeri içe
          dönük hâle
        </p>
        <p class="nf-note">
          <b>Sıra</b>etiketin kendisi · başı · bir kelimenin başı · içi; sonra grup, bölüm, anahtar
          kelime
        </p>
        <p class="nf-note">
          <b>Durum</b>yükleniyor: listenin üstünde çizgi ya da yerinde durum; eşleşme yok: durumun
          tek satırı
        </p>
        <p class="nf-note">
          <b>Erişim</b>combobox + listbox; bölüm adlı <code>group</code>; odak alanda kalır
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Üç üründe bir arama"
        description="“sql-prd” sorgusu: Compute, Backup ve Site Recovery bölümleri, her satırda glif, etiket, ikinci satır, durum ve grup. İlk satır klavyenin yeri; yerinde çizildi."
      >
        <ng-template>
          <naif-command-palette inline [items]="found" query="sql-prd" />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yükleniyor ve eşleşme yok"
        description="Sunucunun cevabı yolda: elde sonuç varken listenin üstünde yükleme çizgisi koşar, satırlar yerinden oynamaz; hiç sonuç yokken durum “Searching…” der. Eşleşme yoksa durumun tek satırı ve Clear."
      >
        <ng-template>
          <div class="stack">
            <naif-command-palette
              inline
              [items]="found.slice(0, 2)"
              [filter]="false"
              loading
              query="sql-prd"
            />
            <naif-command-palette inline [items]="[]" [filter]="false" loading query="sql-prd" />
            <naif-command-palette inline [items]="commands" query="zzz" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Canlı"
        description="Gerçek palet: ↓ ↑ satırlar arasında döner, Home ve End uçlara gider, Enter seçer ve kapatır, Esc kapatır; odak açana döner. Bu kitapta Ctrl K kitabın aramasınındır, palet butonla açılır."
      >
        <ng-template>
          <button naif-button icon="search" (click)="open.set(true)">Open command palette</button>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
          <naif-command-palette
            [items]="commands"
            [(open)]="open"
            [hotkey]="false"
            (select)="said.set('Seçildi: ' + $event.label + '.')"
          />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifCommandPalette"
        [rows]="[
          ['items', 'NaifCommandItem[]', '[]', 'Bulunabilecek komutlar ve yerler'],
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; [(open)]'],
          ['query', 'model<string>', '—', 'Yazılan; her açılışta boşalır'],
          ['hotkey', 'boolean', 'true', 'Ctrl K ve ⌘K açar ve kapatır'],
          ['placeholder', 'string', 'Type a command or search…', 'Alanın yer tutucusu ve adı'],
          ['emptyText', 'string', 'No matches for', 'Eşleşme yokken sorgudan önce'],
          ['maxResults', 'number', '50', 'En fazla satır'],
          ['filter', 'boolean', 'true', 'false: sunucunun sonucu olduğu gibi'],
          ['sectionOrder', 'string[]', '[]', 'Bölümlerin sırası; kalanı geldiği gibi'],
          ['loading', 'boolean', 'false', 'Sonuçlar yolda: çizgi ya da durum'],
          ['loadingText', 'string', 'Searching…', 'Yüklenirken söylenen'],
          ['inline', 'boolean', 'false', 'Yerinde, kipsiz çizim; yalnız belge ve test için'],
          ['(select)', 'NaifCommandItem', '—', 'Enter ya da basışla seçilen; palet kapanmıştır'],
          ['close()', 'method', '—', 'Kapatır; odak açana döner'],
          [
            'NaifCommandItem',
            '{ id, label, group?, section?, badge?, description?, icon?, hint?, keywords?, data? }',
            '—',
            'badge: { label, status? } — status bir durumdur, yoksa etiket',
          ],
          ['naifCommandMatch(q, label, keys)', '{ score, by } | null', '—', 'Sıralamanın kendisi'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: grid;
        gap: 40px;
      }
      .said {
        min-height: 1.4em;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class CommandPaletteSection {
  protected readonly found = FOUND;
  protected readonly commands = COMMANDS;
  protected readonly open = signal(false);
  protected readonly said = signal('');
}
