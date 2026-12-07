import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifCommandItem, NaifCommandPalette, naifCommandMatch } from './command-palette';

const ITEMS: NaifCommandItem[] = [
  { id: 'migrate', label: 'Live migrate', group: 'Actions', icon: 'migrate', hint: 'G M' },
  { id: 'hosts', label: 'Go to hosts', group: 'Navigate', icon: 'host' },
  { id: 'dark', label: 'Switch to Kamer', group: 'Theme', keywords: ['appearance', 'dark'] },
];

const MIXED: NaifCommandItem[] = [
  { id: 'a', label: 'SQL-PRD-01', section: 'Compute', group: 'Virtual machine' },
  { id: 'b', label: 'SQL-PRD-01 nightly', section: 'Backup', group: 'Backup · daily' },
  { id: 'c', label: 'SQL-PRD failover', section: 'Site Recovery', group: 'Recovery plan' },
  { id: 'd', label: 'SQL-PRD host', section: 'Compute', group: 'Host' },
];

@Component({
  imports: [NaifCommandPalette],
  template: `
    <button id="opener" type="button">Search</button>
    <naif-command-palette
      [items]="items()"
      [(open)]="open"
      [(query)]="q"
      [filter]="filter()"
      [sectionOrder]="order()"
      [loading]="loading()"
      [maxResults]="maxResults()"
      (picked)="last = $event"
    />
  `,
})
class Host {
  items = signal(ITEMS);
  open = signal(false);
  q = signal('');
  filter = signal(true);
  order = signal<readonly string[]>([]);
  loading = signal(false);
  maxResults = signal(50);
  last: NaifCommandItem | null = null;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(open = true, init: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  init(host);
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const opener = el.querySelector<HTMLButtonElement>('#opener')!;
  if (open) {
    opener.focus();
    host.open.set(true);
    await settle(fixture);
  }
  const dialog = el.querySelector('dialog') as HTMLDialogElement;
  const input = () => el.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const press = async (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    (document.activeElement ?? dialog).dispatchEvent(event);
    await settle(fixture);
    return event;
  };
  const type = async (text: string) => {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    await settle(fixture);
  };
  const options = () => Array.from(el.querySelectorAll<HTMLElement>('[role="option"]'));
  const active = () =>
    el.querySelector('[aria-selected="true"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  return { fixture, host, el, dialog, opener, input, press, type, options, active };
}

describe('naifCommandMatch', () => {
  it('ranks the label itself, its start, a word, inside; then keywords that start or hold it', () => {
    expect(naifCommandMatch('tree', 'Tree')).toEqual({ score: 0, by: null });
    expect(naifCommandMatch('li', 'Live migrate')).toEqual({ score: 1, by: null });
    expect(naifCommandMatch('mig', 'Live migrate')).toEqual({ score: 2, by: null });
    expect(naifCommandMatch('grat', 'Live migrate')).toEqual({ score: 3, by: null });
    expect(naifCommandMatch('vmo', 'Live migrate', ['vMotion'])).toEqual({
      score: 4,
      by: 'vMotion',
    });
    expect(naifCommandMatch('otion', 'Live migrate', ['vMotion'])).toEqual({
      score: 5,
      by: 'vMotion',
    });
    expect(naifCommandMatch('zzz', 'Live migrate', ['vMotion'])).toBeNull();
    expect(naifCommandMatch('  ', 'Live migrate')).toBeNull();
  });

  it('counts neither case nor marks', () => {
    expect(naifCommandMatch('AĞAÇ', 'agac')?.score).toBe(0);
    expect(naifCommandMatch('agac', 'Ağaç')?.score).toBe(0);
    expect(naifCommandMatch('ikon', 'İkon')?.score).toBe(0);
  });
});

describe('NaifCommandPalette', () => {
  afterEach(() => document.documentElement.style.removeProperty('overflow'));

  it('draws nothing while closed, and a modal dialog with a combobox when open', async () => {
    const closed = await setup(false);
    expect(closed.dialog.hasAttribute('open')).toBe(false);
    expect(closed.el.querySelector('input')).toBeNull();
    const { dialog, input, el } = await setup();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Type a command or search…');
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    const list = el.querySelector('[role="listbox"]')!;
    expect(input().getAttribute('aria-controls')).toBe(list.id);
    expect(document.activeElement, 'the focus is in the field').toBe(input());
    expect(el.querySelector(`label[for="${input().id}"]`)?.textContent).toBe(
      'Type a command or search…',
    );
  });

  it('Ctrl K and ⌘K open and close it; a key already taken is left alone', async () => {
    const { fixture, host } = await setup(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    await settle(fixture);
    expect(host.open()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
    await settle(fixture);
    expect(host.open()).toBe(false);
    const taken = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    taken.preventDefault();
    document.dispatchEvent(taken);
    await settle(fixture);
    expect(host.open()).toBe(false);
  });

  it('ranks by the query, the label first, and finds keywords and groups too', async () => {
    const { type, options } = await setup();
    expect(options().length).toBe(3);
    await type('go');
    expect(options()[0].textContent).toContain('Go to hosts');
    await type('appear');
    expect(options().map((o) => o.textContent)).toEqual([expect.stringContaining('Kamer')]);
    await type('theme');
    expect(options().length, 'by its group').toBe(1);
  });

  it('the arrows go round, Home and End to the ends, and aria-activedescendant follows', async () => {
    const { press, input, active } = await setup();
    expect(active()).toContain('Live migrate');
    await press('ArrowDown');
    expect(active()).toContain('Go to hosts');
    expect(input().getAttribute('aria-activedescendant')).toBe(
      document.querySelector('[aria-selected="true"]')!.id,
    );
    await press('ArrowUp');
    await press('ArrowUp');
    expect(active(), 'round to the last').toContain('Kamer');
    await press('Home');
    expect(active()).toContain('Live migrate');
    await press('End');
    expect(active()).toContain('Kamer');
  });

  it('Enter picks the active one, says which and closes; the focus goes back', async () => {
    const { host, press, opener, dialog } = await setup();
    await press('ArrowDown');
    await press('Enter');
    expect(host.last?.id).toBe('hosts');
    expect(host.open()).toBe(false);
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('a press on a row picks it', async () => {
    const { host, options, fixture } = await setup();
    options()[2].click();
    await settle(fixture);
    expect(host.last?.id).toBe('dark');
    expect(host.open()).toBe(false);
  });

  it('Esc closes it without picking; the page scrolls again', async () => {
    const { host, press } = await setup();
    expect(document.documentElement.style.overflow).toBe('hidden');
    await press('Escape');
    expect(host.open()).toBe(false);
    expect(host.last).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('the query is two-way and empties on each opening', async () => {
    const { fixture, host, type, press } = await setup();
    await type('host');
    expect(host.q()).toBe('host');
    await press('Escape');
    host.open.set(true);
    await settle(fixture);
    expect(host.q()).toBe('');
  });

  it('no match is the state’s line; its Clear empties the field', async () => {
    const { el, type, input, host } = await setup();
    await type('zzz');
    expect(el.querySelector('[role="listbox"]')).toBeNull();
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().hasAttribute('aria-controls')).toBe(false);
    const state = el.querySelector('naif-empty-state')!;
    expect(state.textContent).toContain('No matches for “zzz”');
    (state.querySelector('button') as HTMLButtonElement).click();
    expect(host.q()).toBe('');
    expect(document.activeElement).toBe(input());
  });

  it('filter false draws the items as given; maxResults still cuts', async () => {
    const { type, options } = await setup(true, (h) => {
      h.filter.set(false);
      h.maxResults.set(2);
    });
    await type('zzz');
    expect(options().length).toBe(2);
  });

  it('loading: the line over the results, or the state in their place; never no-match', async () => {
    const { fixture, host, el, type } = await setup(true, (h) => h.loading.set(true));
    expect(el.querySelector('naif-loading-line'), 'over the results').toBeTruthy();
    await type('zzz');
    expect(el.querySelector('naif-empty-state')?.getAttribute('class')).toContain('loading');
    expect(el.textContent).not.toContain('No matches');
    host.loading.set(false);
    await settle(fixture);
    expect(el.textContent).toContain('No matches for');
  });

  it('an empty emptyText leaves the query alone; an empty loadingText the line alone (K-73)', async () => {
    const fixture = TestBed.createComponent(NaifCommandPalette);
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('inline', true);
    fixture.componentRef.setInput('query', 'zzz');
    fixture.componentRef.setInput('emptyText', '');
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const state = () => el.querySelector('naif-empty-state');
    expect(state()!.textContent).toContain('“zzz”');
    expect(state()!.textContent).not.toContain('No matches');
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('loadingText', '');
    await settle(fixture);
    expect(state()).toBeNull();
    expect(el.querySelector('naif-loading-line')).toBeTruthy();
    expect(el.textContent).not.toContain('Searching');
  });

  it('keeps the active row in range when the results shrink', async () => {
    const { fixture, host, press, active } = await setup();
    await press('End');
    host.items.set(ITEMS.slice(0, 1));
    await settle(fixture);
    expect(active()).toContain('Live migrate');
  });

  it('draws each section as a named group; headings are not options', async () => {
    const { el, options } = await setup(true, (h) => h.items.set(MIXED));
    const groups = Array.from(el.querySelectorAll('[role="group"]'));
    const named = groups.map((g) =>
      el.querySelector(`#${g.getAttribute('aria-labelledby')}`)!.textContent!.trim(),
    );
    expect(named).toEqual(['Compute', 'Backup', 'Site Recovery']);
    expect(groups[0].querySelectorAll('[role="option"]').length).toBe(2);
    expect(options().length).toBe(4);
    for (const heading of Array.from(el.querySelectorAll('.naif-command-palette__section')))
      expect(heading.closest('[role="option"]')).toBeNull();
  });

  it('the arrows go through every section in the drawn order', async () => {
    const { host, press, active } = await setup(true, (h) => h.items.set(MIXED));
    expect(active()).toContain('SQL-PRD-01');
    await press('ArrowDown');
    expect(active()).toContain('SQL-PRD host');
    await press('ArrowDown');
    expect(active()).toContain('SQL-PRD-01 nightly');
    await press('End');
    await press('Enter');
    expect(host.last?.id).toBe('c');
  });

  it('draws the sections in the order given, the rest as they come', async () => {
    const { el, options } = await setup(true, (h) => {
      h.items.set(MIXED);
      h.order.set(['Site Recovery', 'Backup']);
    });
    const named = Array.from(el.querySelectorAll('[role="group"]')).map((g) =>
      el.querySelector(`#${g.getAttribute('aria-labelledby')}`)!.textContent!.trim(),
    );
    expect(named).toEqual(['Site Recovery', 'Backup', 'Compute']);
    expect(options()[0].textContent).toContain('SQL-PRD failover');
  });

  it('a badge is a status or a tag; it, the second line and the key are in the option’s name', async () => {
    const { options } = await setup(true, (h) =>
      h.items.set([
        {
          id: 'a',
          label: 'SQL-PRD-01',
          group: 'Virtual machine',
          description: 'HV-DC2-N01 · 8 vCPU',
          hint: 'G V',
          badge: { label: 'Backup', status: 'success', tone: 'ignored' },
        },
        { id: 'b', label: 'SQL-PRD-02', badge: { label: 'Compute' } },
      ]),
    );
    const [first, second] = options();
    expect(first.querySelector('naif-badge')?.textContent?.trim()).toBe('Backup');
    expect(second.querySelector('naif-tag')?.textContent?.trim()).toBe('Compute');
    expect(first.querySelector('naif-badge')!.classList, 'UIStruct’s class (K-69)').toContain(
      'naif-cmdp__badge',
    );
    expect(second.querySelector('naif-tag')!.classList).toContain('naif-cmdp__badge');
    expect(first.querySelector('.naif-cmdp__group')?.textContent?.trim()).toBe('Virtual machine');
    expect(first.querySelector('.naif-command-palette__desc')?.textContent?.trim()).toBe(
      'HV-DC2-N01 · 8 vCPU',
    );
    expect(first.querySelector('kbd')?.textContent).toBe('G V');
    const name = first.textContent!.replace(/\s+/g, ' ');
    expect(name).toContain('SQL-PRD-01');
    expect(name).toContain('Backup');
    expect(name).toContain('Virtual machine');
  });

  it('finds a result by the section it is in', async () => {
    const { type, options } = await setup(true, (h) => h.items.set(MIXED));
    await type('site recovery');
    expect(options().length).toBe(1);
    expect(options()[0].textContent).toContain('SQL-PRD failover');
  });

  it('inline draws it open in the page, not modal; its keys still move, Ctrl K leaves it', async () => {
    const fixture = TestBed.createComponent(NaifCommandPalette);
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('inline', true);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const dialog = el.querySelector('dialog')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.hasAttribute('aria-modal')).toBe(false);
    expect(dialog.classList).toContain('naif-layer--inline');
    expect(el.querySelector('[data-naif-scrim]')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
    const input = el.querySelector('input')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await settle(fixture);
    expect(el.querySelector('[aria-selected="true"]')!.textContent).toContain('Go to hosts');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    await settle(fixture);
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('a press on the scrim closes it', async () => {
    const { el, host, fixture } = await setup();
    const scrim = el.querySelector('[data-naif-scrim]') as HTMLElement;
    scrim.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(fixture);
    expect(host.open()).toBe(false);
  });
});
