import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCrumb } from '@akcelik/naif/breadcrumb';
import { NaifStatus } from '@akcelik/naif/core';
import { NaifIconKey } from '@akcelik/naif/icon';
import { NaifEmptyState, NaifEmptyVariant, NaifEmptyVariantExtra } from './empty-state';
import { provideNaifEmptyStateText } from './empty-state-text';

// Today, at 08:46:02 in the user's zone: a time of today is said as HH:mm alone (R-40).
const NOW = new Date();
const AT = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 8, 46, 2);
const AT_ISO = AT.toISOString().replace(/\.000Z$/, 'Z');
const hhmm = (d: Date) =>
  new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    d,
  );

@Component({
  imports: [NaifEmptyState, NaifButton],
  template: `<naif-empty-state
    [variant]="variant()"
    [noun]="noun()"
    [title]="title()"
    [level]="level()"
    [titleLevel]="titleLevel()"
    [description]="description()"
    [icon]="icon()"
    [size]="size()"
    [status]="status()"
    [tone]="tone()"
    [query]="query()"
    [filter]="filter()"
    [source]="source()"
    [since]="since()"
    [asOf]="asOf()"
    [errorKind]="errorKind()"
    [requestId]="requestId()"
    [retryable]="retryable()"
    [object]="object()"
    [requiredRole]="requiredRole()"
    [lastKnown]="lastKnown()"
    [parent]="parent()"
    [whoCan]="whoCan()"
    [delayed]="delayed()"
    [line]="line()"
    [live]="live()"
    (clear)="cleared = cleared + 1"
    (retry)="retried = retried + 1"
  >
    @if (actions()) {
      <button naif-button variant="primary" icon="plus">Create VM</button>
      <button naif-button variant="flat">Import from vSphere</button>
    }
  </naif-empty-state>`,
})
class Host {
  variant = signal<NaifEmptyVariant | NaifEmptyVariantExtra>('empty');
  noun = signal('virtual machines');
  title = signal('');
  level = signal<2 | 3 | 4 | 5 | 6 | null | undefined>(undefined);
  titleLevel = signal<2 | 3 | 4 | 5 | 6 | null | undefined>(undefined);
  description = signal('');
  icon = signal<NaifIconKey | ''>('');
  size = signal<'md' | 'sm'>('md');
  status = signal<NaifStatus | undefined>(undefined);
  tone = signal('');
  query = signal('');
  filter = signal<string | null>(null);
  source = signal('');
  since = signal<Date | string | null>(null);
  asOf = signal<Date | string | null>(null);
  errorKind = signal('');
  requestId = signal('');
  retryable = signal(true);
  object = signal('');
  requiredRole = signal('');
  lastKnown = signal('');
  parent = signal<NaifCrumb | null>(null);
  whoCan = signal('');
  delayed = signal(true);
  line = signal(true);
  live = signal(true);
  actions = signal(false);
  cleared = 0;
  retried = 0;
}

/** A state on a page that does not listen to (retry) (K-73). */
@Component({
  imports: [NaifEmptyState],
  template: `<naif-empty-state [variant]="variant()" source="HV-DC2-N05" errorKind="HTTP 503" />`,
})
class Unheard {
  variant = signal<NaifEmptyVariant | NaifEmptyVariantExtra>('error');
}

function setup(init: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  render();
  const el = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('naif-empty-state')!;
  const text = (sel: string) =>
    el.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
  const buttons = () =>
    [...el.querySelectorAll<HTMLElement>('button, a')].map((b) => b.textContent?.trim());
  return { host: fixture.componentInstance, el, render, text, buttons };
}

describe('NaifEmptyState', () => {
  afterEach(() => vi.useRealTimers());

  describe('empty', () => {
    it('is a dashed glyph box, a title, one sentence, at most two buttons, centred', () => {
      const { el, text, buttons } = setup((h) => {
        h.icon.set('vm');
        h.description.set('VMs appear here when hosts in DC2.TnD.CL.01 report them.');
        h.actions.set(true);
      });
      expect(el.classList).toContain('naif-empty-state--centred');
      const box = el.querySelector('.naif-empty-state__box')!;
      expect(box.getAttribute('aria-hidden'), 'the glyph is decoration').toBe('true');
      expect(box.querySelectorAll('svg')).toHaveLength(1);
      expect(text('.naif-empty-state__title')).toBe('No virtual machines yet');
      expect(text('.naif-empty-state__description')).toBe(
        'VMs appear here when hosts in DC2.TnD.CL.01 report them.',
      );
      expect(buttons()).toEqual(['Create VM', 'Import from vSphere']);
    });

    it('says who can act, in place of the buttons, when the user may not', () => {
      const { el, text, buttons } = setup((h) => {
        h.actions.set(true);
        h.whoCan.set('A Compute Operator can create VMs in DC2.TnD.CL.01.');
      });
      expect(buttons(), 'no button the user cannot use').toEqual([]);
      expect(text('.naif-empty-state__who')).toBe(
        'A Compute Operator can create VMs in DC2.TnD.CL.01.',
      );
      expect(el.querySelector('.naif-empty-state__actions')).toBeNull();
    });

    it('takes the page’s title: an h3 by default, any level on request, a paragraph for null', () => {
      const { el, render, host, text } = setup((h) => h.title.set('No VMs in DC2 yet'));
      expect(el.querySelector('h3.naif-empty-state__title'), 'an h3 by default').not.toBeNull();
      expect(text('.naif-empty-state__title')).toBe('No VMs in DC2 yet');
      for (const level of [2, 3, 4, 5, 6] as const) {
        host.level.set(level);
        render();
        expect(el.querySelector('.naif-empty-state__title')?.tagName).toBe('H' + level);
      }
      host.level.set(null);
      render();
      const plain = el.querySelector('.naif-empty-state__title')!;
      expect(plain.tagName, 'inside a place already named').toBe('P');
      expect(plain.textContent?.trim()).toBe('No VMs in DC2 yet');
    });

    it('takes UIStruct’s titleLevel when level is unset; level wins', () => {
      const { el, render, host } = setup((h) => h.title.set('No VMs in DC2 yet'));
      host.titleLevel.set(null);
      render();
      expect(el.querySelector('.naif-empty-state__title')?.tagName).toBe('P');
      host.titleLevel.set(5);
      render();
      expect(el.querySelector('.naif-empty-state__title')?.tagName).toBe('H5');
      host.level.set(2);
      render();
      expect(el.querySelector('.naif-empty-state__title')?.tagName, 'level wins').toBe('H2');
      host.level.set(null);
      render();
      expect(el.querySelector('.naif-empty-state__title')?.tagName, 'null is a choice').toBe('P');
    });

    it('never lends its title to the native tooltip', () => {
      const { el } = setup((h) => h.title.set('No VMs in DC2 yet'));
      expect(el.hasAttribute('title')).toBe(false);
    });

    it('sm is the narrow row: the glyph smaller, on the title’s line; md is unchanged', () => {
      const { el, host, render } = setup();
      expect(el.classList).not.toContain('naif-empty-state--sm');
      const glyph = () =>
        el
          .querySelector<HTMLElement>('.naif-empty-state__box naif-icon')!
          .style.getPropertyValue('--naif-icon-size');
      expect(glyph()).toBe('20px');
      host.size.set('sm');
      render();
      expect(el.classList).toContain('naif-empty-state--sm');
      expect(glyph()).toBe('16px');
    });

    it('takes a status word as its status; any other colour is not drawn', () => {
      const { el, host, render } = setup();
      expect(el.hasAttribute('data-naif-tone'), 'quiet ink by default').toBe(false);
      for (const status of ['accent', 'success', 'warning', 'critical'] as const) {
        host.status.set(status);
        render();
        expect(el.getAttribute('data-naif-tone')).toBe(status);
      }
      host.status.set('neutral');
      render();
      expect(el.hasAttribute('data-naif-tone'), 'neutral').toBe(false);
      host.status.set(undefined);
      for (const tone of ['warning', 'purple', '#f00']) {
        host.tone.set(tone);
        render();
        expect(el.getAttribute('data-naif-tone'), 'UIStruct’s tone: ' + tone).toBe(
          tone === 'warning' ? 'warning' : null,
        );
      }
      host.tone.set('warning');
      host.status.set('critical');
      render();
      expect(el.getAttribute('data-naif-tone'), 'status wins').toBe('critical');
    });
  });

  describe('no match', () => {
    it('is one line with the query apart and a quiet Clear filter; no glyph', () => {
      const { el, host, render, text } = setup((h) => {
        h.variant.set('no-match');
        h.noun.set('VMs');
        h.query.set('  zzz ');
        h.filter.set('Running');
      });
      expect(text('.naif-empty-state__row')).toContain('No VMs match “zzz” in Running.');
      expect(el.querySelector('.naif-empty-state__query')?.textContent).toBe('“zzz”');
      expect(el.querySelector('.naif-empty-state__box'), 'no glyph').toBeNull();
      const clear = el.querySelector<HTMLButtonElement>('button')!;
      expect(clear.textContent?.trim()).toBe('Clear filter');
      expect(clear.classList).toContain('naif-button--flat');
      clear.click();
      render();
      expect(host.cleared).toBe(1);
    });

    it('treats the query as text, never markup', () => {
      const { el } = setup((h) => {
        h.variant.set('no-match');
        h.query.set('<img src=x onerror=alert(1)><b>x</b>');
      });
      expect(el.querySelector('img'), 'no element was made of it').toBeNull();
      expect(el.querySelector('.naif-empty-state__query b')).toBeNull();
      expect(el.querySelector('.naif-empty-state__query')?.textContent).toBe(
        '“<img src=x onerror=alert(1)><b>x</b>”',
      );
    });
  });

  describe('loading', () => {
    it('shows nothing at all for a load under 400 ms, then the line and the words, politely', () => {
      vi.useFakeTimers();
      const { el, host, render } = setup((h) => h.variant.set('loading'));
      const line = el.querySelector<HTMLElement>('naif-loading-line')!;
      expect(el.getAttribute('aria-live'), 'the place is a polite live region').toBe('polite');
      expect(line.hidden, 'not before 400 ms').toBe(true);
      expect(el.textContent?.trim(), 'no word either').toBe('');
      expect(el.classList).toContain('naif-empty-state--waiting');
      expect(el.getAttribute('aria-busy'), 'the place is busy').toBe('true');
      vi.advanceTimersByTime(399);
      render();
      expect(line.hidden).toBe(true);
      vi.advanceTimersByTime(1);
      render();
      expect(line.hidden).toBe(false);
      expect(line.getAttribute('role')).toBe('progressbar');
      expect(line.getAttribute('aria-label')).toBe('Loading virtual machines');
      expect(el.querySelector('.naif-empty-state__words')?.textContent).toBe(
        'Loading virtual machines…',
      );
      host.variant.set('error');
      render();
      expect(el.querySelector('naif-loading-line'), 'the line goes with the load').toBeNull();
      expect(el.hasAttribute('aria-busy'), 'and so does busy').toBe(false);
    });

    it('a load that ends before the delay never shows', () => {
      vi.useFakeTimers();
      const { el, host, render } = setup((h) => h.variant.set('loading'));
      vi.advanceTimersByTime(300);
      host.variant.set('empty');
      render();
      vi.advanceTimersByTime(500);
      render();
      expect(el.querySelector('naif-loading-line')).toBeNull();
      expect(el.textContent).not.toContain('Loading');
    });

    it('shows at once when its holder has waited, and leaves the line to a holder that draws it', () => {
      const { el } = setup((h) => {
        h.variant.set('loading');
        h.delayed.set(false);
        h.line.set(false);
        h.live.set(false);
      });
      expect(el.querySelector('naif-loading-line')).toBeNull();
      expect(el.querySelector('.naif-empty-state__words')?.textContent).toBe(
        'Loading virtual machines…',
      );
      expect(el.hasAttribute('aria-live'), 'the holder is the live region').toBe(false);
    });

    it('refreshing is the line alone, taking no room; the band says the word', () => {
      vi.useFakeTimers();
      const { el, render } = setup((h) => h.variant.set('refreshing'));
      vi.advanceTimersByTime(400);
      render();
      const line = el.querySelector<HTMLElement>('naif-loading-line')!;
      expect(line.hidden).toBe(false);
      expect(line.getAttribute('aria-label')).toBe('Refreshing');
      expect(el.classList).toContain('naif-empty-state--refreshing');
      expect(el.textContent?.trim(), 'no words of its own').toBe('');
    });
  });

  describe('partial and stale', () => {
    it('partial: a watch line — which source, since when — and Retry now', () => {
      const { el, host, render, text } = setup((h) => {
        h.variant.set('partial');
        h.source.set('HV-DC2-N05');
        h.since.set(AT);
        h.description.set('Its 18 VMs are not in this list.');
      });
      expect(el.classList).toContain('naif-empty-state--line');
      expect(el.querySelector('.naif-empty-state__warn'), 'the warning mark').not.toBeNull();
      expect(text('.naif-empty-state__said')).toBe(
        `HV-DC2-N05 has not answered since ${hhmm(AT)}. Its 18 VMs are not in this list.`,
      );
      expect(el.querySelector('.naif-empty-state__source')?.textContent, 'the source, mono').toBe(
        'HV-DC2-N05',
      );
      const time = el.querySelector('time')!;
      expect(time.getAttribute('datetime'), 'the UTC instant').toBe(AT_ISO);
      expect(time.textContent?.trim()).toBe(hhmm(AT));
      const retry = el.querySelector<HTMLButtonElement>('button')!;
      expect(retry.textContent?.trim()).toBe('Retry now');
      retry.click();
      render();
      expect(host.retried).toBe(1);
      host.retryable.set(false);
      render();
      expect(el.querySelector('button')).toBeNull();
    });

    it('stale: the dashed ring of the unknown and "as of" — never green', () => {
      const { el, text } = setup((h) => {
        h.variant.set('stale');
        h.source.set('HV-DC2-N05');
        h.asOf.set(AT_ISO);
      });
      expect(el.querySelector('.naif-empty-state__ring'), 'the dashed ring').not.toBeNull();
      expect(el.querySelector('.naif-empty-state__warn')).toBeNull();
      expect(text('.naif-empty-state__said')).toBe(
        `Data as of ${hhmm(AT)} — HV-DC2-N05 has not reported since.`,
      );
      expect(el.querySelector('time')?.getAttribute('datetime')).toBe(AT_ISO);
    });
  });

  describe('error', () => {
    it('is a red dot, a critical title, the sentence, a mono code box, Retry and Copy details', async () => {
      const writeText = vi.fn(() => Promise.resolve());
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      const { el, host, render, text, buttons } = setup((h) => {
        h.variant.set('error');
        h.source.set('HV-DC2-N05');
        h.errorKind.set('WinRM timeout');
        h.requestId.set('01JE2XQ7M4R9');
        h.description.set('HV-DC2-N05 did not answer within 30 s. Other hosts loaded.');
      });
      expect(el.querySelector('.naif-empty-state__title .naif-empty-state__dot')).not.toBeNull();
      expect(text('.naif-empty-state__title')).toBe('Couldn’t load virtual machines');
      expect(text('.naif-empty-state__code')).toBe('WinRM timeout · HV-DC2-N05 · req 01JE2XQ7M4R9');
      expect(buttons()).toEqual(['Retry', 'Copy details']);
      const [retry, copy] = [...el.querySelectorAll<HTMLButtonElement>('button')];
      retry.click();
      expect(host.retried).toBe(1);
      copy.click();
      await Promise.resolve();
      render();
      expect(writeText).toHaveBeenCalledWith('WinRM timeout · HV-DC2-N05 · req 01JE2XQ7M4R9');
      expect(text('.naif-empty-state__sr'), 'said once it is there').toBe('Copied');
    });

    it('never shows a stack trace: each part of the code box is one line', () => {
      const { text } = setup((h) => {
        h.variant.set('error');
        h.errorKind.set(
          'TypeError: x is undefined\n    at load (vm.ts:12)\n    at run (main.ts:4)',
        );
        h.requestId.set('01JE2XQ7M4R9');
      });
      expect(text('.naif-empty-state__code')).toBe('TypeError: x is undefined · req 01JE2XQ7M4R9');
    });
  });

  describe('denied and not found', () => {
    it('denied: no access to the object, and the role it needs', () => {
      const { el, text } = setup((h) => {
        h.variant.set('denied');
        h.object.set('DC2.TnD.CL.01');
        h.requiredRole.set('Cluster Reader');
      });
      expect(text('.naif-empty-state__title')).toBe('You don’t have access to DC2.TnD.CL.01');
      expect(text('.naif-empty-state__description')).toBe(
        'Viewing it requires the Cluster Reader role.',
      );
      expect(el.querySelector('.naif-empty-state__box naif-icon')).not.toBeNull();
    });

    it('not found: gone, where it was last, and a link back to the parent', () => {
      const { el, text } = setup((h) => {
        h.variant.set('notfound');
        h.icon.set('vm');
        h.object.set('SQL-PRD-01');
        h.lastKnown.set('DC2.TnD.CL.01, on HV-DC2-N03');
        h.parent.set({ label: 'DC2.TnD.CL.01', href: '/clusters/dc2-tnd-cl-01' });
      });
      expect(text('.naif-empty-state__title')).toBe('SQL-PRD-01 no longer exists');
      expect(text('.naif-empty-state__description')).toBe(
        'Last seen in DC2.TnD.CL.01, on HV-DC2-N03.',
      );
      const back = el.querySelector<HTMLAnchorElement>('a')!;
      expect(back.textContent?.trim()).toBe('Back to DC2.TnD.CL.01');
      expect(back.getAttribute('href')).toBe('/clusters/dc2-tnd-cl-01');
    });

    it('draws each preset’s own glyph unless the page names one: folder, lock, search', () => {
      const svg = (variant: NaifEmptyVariant, icon: NaifIconKey | '') =>
        setup((h) => {
          h.variant.set(variant);
          h.icon.set(icon);
        }).el.querySelector('.naif-empty-state__box svg')!.innerHTML;
      expect(svg('empty', '')).toBe(svg('empty', 'folder'));
      expect(svg('denied', '')).toBe(svg('denied', 'lock'));
      expect(svg('notfound', '')).toBe(svg('notfound', 'search'));
      expect(svg('notfound', 'vm')).not.toBe(svg('notfound', 'search'));
    });

    it('not found: the parent may be a router link', () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const { el } = setup((h) => {
        h.variant.set('notfound');
        h.object.set('SQL-PRD-01');
        h.parent.set({ label: 'DC2.TnD.CL.01', link: ['/clusters', 'dc2'] });
      });
      expect(el.querySelector('a')?.getAttribute('href')).toBe('/clusters/dc2');
    });
  });

  it('draws no spinner, no skeleton, no illustration: one small glyph at most, still', () => {
    vi.useFakeTimers();
    const kinds: (NaifEmptyVariant | NaifEmptyVariantExtra)[] = [
      'empty',
      'no-match',
      'loading',
      'refreshing',
      'partial',
      'error',
      'stale',
      'denied',
      'notfound',
    ];
    for (const kind of kinds) {
      const { el, render } = setup((h) => {
        h.variant.set(kind);
        h.source.set('HV-DC2-N05');
        h.asOf.set(AT);
      });
      vi.advanceTimersByTime(400);
      render();
      const drawn = [...el.querySelectorAll('svg')].filter((s) => !s.closest('button, a'));
      expect(drawn.length, `${kind}: at most the glyph`).toBeLessThanOrEqual(1);
      expect(el.querySelector('img, canvas, [role="img"]'), kind).toBeNull();
      const lines = el.querySelectorAll('naif-loading-line');
      expect(lines.length, `${kind}: only a load draws the line`).toBe(
        kind === 'loading' || kind === 'refreshing' ? 1 : 0,
      );
    }
  });

  it('speaks the app’s language when it is given; what is not given stays English', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifEmptyStateText({
          empty: (noun) => `Henüz ${noun} yok`,
          retry: 'Yeniden dene',
        }),
      ],
    });
    const { host, render, text, buttons } = setup((h) => h.noun.set('sanal makine'));
    expect(text('.naif-empty-state__title')).toBe('Henüz sanal makine yok');
    host.variant.set('error');
    host.errorKind.set('WinRM timeout');
    render();
    expect(buttons()).toEqual(['Yeniden dene', 'Copy details']);
  });

  it('draws Retry only while someone listens to (retry): a button that does nothing is not offered', () => {
    const fixture = TestBed.createComponent(Unheard);
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = (fixture.nativeElement as HTMLElement).querySelector('naif-empty-state')!;
    const words = () => [...el.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(words()).toEqual(['Copy details']);
    for (const variant of ['stale', 'partial'] as const) {
      fixture.componentInstance.variant.set(variant);
      render();
      expect(words(), variant).toEqual([]);
    }
    // A listener that comes later, from code, is heard at the next check.
    const heard: unknown[] = [];
    const state = fixture.debugElement.children[0].componentInstance as NaifEmptyState;
    state.retry.subscribe(() => heard.push(1));
    fixture.componentInstance.variant.set('stale');
    render();
    fixture.componentInstance.variant.set('error');
    render();
    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(heard).toHaveLength(1);
  });
});
