import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifStateEquals, naifStateEquals } from './state-compare-model';
import { NaifStateCompare, NaifStateProperty } from './state-compare';
import { NAIF_STATE_COMPARE_TEXT_EN, provideNaifStateCompareText } from './state-compare-text';

// Today: a time of today is said as HH:mm alone; another day's carries its day (R-40).
const TODAY = new Date();
const at = (h: number, m: number) =>
  new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate(), h, m);
const SINCE = at(9, 5);
const RECONCILED = at(11, 40);
const AS_OF = at(11, 46);
const iso = (d: Date) => d.toISOString().replace(/\.000Z$/, 'Z');

/** The reference's six properties: four in sync, one pending, one drift. */
const REFERENCE: NaifStateProperty[] = [
  { name: 'Volume count', desired: 4, configured: 4, observed: 4 },
  { name: 'Utilization limit', desired: 80, configured: 80, observed: 80, unit: '%' },
  {
    id: 'qos',
    name: 'Storage QoS policy',
    desired: 'QoS-TnD-Standard',
    configured: null,
    observed: null,
    mono: true,
    format: (v) => (v as string | null) ?? 'None',
  },
  {
    name: 'File system',
    desired: 'ReFS · 64 KB',
    configured: 'ReFS · 64 KB',
    observed: 'ReFS · 64 KB',
  },
  {
    id: 'cache',
    name: 'CSV block cache',
    technical: 'BlockCacheSize',
    desired: 2048,
    configured: 2048,
    observed: 512,
    unit: 'MB',
    since: SINCE,
  },
  {
    name: 'Preferred owners',
    desired: ['N01', 'N04'],
    configured: ['N01', 'N04'],
    observed: ['N01', 'N04'],
    mono: true,
    format: (v) => (v as string[]).join(' … '),
  },
];

@Component({
  imports: [NaifStateCompare],
  template: `
    <naif-state-compare
      ariaLabel="Configuration state"
      [properties]="props()"
      [equals]="equals()"
      [reconciledAt]="reconciled()"
      [reconciling]="reconciling()"
      [reconcileDisabled]="!!reason()"
      [reconcileDisabledReason]="reason()"
      [dense]="dense()"
      (apply)="applied.push($event.name)"
      (remediate)="remediated.push($event.name)"
      (reconcile)="reconciles = reconciles + 1"
      (history)="histories = histories + 1"
    />
    <button id="elsewhere">Elsewhere</button>
  `,
})
class Host {
  readonly props = signal<NaifStateProperty[]>(REFERENCE);
  readonly equals = signal<NaifStateEquals>(naifStateEquals);
  readonly reconciled = signal<Date | null>(RECONCILED);
  readonly reconciling = signal(false);
  readonly reason = signal('');
  readonly dense = signal(false);
  applied: string[] = [];
  remediated: string[] = [];
  reconciles = 0;
  histories = 0;
}

async function setup(configure?: (host: Host) => void, providers: unknown[] = []) {
  TestBed.configureTestingModule({ imports: [Host], providers: providers as never[] });
  const fixture = TestBed.createComponent(Host);
  configure?.(fixture.componentInstance);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance };
}

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const rows = (el: HTMLElement) => [...el.querySelectorAll<HTMLTableRowElement>('tbody tr')];
const rowOf = (el: HTMLElement, name: string) =>
  rows(el).find((tr) => text(tr.querySelector('th')).startsWith(name))!;
/** The cells of a row in order: Property (th), Desired, Configured, Observed, Status, Action. */
const cells = (tr: HTMLTableRowElement) => [...tr.children] as HTMLElement[];

describe('NaifStateCompare', () => {
  it('is a real table on the datagrid: Property, Desired, Configured, Observed, Status, a hidden Action', async () => {
    const { el } = await setup();
    const table = el.querySelector('table')!;
    expect(table.getAttribute('aria-label')).toBe('Configuration state');
    const heads = [...el.querySelectorAll('thead tr:last-child th')];
    expect(heads.map((th) => th.getAttribute('scope'))).toEqual(Array(6).fill('col'));
    expect(heads.slice(0, 5).map((th) => text(th))).toEqual([
      'Property',
      'Desired',
      'Configured',
      'Observed',
      'Status',
    ]);
    expect(text(heads[5]), 'the action column is named for assistive technology').toBe('Action');
    expect(heads[5].querySelector('.naif-datagrid__sr'), 'and only for it').not.toBeNull();
    expect(el.querySelectorAll('thead tr').length, 'no group header row').toBe(1);
    expect(rows(el).length).toBe(6);
    expect(rows(el)[0].querySelector('th')?.getAttribute('scope'), 'Property heads its row').toBe(
      'row',
    );
  });

  it('draws a line-row on the left of Desired, Configured and Observed, and Status closes the group', async () => {
    const { el } = await setup();
    const heads = [...el.querySelectorAll('thead tr:last-child th')];
    const starts = heads.map((th) => th.classList.contains('naif-datagrid__start'));
    expect(starts).toEqual([false, true, true, true, true, false]);
    for (const tr of rows(el)) {
      expect(
        cells(tr).map((c) => c.classList.contains('naif-datagrid__start')),
        'the body follows the header',
      ).toEqual([false, true, true, true, true, false]);
    }
  });

  it('sets the property at 500 and its technical name under it in mono', async () => {
    const { el } = await setup();
    const th = rowOf(el, 'CSV block cache').querySelector('th')!;
    expect(text(th.querySelector('.naif-state-compare__name'))).toBe('CSV block cache');
    expect(text(th.querySelector('.naif-state-compare__technical'))).toBe('BlockCacheSize');
    const plain = rowOf(el, 'Volume count').querySelector('th')!;
    expect(plain.querySelector('.naif-state-compare__technical'), 'none without one').toBeNull();
  });

  it('writes numbers by the locale and the unit in its own span', async () => {
    const { el } = await setup();
    const cache = cells(rowOf(el, 'CSV block cache'));
    expect(text(cache[1])).toBe('2,048 MB');
    const unit = cache[1].querySelector('.naif-state-compare__unit')!;
    expect(text(unit), 'the unit apart').toBe('MB');
    const limit = cells(rowOf(el, 'Utilization limit'));
    expect(text(limit[1]), 'a percent sign sits close').toBe('80%');
  });

  it('sets identifiers in mono, through the property’s format', async () => {
    const { el } = await setup();
    const owners = cells(rowOf(el, 'Preferred owners'));
    expect(text(owners[1])).toBe('N01 … N04');
    expect(owners[1].querySelector('.naif-state-compare__mono')).not.toBeNull();
    const fs = cells(rowOf(el, 'File system'));
    expect(fs[1].querySelector('.naif-state-compare__mono'), 'plain words are not mono').toBeNull();
    const qos = cells(rowOf(el, 'Storage QoS policy'));
    expect(qos[1].querySelector('.naif-state-compare__mono'), 'a policy name is').not.toBeNull();
    expect(
      qos[3].querySelector('.naif-state-compare__mono'),
      'what the format says for nothing ("None") is a word',
    ).toBeNull();
  });

  it('in sync: nothing highlighted, the ok dot with quiet words, no action', async () => {
    const { el } = await setup();
    const c = cells(rowOf(el, 'Volume count'));
    expect(c.some((td) => [...td.classList].some((k) => k.startsWith('naif-datagrid__tone')))).toBe(
      false,
    );
    const status = c[4].querySelector('naif-badge')!;
    expect(status.classList.contains('naif-badge--success')).toBe(true);
    expect(text(status)).toBe('In sync');
    expect(
      status.querySelector('.naif-state-compare__quiet'),
      'In sync is text-tertiary',
    ).not.toBeNull();
    expect(c[5].querySelector('button'), 'nothing to do').toBeNull();
  });

  it('desired ≠ configured: Pending apply, Configured says "not applied" in accent, Apply', async () => {
    const { el } = await setup();
    const c = cells(rowOf(el, 'Storage QoS policy'));
    expect(text(c[1])).toBe('QoS-TnD-Standard');
    expect(text(c[2])).toBe('not applied');
    expect(c[2].classList.contains('naif-datagrid__tone--accent'), 'accent 500').toBe(true);
    expect(c[2].querySelector('.naif-state-compare__now'), 'no value of its own to add').toBeNull();
    expect(text(c[3]), 'observed is its value').toBe('None');
    expect(c[3].className).not.toContain('naif-datagrid__tone');
    const status = c[4].querySelector('naif-badge')!;
    expect(status.classList.contains('naif-badge--pending')).toBe(true);
    expect(text(status)).toBe('Pending apply');
    const button = c[5].querySelector('button')!;
    expect(text(button)).toBe('Apply');
    expect(button.classList.contains('naif-button--sm'), '28 px').toBe(true);
    expect(button.classList.contains('naif-button--primary'), 'secondary').toBe(false);
    expect(button.getAttribute('aria-label'), 'named with its property').toBe(
      'Apply Storage QoS policy',
    );
  });

  it('configured ≠ observed: Drift · since 09:05, Observed in watch 600 and said in words, Remediate', async () => {
    const { el } = await setup();
    const c = cells(rowOf(el, 'CSV block cache'));
    expect(c[2].className, 'configured is not highlighted').not.toContain('naif-datagrid__tone');
    expect(c[3].classList.contains('naif-datagrid__tone--warning')).toBe(true);
    expect(text(c[3].querySelector('.naif-state-compare__drift')), 'the value at 600').toBe(
      '512 MB',
    );
    expect(text(c[3].querySelector('.naif-state-compare__sr')), 'not by colour alone').toBe(
      ', differs from configured',
    );
    const status = c[4].querySelector('naif-badge')!;
    expect(status.classList.contains('naif-badge--warning')).toBe(true);
    expect(text(status)).toBe('Drift · since 09:05');
    const time = status.querySelector('time')!;
    expect(time.getAttribute('datetime'), 'the UTC instant').toBe(iso(SINCE));
    expect(
      time.hasAttribute('tabindex'),
      'a time in a row is not a tab stop (K-18); the row says it to the pointer',
    ).toBe(false);
    expect(time.hasAttribute('title'), 'no native title (K-13)').toBe(false);
    const button = c[5].querySelector('button')!;
    expect(text(button)).toBe('Remediate');
    expect(button.getAttribute('aria-label')).toBe('Remediate CSV block cache');
  });

  it('drift without a start time says only Drift', async () => {
    const { el } = await setup((h) =>
      h.props.set([{ name: 'Cache', desired: 1, configured: 1, observed: 2 }]),
    );
    const status = rows(el)[0].querySelector('naif-badge')!;
    expect(text(status)).toBe('Drift');
    expect(status.querySelector('time')).toBeNull();
  });

  it('both differ: drift, both cells highlighted, configured’s own value under "not applied", Apply', async () => {
    const { el } = await setup((h) =>
      h.props.set([
        {
          name: 'Storage QoS policy',
          desired: 'QoS-TnD-Gold',
          configured: 'QoS-TnD-Standard',
          observed: 'None',
          mono: true,
          since: SINCE,
        },
      ]),
    );
    const c = cells(rows(el)[0]);
    expect(c[2].classList.contains('naif-datagrid__tone--accent')).toBe(true);
    expect(text(c[2].querySelector('.naif-state-compare__not-applied'))).toBe('not applied');
    expect(text(c[2].querySelector('.naif-state-compare__now'))).toBe('now QoS-TnD-Standard');
    expect(c[3].classList.contains('naif-datagrid__tone--warning')).toBe(true);
    expect(text(c[4])).toBe('Drift · since 09:05');
    expect(text(c[5].querySelector('button'))).toBe('Apply');
  });

  it('stale: never in sync — Unknown · as of, the observed value grey and said so', async () => {
    const { el } = await setup((h) =>
      h.props.set([
        {
          name: 'Alert on redirected I/O',
          desired: true,
          configured: true,
          observed: true,
          stale: true,
          asOf: AS_OF,
        },
      ]),
    );
    const c = cells(rows(el)[0]);
    expect(text(c[1]), 'a boolean in words').toBe('On');
    expect(c[3].classList.contains('naif-datagrid__tone--muted')).toBe(true);
    expect(text(c[3].querySelector('.naif-state-compare__sr'))).toBe(', last known value');
    const status = c[4].querySelector('naif-badge')!;
    expect(status.classList.contains('naif-badge--unknown'), 'the dashed ring').toBe(true);
    expect(text(status)).toBe('Unknown · as of 11:46');
    expect(c[5].querySelector('button')).toBeNull();
  });

  it('says an empty value as a quiet dash', async () => {
    const { el } = await setup((h) =>
      h.props.set([{ name: 'Description', desired: '', configured: null, observed: undefined }]),
    );
    const c = cells(rows(el)[0]);
    for (const td of c.slice(1, 4)) expect(text(td)).toBe('—');
    expect(text(c[4])).toBe('In sync');
  });

  it('sums the rows up in the toolbar, the counts in their colour only above zero', async () => {
    const { el, fixture, host } = await setup();
    const summary = el.querySelector('.naif-state-compare__summary')!;
    expect(text(summary)).toBe('1 drift · 1 pending · 4 in sync · reconciled 11:40');
    expect(summary.getAttribute('aria-live'), 'a change is announced').toBe('polite');
    const counts = summary.querySelectorAll('.naif-state-compare__count');
    expect(counts[0].classList.contains('naif-state-compare__count--drift')).toBe(true);
    expect(counts[1].classList.contains('naif-state-compare__count--pending')).toBe(true);
    const time = summary.querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe(iso(RECONCILED));

    host.props.set(REFERENCE.filter((p) => p.id !== 'cache' && p.id !== 'qos'));
    host.reconciled.set(null);
    fixture.detectChanges();
    expect(text(summary)).toBe('0 drift · 0 pending · 4 in sync');
    expect(
      summary.querySelector('.naif-state-compare__count--drift'),
      'no drift is quiet',
    ).toBeNull();
    expect(summary.querySelector('.naif-state-compare__count--pending')).toBeNull();

    host.props.set([
      ...REFERENCE,
      { name: 'Old', desired: 1, configured: 1, observed: 1, stale: true },
    ]);
    fixture.detectChanges();
    expect(text(summary), 'unknown only when there is one').toBe(
      '1 drift · 1 pending · 4 in sync · 1 unknown',
    );
  });

  it('says what each term means in the footer band', async () => {
    const { el } = await setup();
    const footer = el.querySelector('.naif-datagrid__footer')!;
    const terms = [...footer.querySelectorAll('.naif-state-compare__term')].map((t) => text(t));
    expect(terms).toEqual(['Desired', 'Configured', 'Observed']);
    expect(text(footer)).toContain('Desired — what policy says');
    expect(footer.querySelector('.naif-datagrid__pager'), 'no pages').toBeNull();
  });

  it('emits apply, remediate, history and reconcile', async () => {
    const { el, fixture, host } = await setup();
    (cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button') as HTMLElement).click();
    (cells(rowOf(el, 'CSV block cache'))[5].querySelector('button') as HTMLElement).click();
    const [history, reconcile] = [
      ...el.querySelectorAll<HTMLButtonElement>('.naif-state-compare__tools button'),
    ];
    expect(text(history)).toBe('History');
    expect(history.classList.contains('naif-button--primary')).toBe(false);
    expect(text(reconcile)).toBe('Reconcile now');
    expect(reconcile.classList.contains('naif-button--primary')).toBe(true);
    history.click();
    reconcile.click();
    fixture.detectChanges();
    expect(host.applied).toEqual(['Storage QoS policy']);
    expect(host.remediated).toEqual(['CSV block cache']);
    expect(host.histories).toBe(1);
    expect(host.reconciles).toBe(1);
  });

  it('keeps an unauthorised action on screen, aria-disabled, and does nothing (no disabled attribute)', async () => {
    const { el, host } = await setup((h) => {
      h.props.set(
        REFERENCE.map((p) =>
          p.id === 'cache'
            ? { ...p, disabled: true, disabledReason: 'Requires Storage Operator role' }
            : p.id === 'qos'
              ? { ...p, disabledReason: 'Requires Storage Operator role' }
              : p,
        ),
      );
      h.reason.set('Requires Storage Operator role');
    });
    const button = cells(rowOf(el, 'CSV block cache'))[5].querySelector('button')!;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBe(false);
    button.click();
    expect(host.remediated).toEqual([]);
    const alone = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    expect(alone.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
    const reconcile = el.querySelectorAll<HTMLButtonElement>(
      '.naif-state-compare__tools button',
    )[1];
    expect(reconcile.getAttribute('aria-disabled')).toBe('true');
    reconcile.click();
    expect(host.reconciles).toBe(0);
  });

  it('shows a running action and a running reconcile as loading, and ignores presses', async () => {
    const { el, host } = await setup((h) => {
      h.props.set(REFERENCE.map((p) => (p.id === 'qos' ? { ...p, loading: true } : p)));
      h.reconciling.set(true);
    });
    const apply = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    expect(apply.getAttribute('aria-busy')).toBe('true');
    apply.click();
    expect(host.applied).toEqual([]);
    const reconcile = el.querySelectorAll<HTMLButtonElement>(
      '.naif-state-compare__tools button',
    )[1];
    expect(reconcile.getAttribute('aria-busy')).toBe('true');
    reconcile.click();
    expect(host.reconciles).toBe(0);
  });

  it("uses the app's equals, and a property's own over it", async () => {
    const near: NaifStateEquals = (a, b) => Math.abs((a as number) - (b as number)) <= 1;
    const { el, fixture, host } = await setup((h) => {
      h.equals.set(near);
      h.props.set([
        { name: 'Limit', desired: 80, configured: 80, observed: 80.5 },
        { name: 'Strict', desired: 80, configured: 80, observed: 80.5, equals: (a, b) => a === b },
      ]);
    });
    expect(text(rows(el)[0].children[4])).toBe('In sync');
    expect(text(rows(el)[1].children[4])).toBe('Drift');
    host.equals.set((a, b) => a === b);
    fixture.detectChanges();
    expect(text(rows(el)[0].children[4])).toBe('Drift');
  });

  it('changes values in place: a live update keeps the rows', async () => {
    const { el, fixture, host } = await setup();
    const before = rowOf(el, 'CSV block cache');
    host.props.set(REFERENCE.map((p) => (p.id === 'cache' ? { ...p, observed: 2048 } : p)));
    fixture.detectChanges();
    const after = rowOf(el, 'CSV block cache');
    expect(after, 'the same row element, tracked by id').toBe(before);
    expect(text(after.children[4])).toBe('In sync');
  });

  it('follows the focus when the row whose action held it comes into sync', async () => {
    const { el, fixture, host } = await setup();
    const apply = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    apply.focus();
    expect(document.activeElement).toBe(apply);
    // Applied: the row is in sync, its button goes.
    host.props.set(
      REFERENCE.map((p) =>
        p.id === 'qos' ? { ...p, configured: p.desired, observed: p.desired } : p,
      ),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    const remediate = cells(rowOf(el, 'CSV block cache'))[5].querySelector('button')!;
    expect(document.activeElement, 'the next row’s action').toBe(remediate);

    // Remediated, nothing left: Reconcile now.
    host.props.set(
      REFERENCE.map((p) =>
        p.id === 'qos' || p.id === 'cache'
          ? { ...p, configured: p.desired, observed: p.desired }
          : p,
      ),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    const reconcile = el.querySelectorAll<HTMLButtonElement>(
      '.naif-state-compare__tools button',
    )[1];
    expect(document.activeElement).toBe(reconcile);
  });

  it('follows a pressed button even where a click does not focus it (Safari)', async () => {
    const { el, fixture, host } = await setup();
    const apply = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    apply.click();
    expect(document.activeElement, 'the click left the focus on the page').not.toBe(apply);
    host.props.set(
      REFERENCE.map((p) =>
        p.id === 'qos' ? { ...p, configured: p.desired, observed: p.desired } : p,
      ),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(
      cells(rowOf(el, 'CSV block cache'))[5].querySelector('button'),
    );
  });

  it('takes the action before when there is none after', async () => {
    const { el, fixture, host } = await setup();
    const remediate = cells(rowOf(el, 'CSV block cache'))[5].querySelector('button')!;
    remediate.focus();
    host.props.set(REFERENCE.map((p) => (p.id === 'cache' ? { ...p, observed: 2048 } : p)));
    fixture.detectChanges();
    await fixture.whenStable();
    const apply = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    expect(document.activeElement).toBe(apply);
  });

  it('leaves the focus where the user put it', async () => {
    const { el, fixture, host } = await setup();
    const apply = cells(rowOf(el, 'Storage QoS policy'))[5].querySelector('button')!;
    apply.focus();
    const elsewhere = el.querySelector<HTMLButtonElement>('#elsewhere')!;
    elsewhere.focus();
    host.props.set(
      REFERENCE.map((p) =>
        p.id === 'qos' ? { ...p, configured: p.desired, observed: p.desired } : p,
      ),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(elsewhere);
  });

  it('passes dense to the grid', async () => {
    const { el } = await setup((h) => h.dense.set(true));
    expect(el.querySelector('naif-datagrid')?.getAttribute('data-naif-density')).toBe('compact');
  });

  it("speaks the app's language", async () => {
    const { el } = await setup(undefined, [
      provideNaifStateCompareText({
        lang: 'tr',
        columns: { ...NAIF_STATE_COMPARE_TEXT_EN.columns, property: 'Özellik', status: 'Durum' },
        inSync: 'Eşit',
        terms: {
          ...NAIF_STATE_COMPARE_TEXT_EN.terms,
          configured: 'what the controller has applied',
        },
      }),
    ]);
    expect(el.querySelector('naif-state-compare')?.getAttribute('lang')).toBe('tr');
    const heads = [...el.querySelectorAll('thead tr:last-child th')].map((th) => text(th));
    expect(heads.slice(0, 5)).toEqual(['Özellik', 'Desired', 'Configured', 'Observed', 'Durum']);
    expect(text(rowOf(el, 'Volume count').children[4])).toBe('Eşit');
    expect(text(el.querySelector('.naif-datagrid__footer'))).toContain(
      'Configured — what the controller has applied',
    );
    expect(text(el.querySelector('.naif-datagrid__footer')), 'the rest stays English').toContain(
      'Observed — what the target reports',
    );
  });

  it('carries no native title anywhere (K-13)', async () => {
    const { el } = await setup();
    expect(el.querySelector('[title]')).toBeNull();
  });
});
