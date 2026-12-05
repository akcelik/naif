import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifMeter } from '@akcelik/naif/meter';
import { NaifCardGrid } from '@akcelik/naif/card';
import {
  NaifObjectCard,
  NaifObjectCardActions,
  NaifObjectCardContext,
  NaifObjectCardMeasure,
} from './object-card';

@Component({
  imports: [
    NaifObjectCard,
    NaifObjectCardMeasure,
    NaifObjectCardContext,
    NaifObjectCardActions,
    NaifCardGrid,
  ],
  template: `
    <naif-card-grid [columns]="4">
      <naif-object-card
        class="whole"
        kind="cluster"
        name="DC1.Prd.CL.01"
        context="DC1"
        status="success"
        statusText="Healthy"
        href="/clusters/dc1-prd-cl-01"
        [selected]="selected()"
        (opened)="open($event)"
      >
        <div naif-object-card-measure label="Hosts" [value]="8"></div>
        <div naif-object-card-measure label="VMs" [value]="1214"></div>
        <div naif-object-card-measure label="Memory" [value]="74" unit="%" status="warning"></div>
        <p naifObjectCardContext>8 hosts · 214 VMs · CPU 41%</p>
      </naif-object-card>

      <naif-object-card
        class="article"
        kind="host"
        name="HV-DC2-N03"
        context="DC2.TnD.CL.01"
        status="success"
        statusText="Up"
        href="/hosts/hv-dc2-n03"
      >
        <div naif-object-card-measure label="RAM" value="1.0" unit="TB"></div>
        <div naifObjectCardActions>
          <button type="button" class="act">Maintenance mode</button>
        </div>
      </naif-object-card>

      <naif-object-card
        class="plain"
        kind="vm"
        name="SQL-PRD-01"
        status="warning"
        statusText="Watch"
      />

      <naif-object-card
        class="compact-ok"
        variant="compact"
        kind="cluster"
        name="DC1.Prd.CL.02"
        status="success"
        statusText="Healthy"
        summary="8 hosts · 197 VMs"
        href="/clusters/dc1-prd-cl-02"
      >
        <div naif-object-card-measure label="CPU" [value]="36" unit="%"></div>
        <div naif-object-card-measure label="Mem" [value]="59" unit="%"></div>
      </naif-object-card>

      <naif-object-card
        class="compact-warning"
        variant="compact"
        kind="cluster"
        name="DC2.Prd.CL.01"
        status="warning"
        statusText="Watch"
        summary="231 VMs"
      />

      <naif-object-card
        class="stale"
        kind="csv"
        name="DC2.CSV.Prd.Int.T01.L001"
        status="success"
        statusText="Unknown"
        stale
        asOf="2026-12-02T08:46:00Z"
      >
        <div naif-object-card-measure label="Used" value="147" unit="GB"></div>
      </naif-object-card>
    </naif-card-grid>
  `,
})
class Host {
  selected = signal(false);
  opens = 0;
  open(event: MouseEvent) {
    event.preventDefault();
    this.opens++;
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const card = (name: string) => el.querySelector(`naif-object-card.${name}`) as HTMLElement;
  return { fixture, el, card };
}

const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex]';

/** Every interactive element in `root` with another interactive element around it. */
function nested(root: HTMLElement): Element[] {
  return Array.from(root.querySelectorAll(INTERACTIVE)).filter(
    (el) =>
      el.parentElement?.closest(INTERACTIVE) &&
      root.contains(el.parentElement.closest(INTERACTIVE)),
  );
}

describe('NaifObjectCard', () => {
  it('with no buttons inside, the whole card is one link', () => {
    const { card } = setup();
    const surface = card('whole').querySelector('.naif-object-card__surface') as HTMLAnchorElement;
    expect(surface.tagName, 'the card is an <a>').toBe('A');
    expect(surface.getAttribute('href')).toBe('/clusters/dc1-prd-cl-01');
    expect(card('whole').querySelector('article')).toBeNull();
    expect(card('whole').classList).toContain('naif-object-card--whole');
    expect(
      card('whole').querySelector('.naif-object-card__name')?.tagName,
      'the name is not a link of its own',
    ).toBe('SPAN');
  });

  it('with actions, the card is an article named by its name, and the name alone links', () => {
    const { card } = setup();
    const surface = card('article').querySelector('.naif-object-card__surface') as HTMLElement;
    expect(surface.tagName).toBe('ARTICLE');
    const name = card('article').querySelector('.naif-object-card__name') as HTMLAnchorElement;
    expect(name.tagName).toBe('A');
    expect(name.getAttribute('href')).toBe('/hosts/hv-dc2-n03');
    expect(surface.getAttribute('aria-labelledby'), 'named by its name').toBe(name.id);
    expect(
      card('article').querySelector('.naif-object-card__actions button')?.textContent?.trim(),
    ).toBe('Maintenance mode');
  });

  it('never puts one interactive element inside another (mandatory)', () => {
    const { el } = setup();
    for (const c of Array.from(el.querySelectorAll('naif-object-card')) as HTMLElement[])
      expect(nested(c), c.className).toEqual([]);
  });

  it('without a link it is a plain article, the name plain text', () => {
    const { card } = setup();
    expect(card('plain').querySelector('.naif-object-card__surface')?.tagName).toBe('ARTICLE');
    expect(card('plain').querySelector('a')).toBeNull();
  });

  it('introduces the object: glyph, LABEL "KIND · context", name, status', () => {
    const { card } = setup();
    const whole = card('whole');
    expect(whole.querySelector('naif-glyph')?.getAttribute('aria-hidden')).toBe('true');
    expect(whole.querySelector('.naif-object-card__label')?.textContent?.trim()).toBe(
      'Cluster · DC1',
    );
    const kind = whole.querySelector(
      '.naif-object-card__label .naif-object-card__kind',
    ) as HTMLElement;
    expect(kind.textContent, 'the kind word is the uppercase LABEL').toBe('Cluster');
    expect(kind.getAttribute('lang'), 'an English word: uppercased as English').toBe('en');
    expect(
      card('article')
        .querySelector('.naif-object-card__label .naif-object-card__where')
        ?.textContent?.trim(),
      'the context is its own span, kept in its own case',
    ).toBe('· DC2.TnD.CL.01');
    expect(whole.querySelector('.naif-object-card__name')?.textContent?.trim()).toBe(
      'DC1.Prd.CL.01',
    );
    const status = whole.querySelector('.naif-object-card__status naif-badge') as HTMLElement;
    expect(status.classList).toContain('naif-badge--success');
    expect(status.textContent?.trim()).toBe('Healthy');
    expect(
      card('plain').querySelector('.naif-object-card__label')?.textContent?.trim(),
      'no context: the kind alone',
    ).toBe('Virtual machine');
  });

  it('names a host in mono', () => {
    const { card } = setup();
    expect(card('article').classList).toContain('naif-object-card--mono');
    expect(card('whole').classList).not.toContain('naif-object-card--mono');
  });

  it('holds the measures in a <dl>: LABEL over value, the unit its own span', () => {
    const { card } = setup();
    const dl = card('whole').querySelector('dl.naif-object-card__measures') as HTMLElement;
    expect(dl).not.toBeNull();
    const measures = dl.querySelectorAll(':scope > .naif-object-card-measure');
    expect(measures.length).toBe(3);
    expect(measures[0].querySelector('dt')?.textContent?.trim()).toBe('Hosts');
    expect(
      measures[1].querySelector('.naif-object-card-measure__number')?.textContent,
      'a number by Intl.NumberFormat',
    ).toBe(new Intl.NumberFormat('en-US').format(1214));
    const memory = measures[2];
    expect(memory.querySelector('.naif-object-card-measure__unit')?.textContent).toBe('%');
    expect(memory.classList).toContain('naif-object-card-measure--warning');
    expect(
      memory.querySelector('.naif-object-card-measure__sr')?.textContent?.trim(),
      'the colour is never alone',
    ).toBe(', warning');
    const ram = card('article').querySelector('.naif-object-card-measure') as HTMLElement;
    expect(ram.querySelector('.naif-object-card-measure__number')?.textContent).toBe('1.0');
    expect(ram.querySelector('.naif-object-card-measure__unit')?.textContent).toBe(' TB');
  });

  it('parts its regions with dividers, only between regions that are there', () => {
    const { card } = setup();
    expect(card('whole').querySelectorAll('.naif-object-card__divider').length).toBe(2);
    expect(card('article').querySelectorAll('.naif-object-card__divider').length).toBe(1);
    expect(card('plain').querySelectorAll('.naif-object-card__divider').length).toBe(0);
    expect(card('whole').querySelector('.naif-object-card__context')?.textContent?.trim()).toBe(
      '8 hosts · 214 VMs · CPU 41%',
    );
  });

  it('selected: the double line, said as aria-current', () => {
    const { fixture, card } = setup();
    const surface = () => card('whole').querySelector('.naif-object-card__surface') as HTMLElement;
    expect(card('whole').classList).not.toContain('naif-object-card--selected');
    expect(surface().hasAttribute('aria-current')).toBe(false);
    fixture.componentInstance.selected.set(true);
    fixture.detectChanges();
    expect(card('whole').classList).toContain('naif-object-card--selected');
    expect(surface().getAttribute('aria-current')).toBe('true');
  });

  it('tells the page when its link is followed, so it can route', () => {
    const { fixture, card } = setup();
    (card('whole').querySelector('.naif-object-card__surface') as HTMLElement).click();
    expect(fixture.componentInstance.opens).toBe(1);
  });

  it('compact: one line, no LABEL; the normal state keeps its word for the screen reader', () => {
    const { card } = setup();
    const ok = card('compact-ok');
    expect(ok.classList).toContain('naif-object-card--compact');
    expect(ok.querySelector('.naif-object-card__label')).toBeNull();
    const status = ok.querySelector('.naif-object-card__summary naif-badge') as HTMLElement;
    expect(status.querySelector('.naif-badge__text')?.textContent?.trim()).toBe(
      '8 hosts · 197 VMs',
    );
    expect(status.querySelector('.naif-badge__sr')?.textContent?.trim()).toBe('Healthy:');
    expect(ok.querySelectorAll('.naif-object-card-measure').length).toBe(2);
  });

  it('compact: any other state says its word first, in its colour', () => {
    const { card } = setup();
    const status = card('compact-warning').querySelector('.naif-object-card__summary naif-badge')!;
    expect(status.classList).toContain('naif-badge--warning');
    expect(status.querySelector('.naif-badge__text')?.textContent?.trim()).toBe('Watch · 231 VMs');
    expect(status.querySelector('.naif-badge__sr')).toBeNull();
  });

  it('stale data is never healthy: the dashed ring and "as of"', () => {
    const { card } = setup();
    expect(card('stale').classList).toContain('naif-object-card--stale');
    const status = card('stale').querySelector('.naif-object-card__status naif-badge')!;
    expect(status.classList).toContain('naif-badge--unknown');
    expect(status.classList).not.toContain('naif-badge--success');
    expect(status.querySelector('.naif-badge__as-of')?.textContent).toContain('as of');
  });
});

/** A stale host card with meters in its context (review R-41). */
@Component({
  imports: [NaifObjectCard, NaifObjectCardContext, NaifMeter],
  template: `
    <naif-object-card kind="host" name="HV-DC2-N05" status="warning" [stale]="stale()">
      <div naifObjectCardContext>
        <naif-meter label="CPU" [value]="82" [threshold]="70" />
        <p class="note">Memory pressure since 11:40</p>
      </div>
    </naif-object-card>
  `,
})
class StaleContext {
  stale = signal(true);
}

describe('NaifObjectCard context (R-41)', () => {
  it('a stale card greys its context: meters read stale, no amber, and say so', () => {
    const fixture = TestBed.createComponent(StaleContext);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const meter = el.querySelector('naif-meter')!;
    expect(meter.classList).toContain('naif-meter--stale');
    expect(meter.classList, 'a stale value is no breach').not.toContain('naif-meter--over');
    expect(meter.getAttribute('aria-valuetext')).toBe('82%, out of date');
    fixture.componentInstance.stale.set(false);
    fixture.detectChanges();
    expect(meter.classList, 'live again').not.toContain('naif-meter--stale');
    expect(meter.getAttribute('aria-valuetext')).toContain('above the 70% threshold');
  });
});

describe('NaifCardGrid', () => {
  it('lays the cards in the columns it is given, 16px apart', () => {
    const { el } = setup();
    const cells = el.querySelector('.naif-card-grid__cells') as HTMLElement;
    expect(cells.style.getPropertyValue('--naif-card-columns')).toBe('4');
    expect(cells.style.getPropertyValue('--naif-card-columns-m'), 'two when narrow').toBe('2');
  });
});
