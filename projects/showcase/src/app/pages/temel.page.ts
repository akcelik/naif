import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Page } from '../ui/page';
import { ColorPage } from './color.page';
import { TypePage } from './type.page';

/** Phase 1: colour, line and type (spec §3–§6). */
@Component({
  selector: 'app-temel-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, ColorPage, TypePage],
  template: `
    <app-page
      label="Temel · §3–§6 · Faz 1"
      heading="Renk, çizgi ve yazı"
      lead="Üç yüzey, dört çizgi görevi, dört metin tonu ve on üç yazı rolü. Değerlerin tek kaynağı naif-tokens.json; kütüphanenin CSS'i ondan üretilir ve kapı her ikisinin bayt bayt aynı olduğunu doğrular. Her token Şems'teki ve Kamer'deki, yani açık ve koyu temadaki değerini tek satırda taşır."
    >
      <app-color-sections />
      <app-type-sections />
    </app-page>
  `,
})
export class TemelPage {}
