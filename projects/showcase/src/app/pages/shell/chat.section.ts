import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifChatAttachment,
  NaifChatAuthor,
  NaifChatComposer,
  NaifChatMessage,
  NaifChatMessageActions,
  NaifChatThread,
  NaifStack,
  NaifStackItem,
  NaifBadge,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface Line {
  author: NaifChatAuthor;
  words: string;
  time?: Date;
}

/** Decision K-55: an assistant's panel, built from the library as every panel is. */
@Component({
  selector: 'app-chat-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifChatAttachment,
    NaifChatComposer,
    NaifChatMessage,
    NaifChatMessageActions,
    NaifChatThread,
    NaifStack,
    NaifStackItem,
    NaifBadge,
  ],
  template: `
    <section class="component" id="chat" aria-labelledby="chat-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Chat</div>
      <h2 id="chat-h" class="component__title">Sohbet</h2>
      <p class="component__lead">
        İki ya da daha çok yazarın mesajlarından bir konu: bir asistan paneli, kütüphaneden her
        panel gibi kurulur. Kullanıcının mesajı sonda plakanın üstünde durur, asistanınki başta
        sheet’in üstünde düz metindir; sistem satırı küçük, sessiz ve ortadadır. Asistan yazarken
        sözü ve 2 px yükleme çizgisi son mesajın ardında durur; zıplayan noktalar ve yanıp sönen
        imleç yok, kıpırdayan tek şey yükleme çizgisidir. Yazma kutusu metinle büyür; Enter yollar,
        Shift+Enter satır kırar; yanıt akarken buton Durdur olur ve taslak açık kalır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Mesaj</b>kullanıcınınki <code>fill-plate</code>, 8 · 12; işaret küçük avatar (28 px),
          baş harfler ya da simge; ad 12/600, saat mono
        </p>
        <p class="nf-note">
          <b>Yazma</b>alanla butonu tek plakada (K-8): imleçte koyulaşır, yazarken accent’in soluk
          plakası; buton birincil s, yukarı ok
        </p>
        <p class="nf-note">
          <b>Erişim</b>konu <code>role="log"</code>, kibar; mesaj yazarıyla adlı bir
          <code>article</code>; akan yanıt <code>aria-busy</code>, bitince bir kez okunur
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-chat-*</code>; K-55</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir kümenin asistanı"
        description="Kullanıcı bir konağın neden kritik olduğunu soruyor; asistan bir kart ve bir eylem satırıyla yanıtlıyor, sistem bir satır düşüyor. Yazma kutusu canlı: bir soru yollayın, asistan akarak yanıtlar; Durdur yanıtı keser."
      >
        <ng-template>
          <div class="panel">
            <naif-chat-thread class="thread" label="Assistant conversation" [loading]="thinking()">
              <naif-chat-message author="system"
                >Conversation started for DC2.TnD.CL.01</naif-chat-message
              >
              <naif-chat-message author="user" name="Ayşe Demir" [time]="at">
                Why is HV-DC2-N05 critical?
              </naif-chat-message>
              <naif-chat-message author="assistant" avatarIcon="ai" [time]="at">
                <p>
                  HV-DC2-N05 stopped answering heartbeats at 11:42. Its 14 virtual machines are
                  being restarted on the other nodes.
                </p>
                <naif-stack naifChatAttachment>
                  <div naif-stack-item label="Host">HV-DC2-N05</div>
                  <div naif-stack-item label="State">
                    <naif-badge status="critical">Not responding</naif-badge>
                  </div>
                  <div naif-stack-item label="VMs moved">9 of 14</div>
                </naif-stack>
                <span naifChatMessageActions>
                  <button naif-button variant="flat" size="sm" icon="copy">Copy</button>
                  <button naif-button variant="flat" size="sm" icon="maintenance">
                    Put in maintenance
                  </button>
                </span>
              </naif-chat-message>
              @for (line of lines(); track $index) {
                <naif-chat-message
                  [author]="line.author"
                  [avatarIcon]="line.author === 'assistant' ? 'ai' : ''"
                  [streaming]="$last && streaming()"
                  [time]="line.time ?? null"
                  >{{ line.words }}</naif-chat-message
                >
              }
            </naif-chat-thread>
            <naif-chat-composer
              class="composer"
              placeholder="Ask about this cluster"
              [loading]="streaming()"
              (send)="ask($event)"
              (stop)="stop()"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yazma kutusunun hâlleri"
        description="Boş: yollanacak bir şey yok. Bir taslak, klavyenin odağında (data-naif-state). Yanıt akarken: buton Durdur, taslak açık. Kapalı: ne yazılır ne yollanır."
      >
        <ng-template>
          <div class="composers">
            <naif-chat-composer placeholder="Ask about this cluster" />
            <naif-chat-composer
              value="Which VMs are still on HV-DC2-N05?"
              data-naif-state="focus"
            />
            <naif-chat-composer value="And the storage?" [loading]="true" />
            <naif-chat-composer placeholder="The assistant is not available" [disabled]="true" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifChatThread"
        [rows]="[
          ['naif-chat-thread', 'component', '—', 'role=log; içerik mesajlar; kendi kayar'],
          ['loading', 'boolean', 'false', 'Asistan yazıyor: sözü ve yükleme çizgisi'],
          ['label', 'string', 'Conversation', 'Konunun adı'],
          ['typingLabel', 'string', 'Assistant is typing', 'Yazarken sözü'],
          ['autoScroll', 'boolean', 'true', 'En yeniyi görünür tutar; okur yukarıdaysa bırakır'],
          ['naif-chat-message', 'component', '—', 'role=article, yazarıyla adlı'],
          ['author', 'user · assistant · system', 'assistant', 'Yazan'],
          ['name · avatarIcon', 'string · NaifIconKey', '—', 'Yazarın adı; işarette simge'],
          ['streaming', 'boolean', 'false', 'Yanıt akıyor: aria-busy, altında çizgi'],
          [
            'time · timeFormat',
            'Date · (d) => string',
            'null',
            'Saat; kullanıcının diliminde, UTC tooltip’te',
          ],
          [
            'authorNames',
            'Record<NaifChatAuthor, string>',
            'null',
            'Adsız yazarın adı; boşsa “You”…',
          ],
          [
            '[naifChatAttachment] · [naifChatMessageActions]',
            'directive',
            '—',
            'Mesajın kartı; altındaki sessiz satır',
          ],
          ['naif-chat-composer', 'component', '—', 'Yazma kutusu'],
          ['value', 'string (model)', '—', 'Taslak'],
          ['placeholder · label', 'string', '— · Message', 'Alanın yer tutucusu ve adı'],
          [
            'disabled · sendDisabled · loading',
            'boolean',
            'false',
            'Kapalı; yalnız yollama kapalı; yanıt akıyor (Durdur)',
          ],
          ['maxRows', 'number', '8', 'Kaydırmadan önce en çok satır'],
          ['sendLabel · stopLabel', 'string', 'Send · Stop', 'Butonun adları'],
          ['(send) · (stop)', 'string · void', '—', 'Taslak yollandı; yanıt durdurulsun'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .panel {
        display: flex;
        flex-direction: column;
        width: 560px;
        max-width: 100%;
        height: 560px;
        background: var(--nf-surface-sheet);
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }
      .thread {
        flex: 1 1 auto;
      }
      .composer {
        padding: 12px;
        border-top: 1px solid var(--nf-line-row);
      }
      .composers {
        display: grid;
        gap: 16px;
        width: 480px;
        max-width: 100%;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ChatSection {
  protected readonly at = new Date(Date.UTC(2026, 11, 4, 9, 44));
  protected readonly lines = signal<Line[]>([]);
  protected readonly thinking = signal(false);
  protected readonly streaming = signal(false);
  private timers: ReturnType<typeof setTimeout>[] = [];

  protected ask(words: string): void {
    this.lines.update((l) => [...l, { author: 'user', words, time: new Date() }]);
    this.thinking.set(true);
    const reply =
      'Three virtual machines are still on HV-DC2-N05: SQL-PRD-01, APP01 and WEB-03. ' +
      'They will move once the cluster drains the host.';
    this.timers.push(
      setTimeout(() => {
        this.thinking.set(false);
        this.streaming.set(true);
        this.lines.update((l) => [...l, { author: 'assistant', words: '', time: new Date() }]);
        const words = reply.split(' ');
        words.forEach((w, i) =>
          this.timers.push(
            setTimeout(
              () => {
                this.lines.update((l) => {
                  const last = l.at(-1)!;
                  return [...l.slice(0, -1), { ...last, words: `${last.words} ${w}`.trim() }];
                });
                if (i === words.length - 1) this.streaming.set(false);
              },
              120 * (i + 1),
            ),
          ),
        );
      }, 900),
    );
  }

  protected stop(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.thinking.set(false);
    this.streaming.set(false);
  }
}
