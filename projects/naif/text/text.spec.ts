import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifBreadcrumb } from '@akcelik/naif/breadcrumb';
import { NaifObjectCard } from '@akcelik/naif/object-card';
import { NaifSelect } from '@akcelik/naif/combobox';
import { NaifModal } from '@akcelik/naif/modal';
import { NaifField } from '@akcelik/naif/field';
import { NaifCopy } from '@akcelik/naif/copy';
import { NaifMeter } from '@akcelik/naif/meter';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifTag } from '@akcelik/naif/tag';
import { NAIF_TEXT, NAIF_TEXT_EN, provideNaifText } from './text';

@Component({
  imports: [
    NaifBreadcrumb,
    NaifObjectCard,
    NaifSelect,
    NaifCopy,
    NaifModal,
    NaifField,
    NaifMeter,
    NaifBadge,
    NaifTag,
  ],
  template: `
    <naif-tag removable>Üretim</naif-tag>
    <naif-copy text="01JDZ8K4" />
    <naif-meter [value]="null" />
    <naif-badge status="success" stale>Çalışıyor</naif-badge>
    <naif-breadcrumb [items]="[{ label: 'DC2' }]" />
    <naif-field label="Politika">
      <naif-select [options]="[{ value: 'a', label: 'A' }]" />
    </naif-field>
    <naif-modal title="Kontrol noktası oluştur" inline />
    <naif-object-card kind="vm" name="SQL-PRD-01" />
  `,
})
class Turkish {}

describe('provideNaifText (R-42)', () => {
  it('every small component speaks the app’s language, and what is left out stays English', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifText({
          lang: 'tr',
          remove: (what) => `${what} kaldır`,
          copy: (what) => (what ? `${what} kopyala` : 'Kopyala'),
          notRead: 'Okunmadı',
          outOfDate: 'eski',
          breadcrumb: 'Konum',
          select: 'Seçin…',
          close: 'Kapat',
          kinds: { vm: 'Sanal makine' },
        }),
      ],
    });
    const fixture = TestBed.createComponent(Turkish);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-tag button')?.getAttribute('aria-label')).toBe('Üretim kaldır');
    expect(el.querySelector('naif-copy button')?.getAttribute('aria-label')).toBe('Kopyala');
    expect(el.querySelector('naif-meter')?.getAttribute('aria-label')).toBe('Okunmadı');
    expect(el.querySelector('.naif-badge__as-of')?.textContent?.trim()).toBe('· eski');
    expect(el.querySelector('naif-breadcrumb nav')?.getAttribute('aria-label')).toBe('Konum');
    expect(el.querySelector('.naif-select__value')?.textContent?.trim()).toBe('Seçin…');
    expect(el.querySelector('[data-naif-modal-close]')?.getAttribute('aria-label')).toBe('Kapat');
    const kind = el.querySelector('.naif-object-card__kind')!;
    expect(kind.textContent?.trim()).toBe('Sanal makine');
    expect(kind.getAttribute('lang'), 'capitals in the words’ own language').toBe('tr');
    expect(
      el.querySelector('.naif-tabs__bar, naif-modal h2')?.textContent?.trim(),
      'the page’s own words are said as given',
    ).toBe('Kontrol noktası oluştur');
  });

  it('one word of a group, at any depth, keeps the group’s other words', () => {
    const merged = TestBed.configureTestingModule({
      providers: [
        provideNaifText({
          matrix: { states: { warning: 'uyarı' }, ofRow: (column) => `satırın ${column}` },
          timeline: { critical: 'başarısız' },
          presenceState: { busy: 'meşgul' },
          kinds: { vm: 'Sanal makine' },
        }),
      ],
    }).inject(NAIF_TEXT);
    expect(merged.matrix.states.warning).toBe('uyarı');
    expect(merged.matrix.states.success, 'a sibling stays English').toBe('passed');
    expect(merged.matrix.states.accent).toBe('note');
    expect(merged.matrix.worst, 'the group’s own words too').toBe('Worst');
    expect(merged.matrix.ofRow('Küme'), 'a function is given whole').toBe('satırın Küme');
    expect(merged.matrix.count('3', '4')).toBe('3 checks across 4 subjects');
    expect(merged.timeline).toEqual({ success: 'done', warning: 'warning', critical: 'başarısız' });
    expect(merged.presenceState).toEqual({ online: 'online', busy: 'meşgul', offline: 'offline' });
    expect(merged.kinds.vm).toBe('Sanal makine');
    expect(merged.kinds.host).toBe(NAIF_TEXT_EN.kinds.host);
    expect(merged.live).toBe(NAIF_TEXT_EN.live);
    expect(NAIF_TEXT_EN.matrix.states.warning, 'the English words are left as they were').toBe(
      'warning',
    );
  });
});
