/*
 * Naif's icon set (docs/naif/naif-spec.md §21), drawn on the 16 grid:
 * every coordinate between 1.5 and 14.5, square ends, mitred corners, no
 * rounded corners, no fills but dots under r 1.4. Shapes and geometry only —
 * the pen and the ink come from <naif-icon> (its weight and currentColor).
 * Held by scripts/icons-lint.mjs; per-name notes in docs/naif/naif-icon-map.csv.
 *
 * Names are meanings, not shapes (§21). The 46 names of the spec's
 * reference set keep its keys (dc, cl, vg, csv, chev-r, more …).
 */

export const NAIF_ICONS = {
  ai: '<path d="M7.5 2.6l1 2.9 2.9 1-2.9 1-1 2.9-1-2.9-2.9-1 2.9-1zM12 9.8l.45 1.3 1.3.45-1.3.45L12 13.3l-.45-1.3-1.3-.45 1.3-.45z"/>',
  'ai-chip':
    '<rect x="4" y="4" width="8" height="8"/><path d="M8 5.75l.6 1.65 1.65.6-1.65.6L8 10.25l-.6-1.65L5.75 8l1.65-.6zM6.5 2v2M9.5 2v2M6.5 12v2M9.5 12v2M2 6.5h2M2 9.5h2M12 6.5h2M12 9.5h2"/>',
  alarm:
    '<circle cx="8" cy="9" r="4.5"/><path d="M8 6.5V9l1.75 1M5 2.5 2.5 4.75M11 2.5l2.5 2.25"/>',
  api: '<path d="M5 3.5 2.5 8 5 12.5M11 3.5 13.5 8 11 12.5"/><circle cx="8" cy="8" r="0.9" fill="currentColor" stroke="none"/>',
  app: '<path d="M8 2.5 13.5 5.5 8 8.5 2.5 5.5zM2.5 8.5l5.5 3 5.5-3M2.5 11.5l5.5 3 5.5-3"/>',
  archive: '<path d="M2.5 3h11v3h-11zM3.5 6v7.5h9V6"/><path d="M6.5 8.5h3"/>',
  'arrow-d': '<path d="M8 3v10M4 9l4 4 4-4"/>',
  'arrow-l': '<path d="M13 8H3M7 4 3 8l4 4"/>',
  'arrow-r': '<path d="M3 8h10M9 4l4 4-4 4"/>',
  'arrow-u': '<path d="M8 13V3M4 7l4-4 4 4"/>',
  backup: '<path d="M2.5 3h11v3h-11zM3.5 6v7.5h9V6"/><path d="M8 7.5V12M6 10l2 2 2-2"/>',
  ban: '<circle cx="8" cy="8" r="5.5"/><path d="m4.1 4.1 7.8 7.8"/>',
  bars: '<path d="M2.5 2.5v11h11M5.5 11V8.5M8.5 11V6M11.5 11V4"/>',
  battery: '<path d="M2 5h10.5v6H2zM12.5 7H14v2h-1.5M4 7v2M6 7v2M8 7v2"/>',
  bell: '<path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1.5H3zM6.5 14.5h3"/>',
  'bell-off':
    '<path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1.5H3zM6.5 14.5h3"/><path d="M2.5 2.5l11 11"/>',
  bluetooth: '<path d="M5.5 5.5l5 5L8 13V3l2.5 2.5-5 5"/>',
  book: '<path d="M2.5 3.5H6L8 5l2-1.5h3.5v9H10L8 14l-2-1.5H2.5zM8 5v9"/>',
  braille:
    '<circle cx="5" cy="4.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="5" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="5" cy="11.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="9" cy="4.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="9" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="11.2" cy="6" r="1.05" fill="currentColor" stroke="none"/>',
  brain:
    '<path d="M8 3.3a2.3 2.3 0 0 0-2.2 1.7 2 2 0 0 0-1.2 3 2 2 0 0 0 1 3 2.2 2.2 0 0 0 2.4 1.2M8 3.3a2.3 2.3 0 0 1 2.2 1.7 2 2 0 0 1 1.2 3 2 2 0 0 1-1 3 2.2 2.2 0 0 1-2.4 1.2M8 3.3v9.5M5.8 6.2c.9.2 1.4.9 1.4 1.8M10.2 6.2c-.9.2-1.4.9-1.4 1.8"/>',
  calendar:
    '<rect x="2.5" y="3.5" width="11" height="10"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/>',
  'calendar-clock':
    '<path d="M7 13.5H2.5v-10h11v4M2.5 6.5h11M5.5 2v3M10.5 2v3"/><circle cx="10.5" cy="11" r="3"/><path d="M10.5 9.5V11h1.25"/>',
  certificate:
    '<path d="M13.5 9.5v-7h-11v8H8M5 5h6M5 7h3.5"/><circle cx="10.5" cy="10.5" r="1.75"/><path d="M9.5 12v2.5l1-.75 1 .75V12"/>',
  chart: '<path d="M2.5 2.5v11h11M5 10l2.5-2.5 2 1.5 4-4"/>',
  chat: '<path d="M2.5 3h11v8H7l-3 2.5V11H2.5zM5 6h6M5 8h3.5"/>',
  check: '<path d="m3 8.5 3 3 7-7"/>',
  'chev-d': '<path d="m4 6 4 4 4-4"/>',
  'chev-double-d': '<path d="m4 4 4 4 4-4M4 8l4 4 4-4"/>',
  'chev-double-l': '<path d="M12 4 8 8l4 4M8 4 4 8l4 4"/>',
  'chev-double-r': '<path d="m4 4 4 4-4 4M8 4l4 4-4 4"/>',
  'chev-double-u': '<path d="m4 12 4-4 4 4M4 8l4-4 4 4"/>',
  'chev-l': '<path d="M10 4 6 8l4 4"/>',
  'chev-r': '<path d="m6 4 4 4-4 4"/>',
  'chev-u': '<path d="m4 10 4-4 4 4"/>',
  ckpt: '<path d="M4 14V2.5h8l-1.8 2.8L12 8H4"/>',
  cl: '<rect x="2.5" y="2.5" width="4.5" height="4.5"/><rect x="9" y="2.5" width="4.5" height="4.5"/><rect x="2.5" y="9" width="4.5" height="4.5"/><rect x="9" y="9" width="4.5" height="4.5"/>',
  clipboard:
    '<path d="M5.5 3.5h-2v10h9v-10h-2"/><rect x="5.5" y="2" width="5" height="2.5"/><path d="m6 8.25 1.25 1.25L10 6.75M6 11.5h4"/>',
  clock: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>',
  close: '<path d="m3.5 3.5 9 9M12.5 3.5l-9 9"/>',
  cloud: '<path d="M4.5 12a2.5 2.5 0 0 1 0-5 3.5 3.5 0 0 1 7 0 2.5 2.5 0 0 1 0 5z"/>',
  'cloud-off':
    '<path d="M4.5 12a2.5 2.5 0 0 1 0-5 3.5 3.5 0 0 1 7 0 2.5 2.5 0 0 1 0 5z"/><path d="M2.5 2.5l11 11"/>',
  code: '<path d="M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3M9 3.5l-2 9"/>',
  collapse: '<path d="m4.5 2.5 3.5 3.5 3.5-3.5M4.5 13.5 8 10l3.5 3.5M2.5 8h11"/>',
  columns: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M6.2 2.5v11M9.8 2.5v11"/>',
  compass: '<circle cx="8" cy="8" r="6"/><path d="M10.5 5.5 9 9l-3.5 1.5L7 7z"/>',
  compress:
    '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M8 4.5V7M6.5 5.5 8 7l1.5-1.5M8 11.5V9M6.5 10.5 8 9l1.5 1.5"/>',
  console: '<rect x="2.5" y="3" width="11" height="10"/><path d="M5 7l2 1.5L5 10M8.5 10.5H11"/>',
  container: '<rect x="2.5" y="3" width="11" height="10"/><path d="M5 5.5v5M8 5.5v5M11 5.5v5"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8"/><path d="M10.5 5.5v-3h-8v8h3"/>',
  cpu: '<rect x="4" y="4" width="8" height="8"/><rect x="6.5" y="6.5" width="3" height="3"/><path d="M6.5 2v2M9.5 2v2M6.5 12v2M9.5 12v2M2 6.5h2M2 9.5h2M12 6.5h2M12 9.5h2"/>',
  critical:
    '<path d="M5.7 2.5h4.6l3.2 3.2v4.6l-3.2 3.2H5.7l-3.2-3.2V5.7z"/><path d="M8 5v4"/><circle cx="8" cy="11" r="0.75" fill="currentColor" stroke="none"/>',
  csv: '<path d="M3 4a5 1.7 0 1 0 10 0a5 1.7 0 1 0-10 0"/><path d="M3 4v8c0 .95 2.24 1.7 5 1.7s5-.75 5-1.7V4"/>',
  dc: '<path d="M3 14V4.5l5-2.5 5 2.5V14M1.5 14h13M6 6.5h1M9 6.5h1M6 9h1M9 9h1M7 14v-2.5h2V14"/>',
  dedup:
    '<rect x="2" y="2.5" width="4" height="4"/><rect x="2" y="9.5" width="4" height="4"/><rect x="10" y="6" width="4" height="4"/><path d="M6 4.5h1.5v7H6M7.5 8H10"/>',
  density: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
  'density-comfortable': '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 8h11"/>',
  'density-compact':
    '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 5.25h11M2.5 8h11M2.5 10.75h11"/>',
  deployment:
    '<rect x="2.5" y="2.5" width="8" height="4.5"/><rect x="2.5" y="9" width="8" height="4.5"/><path d="M12.5 4v8M11 10.5l1.5 1.5 1.5-1.5"/>',
  dns: '<rect x="6.25" y="2" width="3.5" height="3"/><rect x="2" y="11" width="3.5" height="3"/><rect x="10.5" y="11" width="3.5" height="3"/><path d="M8 5v3M3.75 11V8h8.5v3"/>',
  download: '<path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11"/>',
  'drag-handle':
    '<circle cx="6" cy="3.5" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="3.5" r="1" fill="currentColor" stroke="none"/><circle cx="6" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="6" cy="12.5" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="12.5" r="1" fill="currentColor" stroke="none"/>',
  'dual-control':
    '<circle cx="5" cy="4.5" r="2"/><circle cx="11" cy="4.5" r="2"/><path d="M2 10.5c0-1.7 1.3-3 3-3M14 10.5c0-1.7-1.3-3-3-3M5.5 12l2 2 3.5-3.5"/>',
  droplet: '<path d="M8 2.4S12 6.6 12 9.4a4 4 0 0 1-8 0c0-2.8 4-7 4-7z"/>',
  ethernet: '<path d="M3 5h10v6.5H3zM6 5V3h4v2M5.5 8.5V10M8 8.5V10M10.5 8.5V10"/>',
  event: '<path d="M9 1.5 4 9h3.5L7 14.5 12 7H8.5z"/>',
  'exit-fullscreen': '<path d="M6 2.5V6H2.5M10 2.5V6h3.5M6 13.5V10H2.5M10 13.5V10h3.5"/>',
  external: '<path d="M9.5 2.5h4v4M13.5 2.5 8 8M11.5 9.5v4h-9v-9h4"/>',
  eye: '<path d="M1.5 8C3 5.2 5.3 3.8 8 3.8s5 1.4 6.5 4.2c-1.5 2.8-3.8 4.2-6.5 4.2S3 10.8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
  'eye-off':
    '<path d="M1.5 8C3 5.2 5.3 3.8 8 3.8s5 1.4 6.5 4.2c-1.5 2.8-3.8 4.2-6.5 4.2S3 10.8 1.5 8z"/><circle cx="8" cy="8" r="2"/><path d="M2.5 2.5l11 11"/>',
  fan: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1.25"/><path d="M8 6.75c2.1-1.6 4-1.2 4.7.5M8 9.25c-2.1 1.6-4 1.2-4.7-.5M9.25 8c1.6 2.1 1.2 4-.5 4.7M6.75 8c-1.6-2.1-1.2-4 .5-4.7"/>',
  favorite: '<path d="M8 13.5 2.8 8.3A2.75 2.75 0 0 1 8 4.7a2.75 2.75 0 0 1 5.2 3.6z"/>',
  file: '<path d="M3.5 2.5h6l3 3v8h-9zM9.5 2.5v3h3"/>',
  filter: '<path d="M2.5 3.5h11l-4.5 5v4.5l-2-1V8.5z"/>',
  fingerprint:
    '<path d="M8 7.5a1.25 1.25 0 0 0-1.25 1.25c0 1.9.4 3.3 1 4.5M8 5a3.75 3.75 0 0 0-3.75 3.75c0 1.9.5 3.3 1.2 4.4M8 2.5a6.25 6.25 0 0 0-6.25 6.25M8 5a3.75 3.75 0 0 1 3.75 3.75c0 1.4-.2 2.6-.6 3.6M8 2.5a6.25 6.25 0 0 1 6.25 6.25"/>',
  firewall:
    '<path d="M2 3.5h12v9H2zM2 6.5h12M2 9.5h12M6 3.5v3M10 3.5v3M4 6.5v3M8 6.5v3M12 6.5v3M6 9.5v3M10 9.5v3"/>',
  flag: '<path d="M3.5 14V2.5M3.5 3h9v6h-9"/>',
  folder: '<path d="M2.5 4h4L8 5.5h5.5V13h-11z"/>',
  form: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M5 6h6M5 8.5h6M5 11h3.5"/>',
  fullscreen: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M2.5 10v3.5H6M10 13.5h3.5V10"/>',
  gauge:
    '<path d="M2.6 11.5a6 6 0 1 1 10.8 0M8 9l2.5-2.5"/><circle cx="8" cy="9" r="0.8" fill="currentColor" stroke="none"/>',
  globe:
    '<circle cx="8" cy="8" r="6"/><path d="M8 2c-1.7 1.6-2.6 3.7-2.6 6s.9 4.4 2.6 6c1.7-1.6 2.6-3.7 2.6-6S9.7 3.6 8 2zM2 8h12"/>',
  gpu: '<path d="M2 4.5h10.5V11H2zM12.5 6.5H14M12.5 9H14M4 11v2M9 11v2"/><circle cx="6" cy="7.75" r="2"/>',
  grid: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 8h11M8 2.5v11"/>',
  hba: '<path d="M2.5 4h11v6h-11zM5 10v2.5M11 10v2.5"/><circle cx="6" cy="7" r="1.5"/><circle cx="10" cy="7" r="1.5"/>',
  hearing:
    '<path d="M5 6a3 3 0 0 1 6 0c0 2.2-2.2 2.6-2.2 4.7a1.8 1.8 0 0 1-3.6.1M8.5 13.5a2.3 2.3 0 0 0 2.3-2.3"/>',
  help: '<circle cx="8" cy="8" r="6"/><path d="M6 6.3a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.6"/><circle cx="8" cy="11.6" r="0.8" fill="currentColor" stroke="none"/>',
  hexagon: '<path d="M8 1.6l5.5 3.2v6.4L8 14.4l-5.5-3.2V4.8z"/>',
  history: '<path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M4.1 1.6v2.5h2.5M8 5.5V8l2 1.5"/>',
  home: '<path d="M2.5 7.5 8 3l5.5 4.5M4 6.5v7h8v-7M6.5 13.5V10h3v3.5"/>',
  host: '<rect x="2.5" y="2.5" width="11" height="4.5"/><rect x="2.5" y="9" width="11" height="4.5"/><path d="M5 4.75h1.5M5 11.25h1.5"/>',
  hourglass: '<path d="M4 2.5h8M4 13.5h8M5 2.5v2L8 8l3-3.5v-2M5 13.5v-2L8 8l3 3.5v2"/>',
  info: '<circle cx="8" cy="8" r="5.5"/><path d="M8 7v4.5"/><circle cx="8" cy="5.1" r="0.75" fill="currentColor" stroke="none"/>',
  ingress: '<path d="M2.5 4.5h9M2.5 8h7M2.5 11.5h9M10.5 6l2.5 2-2.5 2"/>',
  key: '<circle cx="5" cy="10" r="3"/><path d="M7.1 7.9 13 2M11 4l2 2M9.5 5.5 11 7"/>',
  keyboard:
    '<rect x="2" y="4.5" width="12" height="7"/><path d="M4.5 7h1M7.5 7h1M10.5 7h1M5 9.5h6"/>',
  link: '<path d="M7 5l2-2a2.12 2.12 0 0 1 3 3l-2 2M9 11l-2 2a2.12 2.12 0 0 1-3-3l2-2M6 10l4-4"/>',
  'link-off':
    '<path d="M7 5l2-2a2.12 2.12 0 0 1 3 3l-2 2M9 11l-2 2a2.12 2.12 0 0 1-3-3l2-2M6 10l4-4"/><path d="M2.5 2.5l11 11"/>',
  'list-view':
    '<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.75" cy="4" r="0.9" fill="currentColor" stroke="none"/><circle cx="2.75" cy="8" r="0.9" fill="currentColor" stroke="none"/><circle cx="2.75" cy="12" r="0.9" fill="currentColor" stroke="none"/>',
  'load-balancer':
    '<circle cx="4" cy="8" r="1.5"/><circle cx="12.25" cy="4" r="1.25"/><circle cx="12.25" cy="8" r="1.25"/><circle cx="12.25" cy="12" r="1.25"/><path d="M5.5 8H7M7 8l4-3.5M7 8h4M7 8l4 3.5"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  'lock-timed':
    '<path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2M3.5 7h9v6.5h-9z"/><circle cx="8" cy="10.25" r="2"/><path d="M8 9.25v1h1"/>',
  login: '<path d="M9.5 2.5h4v11h-4M6.5 5l3 3-3 3M9.5 8h-7"/>',
  logout: '<path d="M9.5 2.5h4v11h-4M6.5 5 3.5 8l3 3M3.5 8H10"/>',
  logs: '<path d="M2.5 4h11M2.5 6.75h11M2.5 9.5h8M2.5 12.25h5"/>',
  'low-vision':
    '<path d="M1.5 8C3 5.5 5.3 4 8 4s5 1.5 6.5 4M2.5 11 4 9.5M13.5 11 12 9.5"/><circle cx="8" cy="8.5" r="2"/>',
  mail: '<rect x="2" y="3.5" width="12" height="9"/><path d="m2 3.5 6 5 6-5"/>',
  maintenance:
    '<path d="M10.8 3.2a2.7 2.7 0 0 0-3.5 3.4l-4.2 4.2 1.5 1.9 4.2-4.2a2.7 2.7 0 0 0 3.4-3.5l-1.7 1.7-1.2-.3-.3-1.2z"/>',
  megaphone: '<path d="M3 6.5h2.5L11 3.5v9l-5.5-3H3zM5.5 9.5l1 3.5H8l-.75-3M13 6.5v3"/>',
  memory: '<path d="M2 4.5h12V10H2zM4.5 10v2M8 10v2M11.5 10v2M4.5 7.25h2M9.5 7.25h2"/>',
  menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
  metrics: '<path d="M2.5 2.5v11h11M4.5 10.5l2.5-4 2 2 3-5"/>',
  migrate: '<path d="M2.5 5.5h9M9 3l2.5 2.5L9 8M13.5 10.5h-9M7 8l-2.5 2.5L7 13"/>',
  minus: '<path d="M3 8h10"/>',
  model: '<path d="M8 2l5.5 3v6L8 14l-5.5-3V5zM2.5 5 8 8l5.5-3M8 8v6"/>',
  monitor: '<rect x="2" y="2.5" width="12" height="8.5"/><path d="M2 9h12M8 11v2.5M5 13.5h6"/>',
  moon: '<path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3z"/>',
  more: '<circle cx="3" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="13" cy="8" r="1.2" fill="currentColor" stroke="none"/>',
  'more-vertical':
    '<circle cx="8" cy="3" r="1.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="8" cy="13" r="1.2" fill="currentColor" stroke="none"/>',
  motherboard:
    '<rect x="2.5" y="2.5" width="11" height="11"/><rect x="4.5" y="4.5" width="4" height="4"/><path d="M11 4.5v4M4.5 11H9"/><circle cx="11" cy="11" r="0.75" fill="currentColor" stroke="none"/>',
  net: '<circle cx="8" cy="3.5" r="1.6"/><circle cx="3.5" cy="12.5" r="1.6"/><circle cx="12.5" cy="12.5" r="1.6"/><path d="M8 5.1V8M8 8l-3.4 3.3M8 8l3.4 3.3"/>',
  'neural-network':
    '<circle cx="4.5" cy="4.6" r="1.3"/><circle cx="4.5" cy="11.4" r="1.3"/><circle cx="11.5" cy="4.6" r="1.3"/><circle cx="11.5" cy="11.4" r="1.3"/><path d="M5.8 4.6h4.4M5.8 11.4h4.4M5.4 5.5l5.2 5M5.4 10.5l5.2-5"/>',
  nic: '<path d="M2.5 5.5h11v6h-11zM5.5 11.5v2M8 11.5v2M10.5 11.5v2M5 5.5v-2h6v2"/>',
  node: '<rect x="2.5" y="4" width="11" height="8"/><path d="M5 7h6M5 10h3"/><circle cx="11" cy="10" r="0.75" fill="currentColor" stroke="none"/>',
  'optical-disc':
    '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1.75"/><path d="M10.9 4.5a4.5 4.5 0 0 1 1.1 2.5"/>',
  palette:
    '<path d="M8 2.5a5.5 5.5 0 1 0 0 11c.9 0 1.4-.6 1.4-1.3 0-.9-.8-1.2-.8-1.9 0-.6.4-1 1-1h1.4a2.5 2.5 0 0 0 2.5-2.7C13.2 4.2 10.9 2.5 8 2.5z"/><circle cx="5.4" cy="6.6" r="0.75" fill="currentColor" stroke="none"/><circle cx="8" cy="5.2" r="0.75" fill="currentColor" stroke="none"/><circle cx="10.6" cy="6.6" r="0.75" fill="currentColor" stroke="none"/>',
  panel: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M6.5 2.5v11"/>',
  pause: '<rect x="4.5" y="4" width="2.5" height="8"/><rect x="9" y="4" width="2.5" height="8"/>',
  pencil: '<path d="M11 2.5 13.5 5l-8 8-3 .5.5-3zM9.5 4 12 6.5"/>',
  pin: '<path d="M9.5 2.5l4 4-1.5.5-2.5 2.5-.5 3L4 7.5l3-.5 2.5-2.5zM6 10l-3.5 3.5"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  pod: '<rect x="2.5" y="2.5" width="11" height="11"/><rect x="5" y="5" width="2.5" height="6"/><rect x="8.5" y="5" width="2.5" height="6"/>',
  port: '<path d="M3 5h10v6H3zM6.5 5V3.5h3V5M5 11v1.5M11 11v1.5"/>',
  'port-group': '<path d="M2.5 4.5h11M3 7h2.75v3.5H3zM6.6 7h2.8v3.5H6.6zM10.25 7H13v3.5h-2.75z"/>',
  power: '<path d="M8 2v6M4.6 4.4a5 5 0 1 0 6.8 0"/>',
  printer:
    '<path d="M5 6V2.5h6V6M2.5 6h11v5h-11zM5 9h6v4.5H5z"/><circle cx="11.25" cy="7.75" r="0.6" fill="currentColor" stroke="none"/>',
  psu: '<rect x="2.5" y="3.5" width="11" height="9"/><circle cx="6.75" cy="8" r="2.5"/><path d="M6.75 5.5v5M4.25 8h5M11.25 6.5v3"/>',
  queue: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h6M11 10l2 1.5-2 1.5"/>',
  rack: '<rect x="3.5" y="2" width="9" height="12"/><path d="M3.5 6h9M3.5 10h9M5.5 4H7M5.5 8H7M5.5 12H7"/>',
  redo: '<path d="M11 5l2.5 2.5L11 10M13.5 7.5H6a3 3 0 0 0-3 3V13"/>',
  refresh: '<path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.8h-2.8"/>',
  replicate:
    '<rect x="2" y="4" width="4" height="8"/><rect x="10" y="4" width="4" height="8"/><path d="M6.5 8h3M8 6.5 9.5 8 8 9.5"/>',
  'resource-pool': '<circle cx="8" cy="8" r="5.5"/><path d="M8 8V2.5M8 8l4.75 2.75"/>',
  restore: '<path d="M2.5 3h11v3h-11zM3.5 6v7.5h9V6"/><path d="M8 12V7.5M6 9.5l2-2 2 2"/>',
  robot:
    '<rect x="3.5" y="5" width="9" height="7.5"/><path d="M8 5V3.25M6.5 10.5h3"/><circle cx="8" cy="2.5" r=".75"/><circle cx="6.25" cy="7.75" r="0.9" fill="currentColor" stroke="none"/><circle cx="9.75" cy="7.75" r="0.9" fill="currentColor" stroke="none"/>',
  rocket:
    '<path d="M8 1.5c2 1.4 3 3.3 3 5.6 0 1.6-.4 3-1 4.4H6c-.6-1.4-1-2.8-1-4.4 0-2.3 1-4.2 3-5.6zM5 8.75 3.25 11H5.5M11 8.75 12.75 11H10.5M7 11.5 8 14l1-2.5"/><circle cx="8" cy="6.5" r="1.1"/>',
  router:
    '<rect x="2.5" y="7.5" width="11" height="5"/><path d="M5 10h1M7.5 10h1M10.5 10H12M6 7.5v-3M10 7.5v-3M6 4.5 5 3M10 4.5 11 3"/>',
  scrub:
    '<path d="M2 3.5h8.5v9H2zM2 6h8.5"/><circle cx="11.25" cy="10.25" r="2.25"/><path d="m12.85 11.85 1.65 1.65"/>',
  'sd-card': '<path d="M4.5 2.5H10l2 2v9H4.5zM6.5 4v2M8.5 4v2"/>',
  search: '<circle cx="7" cy="7" r="4.6"/><path d="m10.4 10.4 3.4 3.4"/>',
  sensor:
    '<circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none"/><path d="M5.5 5.5a3.5 3.5 0 0 0 0 5M10.5 5.5a3.5 3.5 0 0 1 0 5M3.5 3.5a6.4 6.4 0 0 0 0 9M12.5 3.5a6.4 6.4 0 0 1 0 9"/>',
  service:
    '<rect x="2.5" y="6.25" width="3.5" height="3.5"/><circle cx="12" cy="4" r="1.5"/><circle cx="12" cy="12" r="1.5"/><path d="M6 8h3M9 4h1.5M9 12h1.5M9 4v8"/>',
  settings:
    '<path d="M6.7 3.6 7.1 2h1.8l.4 1.6.8.3 1.4-.8 1.3 1.3-.8 1.4.3.8 1.6.4v1.8l-1.6.4-.3.8.8 1.4-1.3 1.3-1.4-.8-.8.3-.4 1.6H7.1l-.4-1.6-.8-.3-1.4.8-1.3-1.3.8-1.4-.3-.8L2 8.9V7.1l1.6-.4.3-.8-.8-1.4 1.3-1.3 1.4.8z"/><circle cx="8" cy="8" r="2"/>',
  share:
    '<circle cx="11.5" cy="4" r="1.75"/><circle cx="4.5" cy="8" r="1.75"/><circle cx="11.5" cy="12" r="1.75"/><path d="m6 7.1 4-2.2M6 8.9l4 2.2"/>',
  shield: '<path d="M8 2l5 2v4c0 2.9-2 4.9-5 6-3-1.1-5-3.1-5-6V4z"/>',
  'shield-alert':
    '<path d="M8 2l5 2v4c0 2.9-2 4.9-5 6-3-1.1-5-3.1-5-6V4z"/><path d="M8 5.5V9"/><circle cx="8" cy="10.9" r="0.75" fill="currentColor" stroke="none"/>',
  'shield-check':
    '<path d="M8 2l5 2v4c0 2.9-2 4.9-5 6-3-1.1-5-3.1-5-6V4z"/><path d="m5.75 7.75 1.5 1.5 3-3"/>',
  'sign-language':
    '<path d="M5.6 9.4V5a1 1 0 0 1 2 0M7.6 8V4.3a1 1 0 0 1 2 0V8M9.6 8V5.3a1 1 0 0 1 2 0v4.2c0 2.1-1.7 3.7-3.8 3.7-1.2 0-2.3-.5-3.1-1.5L4.1 11.5a1 1 0 0 1 1.5-1.3z"/>',
  siren: '<path d="M3.5 13h9M5 13V8a3 3 0 0 1 6 0v5M8 2v2M3.5 4.5l1 1M12.5 4.5l-1 1"/>',
  skip: '<path d="M3.5 3.5 10 8l-6.5 4.5zM12.5 3.5v9"/>',
  snapshot: '<path d="M2.5 5h3l1-2h3l1 2h3v8h-11z"/><circle cx="8" cy="8.75" r="2.25"/>',
  sort: '<path d="M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5"/>',
  'sort-asc': '<path d="M8 13V3M5 6l3-3 3 3"/>',
  'sort-desc': '<path d="M8 3v10M5 10l3 3 3-3"/>',
  ssd: '<rect x="2.5" y="4" width="11" height="8"/><rect x="4.5" y="6" width="2.5" height="4"/><rect x="8" y="6" width="2.5" height="4"/>',
  star: '<path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z"/>',
  start: '<path d="M5 3v10l8-5z"/>',
  stop: '<rect x="4" y="4" width="8" height="8"/>',
  success: '<circle cx="8" cy="8" r="5.5"/><path d="m5.5 8.25 1.75 1.75 3.25-3.5"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3"/>',
  switch:
    '<rect x="2" y="4.5" width="12" height="7"/><path d="M4 9.5h2M7 9.5h2M10 9.5h2M4 6.75h1"/>',
  sync: '<path d="M12.5 6.5A4.75 4.75 0 0 0 3.5 6.5M3.5 9.5a4.75 4.75 0 0 0 9 0M12.5 3v3.5H9M3.5 13V9.5H7"/>',
  tag: '<path d="M2.5 2.5H8l5.5 5.5L8 13.5 2.5 8z"/><circle cx="5.5" cy="5.5" r="1"/>',
  tape: '<rect x="2.5" y="3.5" width="11" height="9"/><path d="M2.5 5.75h11"/><circle cx="6" cy="9" r="1.5"/><circle cx="10" cy="9" r="1.5"/>',
  target:
    '<circle cx="8" cy="8" r="4.5"/><circle cx="8" cy="8" r="1.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2"/>',
  template: '<path d="M3.5 2.5h6l3 3v8h-9zM9.5 2.5v3h3"/><path d="M5.5 9h5M5.5 11h3"/>',
  thermometer: '<path d="M9.5 9V3.5a1.5 1.5 0 0 0-3 0V9a2.75 2.75 0 1 0 3 0zM8 5.5V11"/>',
  timer: '<circle cx="8" cy="9" r="5"/><path d="M6.5 2h3M8 2v2M8 9l2-2"/>',
  tpl: '<path d="M2.5 5V3h2M11.5 3h2v2M13.5 9v2h-2M4.5 11h-2V9M6 3h1.25M8.75 3H10M6 11h1.25M8.75 11H10M2.5 6.25v1.5M13.5 6.25v1.5M5.5 13.5h5M8 11v2.5"/>',
  trace:
    '<circle cx="3.5" cy="5" r="1.25"/><circle cx="8" cy="11" r="1.25"/><circle cx="12.5" cy="5" r="1.25"/><path d="m4.25 6 3 4M8.75 10l3-4"/>',
  trash: '<path d="M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.75 9h6.5l.75-9M6.5 7v4.5M9.5 7v4.5"/>',
  tune: '<path d="M2.5 4.5h3M8.5 4.5h5M2.5 11.5h6M11.5 11.5h2"/><circle cx="7" cy="4.5" r="1.5"/><circle cx="10" cy="11.5" r="1.5"/>',
  undo: '<path d="M5 5 2.5 7.5 5 10M2.5 7.5H10a3 3 0 0 1 3 3V13"/>',
  'universal-access':
    '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="5" r="0.9" fill="currentColor" stroke="none"/><path d="M5 6.75h6M8 6.75v2.75M6.25 12 8 9.5 9.75 12"/>',
  unlock: '<rect x="3.5" y="7" width="9" height="6.5"/><path d="M5.5 7V4a2.5 2.5 0 0 1 5 0v.5"/>',
  upload: '<path d="M8 10.5v-8M4.5 6 8 2.5 11.5 6M2.5 13.5h11"/>',
  ups: '<rect x="3.5" y="2.5" width="9" height="11"/><path d="M8.5 4.5 6.5 8h2L7 11M5.5 12h5"/>',
  usb: '<path d="M6 4h7.5v8H6zM2.5 6H6v4H2.5zM8.5 6.75H11M8.5 9.25H11"/>',
  user: '<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.8-2.6 2.8-4 5-4s4.2 1.4 5 4"/>',
  users:
    '<circle cx="6" cy="5.5" r="2.25"/><path d="M2 13.5c.5-2.3 2-3.5 4-3.5s3.5 1.2 4 3.5M10.5 3.4a2.25 2.25 0 0 1 0 4.2M11.5 10c1.4.5 2.2 1.7 2.5 3.5"/>',
  vg: '<path d="M3 3.5a5 1.7 0 1 0 10 0a5 1.7 0 1 0-10 0"/><path d="M3 3.5v9c0 .95 2.24 1.7 5 1.7s5-.75 5-1.7v-9M3 8c0 .95 2.24 1.7 5 1.7s5-.75 5-1.7"/>',
  vhdx: '<rect x="2.5" y="2.5" width="11" height="11"/><circle cx="8" cy="8" r="3.2"/><circle cx="8" cy="8" r="0.7" fill="currentColor" stroke="none"/>',
  vm: '<rect x="2.5" y="3" width="11" height="8"/><path d="M5.5 13.5h5M8 11v2.5"/>',
  'vm-clone':
    '<path d="M5 4.5V2h9v6.5h-3"/><rect x="2" y="4.5" width="9" height="6.5"/><path d="M4.5 13.5h4M6.5 11v2.5"/>',
  'vm-migration':
    '<rect x="2.5" y="3" width="11" height="8"/><path d="M5.5 13.5h5M8 11v2.5M5 7h6M9 5l2 2-2 2"/>',
  vpn: '<path d="M8 2l5 2v4c0 2.9-2 4.9-5 6-3-1.1-5-3.1-5-6V4z"/><circle cx="8" cy="7" r="1.25"/><path d="M8 8.25v2.5"/>',
  wand: '<path d="M3.8 12.2l6.4-6.4M10.4 3.1l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5zM4.7 4.4l.32.9.9.32-.9.32-.32.9-.32-.9-.9-.32.9-.32z"/>',
  warning:
    '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5V10"/><circle cx="8" cy="11.75" r="0.75" fill="currentColor" stroke="none"/>',
  wheelchair:
    '<circle cx="6.5" cy="3" r="1.25"/><path d="M6.5 4.5V8h3l1.5 3.5h1.5"/><circle cx="6.5" cy="11" r="2.75"/>',
  wifi: '<path d="M2.5 6.5a8 8 0 0 1 11 0M4.5 9a5 5 0 0 1 7 0M6.75 11.25a2 2 0 0 1 2.5 0"/><circle cx="8" cy="12.9" r="0.75" fill="currentColor" stroke="none"/>',
  'wifi-off':
    '<path d="M2.5 6.5a8 8 0 0 1 11 0M4.5 9a5 5 0 0 1 7 0M6.75 11.25a2 2 0 0 1 2.5 0"/><circle cx="8" cy="12.9" r="0.75" fill="currentColor" stroke="none"/><path d="M2.5 2.5l11 11"/>',
  'zoom-in':
    '<circle cx="7" cy="7" r="4.6"/><path d="m10.4 10.4 3.4 3.4"/><path d="M5 7h4M7 5v4"/>',
  'zoom-out': '<circle cx="7" cy="7" r="4.6"/><path d="m10.4 10.4 3.4 3.4"/><path d="M5 7h4"/>',
} as const satisfies Record<string, string>;

/** Every built-in icon name — a mistyped name is a compile error. */
export type NaifIconName = keyof typeof NAIF_ICONS;

/**
 * What an icon input takes: a built-in name, offered by the editor, or the
 * name of one added with `registerNaifIcon`.
 */
export type NaifIconKey = NaifIconName | (string & {});

/** All built-in names, sorted. */
export const NAIF_ICON_NAMES = Object.keys(NAIF_ICONS).sort() as readonly NaifIconName[];

/** The names of the spec's reference set (§21): 14 object glyphs, 32 interface icons. */
export const NAIF_SPEC_ICONS: readonly NaifIconName[] = [
  'dc',
  'cl',
  'host',
  'vm',
  'tpl',
  'ckpt',
  'vg',
  'csv',
  'vhdx',
  'net',
  'nic',
  'folder',
  'tag',
  'app',
  'search',
  'filter',
  'sort',
  'columns',
  'density',
  'refresh',
  'plus',
  'more',
  'close',
  'copy',
  'chev-r',
  'chev-d',
  'chev-u',
  'arrow-r',
  'external',
  'download',
  'upload',
  'start',
  'stop',
  'power',
  'migrate',
  'console',
  'lock',
  'bell',
  'user',
  'tune',
  'info',
  'warning',
  'check',
  'panel',
  'target',
  'collapse',
];

/**
 * Names that stand for an object in the inventory — drawn with the glyph pen
 * (1.1). Chevrons take the chevron pen (1.5); every other name is an
 * interface icon (1.3).
 */
export const NAIF_GLYPH_ICONS: ReadonlySet<string> = new Set<NaifIconName>([
  'hexagon',
  'ai-chip',
  'api',
  'app',
  'battery',
  'certificate',
  'ckpt',
  'cl',
  'cloud',
  'container',
  'cpu',
  'csv',
  'dc',
  'deployment',
  'dns',
  'ethernet',
  'fan',
  'file',
  'firewall',
  'folder',
  'gpu',
  'hba',
  'host',
  'ingress',
  'keyboard',
  'load-balancer',
  'memory',
  'model',
  'monitor',
  'motherboard',
  'net',
  'nic',
  'node',
  'optical-disc',
  'pod',
  'port',
  'port-group',
  'printer',
  'psu',
  'queue',
  'rack',
  'resource-pool',
  'router',
  'sd-card',
  'sensor',
  'service',
  'ssd',
  'switch',
  'tag',
  'tape',
  'template',
  'tpl',
  'ups',
  'usb',
  'vg',
  'vhdx',
  'vm',
  'vm-clone',
  'vm-migration',
  'vpn',
]);

/**
 * UIStruct's names for the same drawings (docs/naif/naif-icon-map.csv), so
 * an icon written for UIStruct draws in Naif as it is: `eyeOff` is
 * `eye-off`, `unlink` is `link-off`. A Naif name is always the one to write.
 */
export const NAIF_ICON_ALIASES: Readonly<Record<string, NaifIconName>> = {
  aiChip: 'ai-chip',
  arrowDown: 'arrow-d',
  arrowLeft: 'arrow-l',
  arrowRight: 'arrow-r',
  arrowUp: 'arrow-u',
  bellOff: 'bell-off',
  bolt: 'event',
  calendarClock: 'calendar-clock',
  chevronDoubleDown: 'chev-double-d',
  chevronDoubleLeft: 'chev-double-l',
  chevronDoubleRight: 'chev-double-r',
  chevronDoubleUp: 'chev-double-u',
  chevronDown: 'chev-d',
  chevronLeft: 'chev-l',
  chevronRight: 'chev-r',
  chevronUp: 'chev-u',
  cloudOff: 'cloud-off',
  cluster: 'cl',
  datacenter: 'dc',
  disk: 'vhdx',
  dots: 'more-vertical',
  dragHandle: 'drag-handle',
  dualControl: 'dual-control',
  ellipsis: 'more',
  exitFullscreen: 'exit-fullscreen',
  externalLink: 'external',
  eyeOff: 'eye-off',
  heart: 'favorite',
  layers: 'app',
  linkOff: 'link-off',
  listView: 'list-view',
  loadBalancer: 'load-balancer',
  lockTimed: 'lock-timed',
  lowVision: 'low-vision',
  network: 'net',
  neuralNetwork: 'neural-network',
  opticalDisc: 'optical-disc',
  paused: 'pause',
  portGroup: 'port-group',
  resourcePool: 'resource-pool',
  running: 'start',
  sdCard: 'sd-card',
  shieldAlert: 'shield-alert',
  shieldCheck: 'shield-check',
  sidebar: 'panel',
  signLanguage: 'sign-language',
  sortAsc: 'sort-asc',
  sortDesc: 'sort-desc',
  sortNone: 'sort',
  sparkles: 'ai',
  stopped: 'stop',
  storage: 'vg',
  terminal: 'console',
  universalAccess: 'universal-access',
  unlink: 'link-off',
  vmClone: 'vm-clone',
  vmMigration: 'vm-migration',
  vmSnapshot: 'ckpt',
  vmTemplate: 'tpl',
  volume: 'csv',
  wifiOff: 'wifi-off',
  zoomIn: 'zoom-in',
  zoomOut: 'zoom-out',
  '—': 'density-compact',
};
