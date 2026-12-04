/**
 * Where Naif stands: the phases of the spec (§16) and every component in it,
 * with the page that shows it. The status page, the navigator and the
 * taskbar all read this — one place to move a component forward.
 */
export type Progress = 'done' | 'active' | 'pending';

export interface Phase {
  id: string;
  title: string;
  scope: string;
  sections: string;
  progress: Progress;
}

export interface Entry {
  name: string;
  section: string;
  phase: string;
  progress: Progress;
  /** Route of its page, once it has one. */
  path?: string;
  /**
   * What else it is found by in the search: its classes and selectors, and
   * the names other libraries and languages give it.
   */
  keys?: string;
}

export const PHASES: Phase[] = [
  {
    id: '0',
    title: 'Envanter ve eşleme',
    scope: 'UIStruct deneyimi okunup Naif’e not edildi',
    sections: '§1–§4',
    progress: 'done',
  },
  {
    id: '1',
    title: 'Tema',
    scope: 'Token’lar JSON’dan, Inter ve IBM Plex Mono, kontrast tablosu',
    sections: '§3–§6, §15',
    progress: 'done',
  },
  {
    id: '1b',
    title: 'İkon seti',
    scope: '198 ikon, ağırlık, icons-lint',
    sections: '§21',
    progress: 'done',
  },
  {
    id: '2',
    title: 'Temel kontroller',
    scope: 'Button, field, select, checkbox, radio, switch, segmented, tag, status, meter',
    sections: '§7–§9',
    progress: 'done',
  },
  {
    id: '2b',
    title: 'Katmanlar',
    scope: 'Overlay, menu, select paneli, dialog, onay, toast, tooltip',
    sections: '§17',
    progress: 'done',
  },
  {
    id: '3',
    title: 'Kabuk ve kartlar',
    scope: 'Uygulama kabuğu, breadcrumb, nesne başlığı, sekmeler, stat strip, kart, property sheet',
    sections: '§10, §11, §13, §18',
    progress: 'done',
  },
  {
    id: '4',
    title: 'Datagrid',
    scope: 'Toolbar, seçim bandı, sıralama, sayfalama, ledger',
    sections: '§12, §13',
    progress: 'done',
  },
  {
    id: '5',
    title: 'Tree',
    scope: 'Navigator ağacı, sinyal rollup, sanallaştırma',
    sections: '§14',
    progress: 'done',
  },
  {
    id: '5b',
    title: 'Durumlar ve grafikler',
    scope: 'Dokuz durum, zaman serisi, sıralı çubuk',
    sections: '§19, §20',
    progress: 'done',
  },
  {
    id: '6',
    title: 'Doğrulama',
    scope: 'Görsel karşılaştırma, axe, forced-colors, klavye',
    sections: '§15, §16',
    progress: 'done',
  },
];

export const COMPONENTS: Entry[] = [
  {
    name: 'Icon',
    section: '§21',
    phase: '1b',
    progress: 'done',
    path: '/ikonlar',
    keys: 'NaifIcon naif-icon NaifGlyph naif-glyph glyph svg ikon',
  },
  {
    name: 'Button',
    section: '§7',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifButton NaifButtonGroup button[naif-button] split busy buton düğme',
  },
  {
    name: 'Text field',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifField NaifInput naif-field input[naif-input] NaifCopy NaifReadonly input copy alan metin',
  },
  {
    name: 'Select',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifSelect select[naif-select] NaifCombobox naif-combobox NaifOption dropdown açılır seçim',
  },
  {
    name: 'Password',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifPassword naif-password naifPasswordScore parola şifre caps lock göz strength',
  },
  {
    name: 'Number',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifNumber naif-number spinbutton stepper sayı adım',
  },
  {
    name: 'Input mask',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifInputMask naif-input-mask NAIF_MASKS naifMask maske mac wwpn telefon',
  },
  {
    name: 'One-time code',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifInputOtp naif-input-otp otp pin doğrulama kodu tek kullanımlık',
  },
  {
    name: 'File',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifFile naif-file naifFileAccepted upload dosya yükleme sürükle bırak',
  },
  {
    name: 'Range',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifRange naif-range slider kaydırıcı aralık',
  },
  {
    name: 'Checkbox',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifCheckbox naif-checkbox onay kutusu',
  },
  {
    name: 'Radio',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifRadio NaifRadioGroup naif-radio-group seçenek',
  },
  {
    name: 'Switch',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifSwitch naif-switch toggle anahtar',
  },
  {
    name: 'Segmented',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifSegmented naif-segmented toggle group bölmeli',
  },
  {
    name: 'Tag',
    section: '§8',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifTag NaifTagAdd naif-tag chip badge etiket',
  },
  {
    name: 'Status',
    section: '§9',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifStatus naif-status dot health sağlık',
  },
  {
    name: 'Meter',
    section: '§9',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifMeter naif-meter progress usage capacity kapasite doluluk',
  },
  {
    name: 'Progress',
    section: '§9',
    phase: '2',
    progress: 'done',
    path: '/kontroller',
    keys: 'NaifProgress naif-progress progressbar upload download percent ilerleme yükleme yüzde',
  },
  {
    name: 'Overlay',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifLayer naifPlace popover position katman',
  },
  {
    name: 'Menu',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifMenu NaifMenuItem NaifMenuTrigger NaifContextMenu naif-menu naifContextMenu context menu right click sağ tık bağlam menüsü menü',
  },
  {
    name: 'Select panel',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifCombobox naif-combobox listbox panel',
  },
  {
    name: 'Dialog',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifDialog NaifDialogFooter NaifConfirm NaifConfirmDialog naif-dialog modal confirm onay pencere',
  },
  {
    name: 'Wizard',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifWizard NaifWizardStep NaifWizardSummary naif-wizard stepper steps sihirbaz adım',
  },
  {
    name: 'Toast',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifToasts NaifToast NaifToastOutlet naif-toast-outlet notification snackbar bildirim',
  },
  {
    name: 'Tooltip',
    section: '§17',
    phase: '2b',
    progress: 'done',
    path: '/katmanlar',
    keys: 'NaifTooltip NaifTooltips naifTooltip disabledReason hint ipucu',
  },
  {
    name: 'App shell',
    section: '§18',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifShell NaifShellBar NaifShellRail NaifShellNav NaifShellMain NaifShellSearch NaifShellView NaifTaskbar NaifTasks naif-shell layout navigator taskbar kabuk gezgin görev',
  },
  {
    name: 'Breadcrumb',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifBreadcrumb naif-breadcrumb path iz',
  },
  {
    name: 'Page header',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifPageHeader naif-page-header title başlık',
  },
  {
    name: 'Tabs',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifTabs NaifTabPanel naif-tabs tab sekme',
  },
  {
    name: 'Stat strip',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifStatStrip NaifStat naif-stat-strip kpi stats metrics gösterge',
  },
  {
    name: 'Advisory',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifAdvisory naif-advisory alert banner notice uyarı',
  },
  {
    name: 'Sign in',
    section: '§18',
    phase: '3',
    progress: 'done',
    path: '/kabuk',
    keys: 'NaifSignIn NaifSignInBand NaifSignInMeta NaifSignInArt NaifSignInAbout naif-sign-in sign-in login logon authentication environment band giriş oturum aç kimlik ortam şerit',
  },
  {
    name: 'Sheet',
    section: '§6',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifSheet NaifSheetRow NaifSheetFooter NaifSheetActions naif-sheet panel kâğıt',
  },
  {
    name: 'Object card',
    section: '§11',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifCard NaifCardGrid NaifCardMeasure NaifCardContext NaifCardActions naif-card card kart',
  },
  {
    name: 'Property sheet',
    section: '§13',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifPropertySheet NaifProperty NaifPropertyGrid NaifPropertyAction naif-property-sheet key value description list özellik',
  },
  {
    name: 'List',
    section: '§6',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifList NaifListItem NaifListLink NaifListLead NaifListDetail NaifListMeta NaifListAction ul[naif-list] li[naif-list-item] list item alarms liste döküm',
  },
  {
    name: 'Code',
    section: '§19',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifCode naif-code code block snippet pre config yaml json command certificate kod kutusu yapılandırma komut',
  },
  {
    name: 'Accordion',
    section: '§6',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifAccordion NaifAccordionPanel NaifAccordionMeta naif-accordion naif-accordion-panel accordion disclosure collapse expand fold details akordeon kıvrım katla aç kapa',
  },
  {
    name: 'Avatar',
    section: '§11',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifAvatar naif-avatar strct-avatar avatar initials presence user person profile picture kişi baş harf varlık',
  },
  {
    name: 'Kbd',
    section: '§5',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifKbd naif-kbd strct-kbd kbd key keyboard shortcut hotkey tuş kısayol klavye',
  },
  {
    name: 'Divider',
    section: '§6',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifDivider naif-divider strct-divider divider separator rule hr or ayırıcı çizgi ayraç',
  },
  {
    name: 'Section header',
    section: '§10',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifSectionHeader NaifSectionHeaderMeta NaifSectionHeaderActions naif-section-header strct-section-header section heading overline bölüm başlık',
  },
  {
    name: 'Hero',
    section: '§9',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifHero NaifHeroMeta NaifHeroActions naif-hero strct-hero hero banner verdict summary status hüküm özet pano',
  },
  {
    name: 'State ribbon',
    section: '§18',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifStateRibbon NaifStateRibbonActions naif-state-ribbon strct-state-ribbon ribbon banner read-only maintenance not current system state şerit hâl bakım salt okunur',
  },
  {
    name: 'Live indicator',
    section: '§9',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifLiveIndicator naif-live-indicator strct-live-indicator live realtime streaming reconnecting stale last updated canlı gerçek zamanlı bağlanıyor eski',
  },
  {
    name: 'Watermark',
    section: '§6',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifWatermark naif-watermark strct-watermark watermark confidential classification filigran gizli damga',
  },
  {
    name: 'Media frame',
    section: '§19',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifMediaFrame naif-media-frame strct-media-frame media frame thumbnail console screenshot camera image görüntü çerçeve konsol küçük resim',
  },
  {
    name: 'QR code',
    section: '§8',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifQr naifQrMatrix naif-qr strct-qr qr code otpauth totp enrolment authenticator karekod doğrulayıcı',
  },
  {
    name: 'Steps',
    section: '§9',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifSteps NaifStepAction NaifStepState naif-steps strct-steps steps stepper progress pipeline run rail adımlar süreç ilerleme',
  },
  {
    name: 'Markdown',
    section: '§5',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifMarkdown NaifMarkdownToken naifParseMarkdown naifClassifyHref naif-markdown strct-markdown markdown commonmark gfm rich text chat reply metin biçim',
  },
  {
    name: 'Log viewer',
    section: '§19',
    phase: '3',
    progress: 'done',
    path: '/kartlar',
    keys: 'NaifLogViewer naif-log-viewer strct-log-viewer log viewer tail follow ansi kubectl logs stream günlük izleyici akış',
  },
  {
    name: 'Datagrid',
    section: '§12',
    phase: '4',
    progress: 'done',
    path: '/datagrid',
    keys: 'NaifDatagrid NaifDatagridToolbar NaifDatagridRowMenu naif-datagrid table grid tablo',
  },
  {
    name: 'Ledger',
    section: '§12',
    phase: '4',
    progress: 'done',
    path: '/datagrid',
    keys: 'NaifLedger naif-ledger activity events log audit olay günlük',
  },
  {
    name: 'State comparison',
    section: '§13',
    phase: '4',
    progress: 'done',
    path: '/datagrid',
    keys: 'NaifStateCompare naif-state-compare diff compare karşılaştırma fark',
  },
  {
    name: 'Tree',
    section: '§14',
    phase: '5',
    progress: 'done',
    path: '/agac',
    keys: 'NaifTree NaifTreePanel naif-tree hierarchy inventory ağaç',
  },
  {
    name: 'State',
    section: '§19',
    phase: '5b',
    progress: 'done',
    path: '/durumlar',
    keys: 'NaifState naif-state NaifLoadingLine empty error loading stale forbidden not found boş hata yükleniyor',
  },
  {
    name: 'Time series',
    section: '§20',
    phase: '5b',
    progress: 'done',
    path: '/grafikler',
    keys: 'NaifTimeSeries naif-time-series line chart grafik zaman',
  },
  {
    name: 'Bar ranking',
    section: '§20',
    phase: '5b',
    progress: 'done',
    path: '/grafikler',
    keys: 'NaifBarRanking naif-bar-ranking bar chart top grafik sıralama',
  },
  {
    name: 'Small multiples',
    section: '§20',
    phase: '5b',
    progress: 'done',
    path: '/grafikler',
    keys: 'NaifSmallMultiples naif-small-multiples sparkline grafik',
  },
];

export const PROGRESS_WORD: Record<Progress, string> = {
  done: 'Tamam',
  active: 'Sürüyor',
  pending: 'Bekliyor',
};

/**
 * The showcase's tabs, one per area of the spec — the way the reference page
 * is laid out. A tab whose phase has not come yet still has a page: it says
 * what will be there and when.
 */
export interface Tab {
  id: string;
  label: string;
  phase: string;
  sections: string;
  progress: Progress;
  /** What else the chapter is found by in the search. */
  keys?: string;
}

export const TABS: Tab[] = [
  {
    id: 'giris',
    label: 'Giriş',
    phase: '—',
    sections: '§1–§2',
    progress: 'done',
    keys: 'home start install kurulum başlangıç',
  },
  {
    id: 'durum',
    label: 'Yol',
    phase: '—',
    sections: '§16',
    progress: 'done',
    keys: 'catalog phases progress katalog faz',
  },
  {
    id: 'temel',
    label: 'Temel',
    phase: '1',
    sections: '§3–§6',
    progress: 'done',
    keys: 'NaifTheme NaifDensity theme density tokens color type line surface tema yoğunluk renk yazı çizgi yüzey',
  },
  { id: 'ikonlar', label: 'İkonlar', phase: '1b', sections: '§21', progress: 'done' },
  { id: 'kontroller', label: 'Kontroller', phase: '2', sections: '§7–§9', progress: 'done' },
  { id: 'katmanlar', label: 'Katmanlar', phase: '2b', sections: '§17', progress: 'done' },
  { id: 'kabuk', label: 'Kabuk', phase: '3', sections: '§10, §18', progress: 'done' },
  {
    id: 'kartlar',
    label: 'Kartlar',
    phase: '3',
    sections: '§6, §11, §13',
    progress: 'done',
  },
  { id: 'datagrid', label: 'Datagrid', phase: '4', sections: '§12, §13', progress: 'done' },
  { id: 'agac', label: 'Ağaç', phase: '5', sections: '§14', progress: 'done' },
  { id: 'durumlar', label: 'Durumlar', phase: '5b', sections: '§19', progress: 'done' },
  { id: 'grafikler', label: 'Grafikler', phase: '5b', sections: '§20', progress: 'done' },
];
