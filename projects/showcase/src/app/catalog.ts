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
  { name: 'Icon', section: '§21', phase: '1b', progress: 'done', path: '/ikonlar' },
  { name: 'Button', section: '§7', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Text field', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Select', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Checkbox', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Radio', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Switch', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Segmented', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Tag', section: '§8', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Status', section: '§9', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Meter', section: '§9', phase: '2', progress: 'done', path: '/kontroller' },
  { name: 'Overlay', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Menu', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Select panel', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Dialog', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Wizard', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Toast', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'Tooltip', section: '§17', phase: '2b', progress: 'done', path: '/katmanlar' },
  { name: 'App shell', section: '§18', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Breadcrumb', section: '§10', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Page header', section: '§10', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Tabs', section: '§10', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Stat strip', section: '§10', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Advisory', section: '§10', phase: '3', progress: 'done', path: '/kabuk' },
  { name: 'Sheet', section: '§6', phase: '3', progress: 'done', path: '/kartlar' },
  { name: 'Object card', section: '§11', phase: '3', progress: 'done', path: '/kartlar' },
  { name: 'Property sheet', section: '§13', phase: '3', progress: 'done', path: '/kartlar' },
  { name: 'Datagrid', section: '§12', phase: '4', progress: 'done', path: '/datagrid' },
  { name: 'Ledger', section: '§12', phase: '4', progress: 'done', path: '/datagrid' },
  { name: 'State comparison', section: '§13', phase: '4', progress: 'done', path: '/datagrid' },
  { name: 'Tree', section: '§14', phase: '5', progress: 'done', path: '/agac' },
  { name: 'State', section: '§19', phase: '5b', progress: 'done', path: '/durumlar' },
  { name: 'Time series', section: '§20', phase: '5b', progress: 'done', path: '/grafikler' },
  { name: 'Bar ranking', section: '§20', phase: '5b', progress: 'done', path: '/grafikler' },
  { name: 'Small multiples', section: '§20', phase: '5b', progress: 'done', path: '/grafikler' },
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
}

export const TABS: Tab[] = [
  { id: 'giris', label: 'Giriş', phase: '—', sections: '§1–§2', progress: 'done' },
  { id: 'durum', label: 'Yol', phase: '—', sections: '§16', progress: 'done' },
  { id: 'temel', label: 'Temel', phase: '1', sections: '§3–§6', progress: 'done' },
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
