import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { NaifStatus } from '@akcelik/naif/core';
import {
  NaifCard,
  NaifCardBlock,
  NaifCardFooter,
  NaifCardHeader,
  NaifCardHeaderActions,
  NaifCardHeaderLeading,
  NaifCardHeaderMeta,
  NaifCardHeaderNote,
  type NaifCardHeaderLevel,
} from './card';

@Component({
  imports: [NaifCard, NaifCardHeader, NaifCardBlock, NaifCardFooter],
  template: `
    <naif-card
      [status]="status()"
      [interactive]="interactive()"
      [selected]="selected()"
      [dense]="dense()"
      [loading]="loading()"
      [collapsible]="collapsible()"
      [(collapsed)]="collapsed"
    >
      <naif-card-header icon="host" title="HV-DC2-N03" />
      <naif-card-block>Two hosts are 4 minutes apart.</naif-card-block>
      <naif-card-footer><button type="button">Apply</button></naif-card-footer>
    </naif-card>
  `,
})
class Rich {
  status = signal<NaifStatus>('neutral');
  interactive = signal(false);
  selected = signal(false);
  dense = signal(false);
  loading = signal(false);
  collapsible = signal(false);
  collapsed = signal(false);
}

function rich() {
  const fixture = TestBed.createComponent(Rich);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const card = el.querySelector('naif-card') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, card };
}

describe('NaifCard', () => {
  it('is a sheet in its frame: header, block and footer in order', () => {
    const { card } = rich();
    expect(card.classList).toContain('naif-card');
    const parts = Array.from(card.children).map((c) => c.tagName.toLowerCase());
    expect(parts).toEqual(['naif-card-header', 'naif-card-block', 'naif-card-footer']);
    expect(card.querySelector('naif-card-block')?.classList).toContain('naif-card-block');
    expect(card.querySelector('naif-card-footer')?.classList).toContain('naif-card-footer');
  });

  it('has no line round it: a transparent edge, lifted by the sheet shadow (K-80)', () => {
    const { card, host, fixture } = rich();
    const style = getComputedStyle(card);
    expect(style.borderTopColor, 'edge').toBe('rgba(0, 0, 0, 0)');
    expect(style.getPropertyValue('box-shadow'), 'rest').toBe('var(--nf-sheet-shadow)');
    host.interactive.set(true);
    fixture.detectChanges();
    card.setAttribute('data-naif-state', 'hover');
    expect(getComputedStyle(card).getPropertyValue('box-shadow'), 'hover').toBe(
      'var(--nf-sheet-shadow-hover)',
    );
  });

  it('says its state with the dot before the title, and its word', () => {
    const { fixture, host, card } = rich();
    expect(card.querySelector('naif-status-dot'), 'neutral: no dot').toBeNull();
    expect(card.hasAttribute('data-status')).toBe(false);
    host.status.set('warning');
    fixture.detectChanges();
    const dot = card.querySelector('.naif-card-header__main naif-status-dot') as HTMLElement;
    expect(dot.classList).toContain('naif-status-dot--warning');
    expect(dot.textContent?.trim()).toBe('Warning');
    expect(card.getAttribute('data-status')).toBe('warning');
  });

  it('marks interactive, selected and dense on its host', () => {
    const { fixture, host, card } = rich();
    host.interactive.set(true);
    host.selected.set(true);
    host.dense.set(true);
    fixture.detectChanges();
    expect(card.classList).toContain('naif-card--interactive');
    expect(card.classList).toContain('naif-card--selected');
    expect(card.classList).toContain('naif-card--dense');
  });

  it('loading: busy for assistive technology, with the loading line on its top', () => {
    const { fixture, host, card } = rich();
    expect(card.querySelector('naif-loading-line')).toBeNull();
    host.loading.set(true);
    fixture.detectChanges();
    expect(card.getAttribute('aria-busy')).toBe('true');
    expect(card.classList).toContain('naif-card--loading');
    expect(card.querySelector(':scope > naif-loading-line')).not.toBeNull();
  });

  it('renders the header icon', () => {
    const { card } = rich();
    expect(card.querySelector('.naif-card-header__icon')).not.toBeNull();
  });

  it('collapsible: a named arrow folds it, two-way', () => {
    const { fixture, host, card } = rich();
    expect(card.querySelector('.naif-card-header__toggle'), 'plain: no arrow').toBeNull();
    host.collapsible.set(true);
    fixture.detectChanges();
    const arrow = card.querySelector('.naif-card-header__toggle') as HTMLButtonElement;
    expect(arrow.getAttribute('type')).toBe('button');
    expect(arrow.getAttribute('aria-expanded')).toBe('true');
    expect(arrow.getAttribute('aria-label')).toBe('Collapse');
    arrow.click();
    fixture.detectChanges();
    expect(host.collapsed()).toBe(true);
    expect(card.classList).toContain('naif-card--collapsed');
    expect(arrow.getAttribute('aria-expanded')).toBe('false');
    expect(arrow.getAttribute('aria-label')).toBe('Expand');
  });

  it('toggle() is public', () => {
    const { fixture, host, card } = rich();
    host.collapsible.set(true);
    fixture.detectChanges();
    const instance = fixture.debugElement
      .query((d) => d.nativeElement === card)
      .injector.get(NaifCard);
    instance.toggle();
    fixture.detectChanges();
    expect(host.collapsed()).toBe(true);
  });
});

describe('NaifCardHeader — title, meta, note, actions', () => {
  @Component({
    imports: [
      NaifCard,
      NaifCardHeader,
      NaifCardHeaderMeta,
      NaifCardHeaderNote,
      NaifCardHeaderActions,
    ],
    template: `
      <naif-card>
        <naif-card-header icon="storage" title="Capacity" variant="overline">
          <span naifCardHeaderMeta class="meta">92% used</span>
          <span naifCardHeaderNote class="note">read 2 min ago</span>
          <button type="button" naifCardHeaderActions class="act">Rename…</button>
        </naif-card-header>
      </naif-card>
      <naif-card class="uistruct">
        <naif-card-header heading="Volumes" appearance="overline" />
      </naif-card>
      <naif-card class="legacy">
        <naif-card-header><span class="words">Hosts</span></naif-card-header>
      </naif-card>
    `,
  })
  class Slots {}

  function build() {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('orders icon · title · meta, then the note and actions at the end', () => {
    const el = build();
    const main = el.querySelector('.naif-card-header__main')!;
    const end = el.querySelector('.naif-card-header__end')!;
    expect(main.querySelector('.naif-card-header__icon')).not.toBeNull();
    expect(main.querySelector('.naif-card-header__title')?.textContent?.trim()).toBe('Capacity');
    expect(main.querySelector('.meta')).not.toBeNull();
    expect(end.querySelector('.note')?.classList).toContain('naif-card-header__note');
    expect(end.querySelector('.act')?.classList).toContain('naif-card-header__actions');
    expect(el.querySelector('naif-card-header')?.classList).toContain('naif-card-header--overline');
  });

  it('takes UIStruct’s names: heading for title, appearance for variant', () => {
    const el = build();
    const header = el.querySelector('.uistruct naif-card-header') as HTMLElement;
    expect(header.querySelector('.naif-card-header__title')?.textContent?.trim()).toBe('Volumes');
    expect(header.classList).toContain('naif-card-header--overline');
  });

  it('leaves no native tooltip: the title is the header’s words (K-13)', () => {
    const el = build();
    expect(el.querySelector('naif-card-header')?.hasAttribute('title')).toBe(false);
  });

  it('a header that only projects its words renders them, with no title of its own', () => {
    const el = build();
    const header = el.querySelector('.legacy naif-card-header') as HTMLElement;
    expect(header.querySelector('.naif-card-header__main .words')).not.toBeNull();
    expect(header.querySelector('.naif-card-header__title')).toBeNull();
    expect(header.classList).not.toContain('naif-card-header--overline');
  });
});

describe('NaifCard — level, wrap, leading slot, fill', () => {
  @Component({
    imports: [NaifCard, NaifCardHeader, NaifCardHeaderLeading],
    template: `
      <naif-card [fill]="fill()">
        <naif-card-header title="Host Update Manager" [level]="level()" [wrap]="wrap()">
          <span naifCardHeaderLeading class="grip">⠿</span>
        </naif-card-header>
      </naif-card>
    `,
  })
  class Host {
    level = signal<NaifCardHeaderLevel>(null);
    wrap = signal(false);
    fill = signal(false);
  }

  function build() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('a span by default, the real heading at a level', () => {
    const { fixture, host, el } = build();
    const title = () => el.querySelector('.naif-card-header__title')!;
    expect(title().tagName).toBe('SPAN');
    for (const level of [2, 3, 4, 5, 6] as const) {
      host.level.set(level);
      fixture.detectChanges();
      expect(title().tagName).toBe('H' + level);
    }
  });

  it('wrap is opt-in and marks the header', () => {
    const { fixture, host, el } = build();
    const header = el.querySelector('naif-card-header')!;
    expect(header.classList).not.toContain('naif-card-header--wrap');
    host.wrap.set(true);
    fixture.detectChanges();
    expect(header.classList).toContain('naif-card-header--wrap');
  });

  it('leads with the leading slot, and fill marks the card', () => {
    const { fixture, host, el } = build();
    const main = el.querySelector('.naif-card-header__main')!;
    expect(main.firstElementChild?.classList).toContain('grip');
    const card = el.querySelector('naif-card')!;
    expect(card.classList).not.toContain('naif-card--fill');
    host.fill.set(true);
    fixture.detectChanges();
    expect(card.classList).toContain('naif-card--fill');
  });
});

describe('NaifCard — the whole header toggles (opt-in)', () => {
  @Component({
    imports: [NaifCard, NaifCardHeader, NaifCardBlock],
    template: `
      <naif-card collapsible [headerToggles]="opt()" [(collapsed)]="closed">
        <naif-card-header title="Cluster time">
          <button type="button" class="act" (click)="runs = runs + 1">Re-run</button>
        </naif-card-header>
        <naif-card-block>Two hosts are 4 minutes apart.</naif-card-block>
      </naif-card>
    `,
  })
  class Host {
    opt = signal(true);
    closed = signal(false);
    runs = 0;
  }

  function build() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      el,
      host: fixture.componentInstance,
      header: el.querySelector('naif-card-header') as HTMLElement,
      title: el.querySelector('.naif-card-header__title') as HTMLElement,
      arrow: el.querySelector('.naif-card-header__toggle') as HTMLButtonElement,
    };
  }

  it('folds from a click on the title, and offers the pointer that says so', () => {
    const { fixture, host, header, title } = build();
    expect(header.classList).toContain('naif-card-header--toggles');
    title.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.closed()).toBe(true);
    title.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.closed()).toBe(false);
  });

  it('folds once when the arrow is used, not twice', () => {
    const { fixture, host, arrow } = build();
    arrow.click();
    fixture.detectChanges();
    expect(host.closed()).toBe(true);
    expect(arrow.getAttribute('aria-expanded')).toBe('false');
  });

  it('leaves a button in the header its own click', () => {
    const { fixture, el, host } = build();
    (el.querySelector('button.act') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.runs).toBe(1);
    expect(host.closed()).toBe(false);
  });

  it('does nothing without the opt-in', () => {
    const { fixture, host, header, title } = build();
    host.opt.set(false);
    fixture.detectChanges();
    expect(header.classList).not.toContain('naif-card-header--toggles');
    title.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.closed()).toBe(false);
  });
});

/** A card with a status and no title, as a UIStruct application writes one (K-73). */
@Component({
  imports: [NaifCard, NaifCardHeader, NaifCardBlock],
  template: `
    <naif-card class="bare" [status]="status()">
      <naif-card-block>Keep these recovery codes somewhere safe.</naif-card-block>
    </naif-card>
    <naif-card class="untitled" status="warning">
      <naif-card-header />
      <naif-card-block>Codes</naif-card-block>
    </naif-card>
    <naif-card class="outer" status="critical">
      <naif-card-block>
        <naif-card class="inner"><naif-card-header title="Inner" /></naif-card>
      </naif-card-block>
    </naif-card>
  `,
})
class Untitled {
  status = signal<NaifStatus>('warning');
}

describe('NaifCard — a status without a title (K-73)', () => {
  function untitled() {
    const fixture = TestBed.createComponent(Untitled);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const card = (cls: string) => el.querySelector(`naif-card.${cls}`) as HTMLElement;
    return { fixture, host: fixture.componentInstance, card };
  }

  it('with no header, the card draws the dot and says its word first', () => {
    const { fixture, host, card } = untitled();
    const dot = card('bare').querySelector(':scope > .naif-card__status naif-status-dot');
    expect(dot?.classList).toContain('naif-status-dot--warning');
    expect(card('bare').textContent?.trim().startsWith('Warning')).toBe(true);
    host.status.set('neutral');
    fixture.detectChanges();
    expect(card('bare').querySelector('naif-status-dot'), 'neutral: no dot').toBeNull();
  });

  it('a header without a title carries it once; a nested card’s header is its own', () => {
    const { card } = untitled();
    expect(card('untitled').querySelectorAll('naif-status-dot').length).toBe(1);
    expect(card('untitled').querySelector('.naif-card-header__main naif-status-dot')).toBeTruthy();
    expect(card('outer').querySelector(':scope > .naif-card__status naif-status-dot')).toBeTruthy();
    expect(card('inner').querySelector('naif-status-dot')).toBeNull();
  });
});
