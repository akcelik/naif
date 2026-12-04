import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField, NaifRating } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One rating shown in one state: hover and focus are held by data-naif-state. */
interface Shown {
  label: string;
  force: 'hover' | 'focus' | null;
  control: FormControl<number | null>;
  error?: string;
  readonly?: boolean;
}

/** Decision K-56: a score out of a few stars — how a runbook, a template, a change went. */
@Component({
  selector: 'app-rating-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifField, NaifRating, ReactiveFormsModule],
  template: `
    <section class="component" id="rating" aria-labelledby="rating-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Rating</div>
      <h2 id="rating-h" class="component__title">Puan</h2>
      <p class="component__lead">
        Birkaç yıldızdan bir puan: bir runbook'un, bir şablonun, bir değişikliğin nasıl geçtiği.
        Yıldızlar bir radyo grubudur; Tab ona bir kez girer, oklar yıldızdan yıldıza yürür, seçili
        yıldıza yeniden basmak puanı siler. Yıldız ikon setinin çizgisidir; seçilenler etkileşimin
        mavisinde, soluk mavi bir zeminle dolar. Yalnız okunan bir puan mürekkeptedir: seçilecek bir
        şey değil, söylenen bir şeydir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yıldız</b>16 ızgarada çizgi, 1.3 kalınlık; boş <code>text-tertiary</code>, seçili
          <code>accent</code> ve <code>fill-accent-plate-hover</code>
        </p>
        <p class="nf-note">
          <b>Okunur</b><code>text-secondary</code> çizgi, <code>fill-plate-pressed</code> dolgu
        </p>
        <p class="nf-note">
          <b>Hata</b><code>status-critical</code> çizgi, <code>fill-critical-quiet</code> dolgu
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>radiogroup</code> + <code>radio</code>; tek sekme durağı, oklar sağdan
          sola döner; her yıldız "3 of 5" diye adlanır
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct rating; K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Puanın durumları"
        description="Alanın içinde dinlenirken, imleç üstündeyken, odaktayken, hatalı, yalnız okunur ve kapalı. Alanın etiketi grubu adlandırır."
      >
        <ng-template>
          <div class="states">
            @for (s of shown; track s.label) {
              <div class="state">
                <span class="state__name" lang="en">{{ s.label }}</span>
                <naif-field
                  label="Runbook quality"
                  [error]="s.error ?? ''"
                  [attr.data-naif-state]="s.force"
                >
                  <naif-rating [formControl]="s.control" [readonly]="!!s.readonly" />
                </naif-field>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Boy ve yıldız sayısı"
        description="On yıldızlık bir ölçek ve daha büyük yıldızlar; alansız bir puan adını ariaLabel ile alır. Yıldızların adları sayfanın diline göre verilebilir."
      >
        <ng-template>
          <div class="column">
            <naif-rating ariaLabel="Change risk" [max]="10" [formControl]="risk" />
            <naif-rating ariaLabel="Template fit" [size]="24" [formControl]="fit" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifRating"
        [rows]="[
          ['formControl · ngModel', 'number', '0', 'Puan; 0 hiçbiri (ControlValueAccessor)'],
          ['max', 'number', '5', 'Yıldız sayısı'],
          ['size', 'number', '18', 'Yıldızın boyu, px'],
          ['readonly', 'boolean', 'false', 'Okunur: mürekkepte, seçilemez, aria-readonly'],
          ['ariaLabel', 'string', 'Rating', 'Alansızken grubun adı'],
          ['starAriaLabel', '(star, max) => string', '“3 of 5”', 'Her yıldızın adı'],
          ['disabled', 'boolean', 'false', 'Kapalı; formun disable() çağrısı da kapatır'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .states {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 20px 16px;
      }
      .state {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .state__name {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .column {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 16px;
        min-width: 0;
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 720px) {
        .states {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class RatingSection {
  protected readonly shown: Shown[] = [
    { label: 'rest', force: null, control: new FormControl(3) },
    { label: 'hover', force: 'hover', control: new FormControl(3) },
    { label: 'focus', force: 'focus', control: new FormControl(3) },
    {
      label: 'error',
      force: null,
      control: new FormControl(0),
      error: 'Rate the runbook before you close the change.',
    },
    { label: 'readonly', force: null, control: new FormControl(4), readonly: true },
    { label: 'disabled', force: null, control: new FormControl({ value: 2, disabled: true }) },
  ];
  protected readonly risk = new FormControl(3);
  protected readonly fit = new FormControl(4);
}
