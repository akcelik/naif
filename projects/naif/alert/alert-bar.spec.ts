import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNaifText } from '@akcelik/naif/text';
import {
  NAIF_ALERT_BAR_LABELS,
  NaifAlertBar,
  NaifAlertBarItem,
  provideNaifAlertBarText,
} from './alert-bar';

@Component({
  imports: [NaifAlertBar],
  template: `<naif-alert-bar
    [alerts]="alerts()"
    [dismissible]="dismissible()"
    [closable]="closable()"
    (dismissed)="dropped.push($event)"
    (shown)="seen.push($event)"
  />`,
})
class Host {
  readonly alerts = signal<NaifAlertBarItem[]>([]);
  readonly dismissible = signal<boolean | undefined>(undefined);
  readonly closable = signal<boolean | undefined>(undefined);
  readonly dropped: NaifAlertBarItem[] = [];
  readonly seen: NaifAlertBarItem[] = [];
}

const INFO: NaifAlertBarItem = { id: 'a', text: 'Backup window moved to 02:00', type: 'info' };
const CRIT: NaifAlertBarItem = { id: 'b', text: 'HV-DC2-N05 is unreachable', type: 'critical' };
const WARN: NaifAlertBarItem = {
  id: 'c',
  text: 'DC2.CSV.Prd.Int.T01.L004 at 91%',
  type: 'warning',
};
const OK: NaifAlertBarItem = {
  id: 'd',
  text: 'Checkpoint of SQL-PRD-01 completed',
  type: 'success',
};

function make(items: NaifAlertBarItem[]) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.alerts.set(items);
  fixture.detectChanges();
  TestBed.tick();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const alert = () => el.querySelector<HTMLElement>('naif-alert');
  const text = () => el.querySelector('.naif-alert-bar__text')?.textContent?.trim();
  const place = () => el.querySelector('.naif-alert-bar__place')?.textContent?.trim();
  const counts = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-alert-bar__count')];
  const button = (label: string) =>
    el.querySelector<HTMLButtonElement>(`.naif-alert-bar__step[aria-label="${label}"]`)!;
  const said = (how: 'polite' | 'assertive') =>
    el.querySelector(`.naif-alert-bar__sr[aria-live="${how}"]`)!.textContent!.trim();
  return { fixture, el, render, alert, text, place, counts, button, said };
}

describe('NaifAlertBar', () => {
  it('draws nothing for no alerts', () => {
    const { alert } = make([]);
    expect(alert()).toBeNull();
  });

  it('draws one alert as a plain alert, its own live region', () => {
    const { el, alert, text } = make([CRIT]);
    expect(el.querySelector('.naif-alert-bar__controls')).toBeNull();
    expect(text()).toBe(CRIT.text);
    expect(alert()!.getAttribute('role')).toBe('alert');
    expect(alert()!.classList).toContain('naif-alert--critical');
    expect(alert()!.hasAttribute('aria-label')).toBe(false);
  });

  it('pages from two alerts up', () => {
    const { el, place } = make([WARN, INFO]);
    expect(el.querySelector('.naif-alert-bar__ledger')).not.toBeNull();
    expect(el.querySelector('.naif-alert-bar__pager')).not.toBeNull();
    expect(place()).toBe('1 / 2');
    expect(el.querySelector('.naif-alert-bar__pager .naif-alert-bar__sr')!.textContent).toBe(
      'Alert 1 of 2',
    );
  });

  it('opens on the first of the worst alerts', () => {
    const { text, place } = make([INFO, CRIT, WARN]);
    expect(text()).toBe(CRIT.text);
    expect(place()).toBe('2 / 3');
  });

  it('keeps the worst type’s mark and colour while a milder alert is read', () => {
    const { alert, text, button, render } = make([INFO, CRIT, WARN]);
    expect(alert()!.classList).toContain('naif-alert--critical');
    button('Next alert').click();
    render();
    expect(text()).toBe(WARN.text);
    expect(alert()!.classList).toContain('naif-alert--critical');
    button('Next alert').click();
    render();
    expect(text()).toBe(INFO.text);
    expect(alert()!.classList).toContain('naif-alert--critical');
  });

  it('is a named group, not a live region, while it pages', () => {
    const { alert } = make([INFO, CRIT]);
    expect(alert()!.getAttribute('role')).toBe('group');
    expect(alert()!.getAttribute('aria-label')).toBe('Alerts');
  });

  it('counts each type present in the ledger, the worst first', () => {
    const { el, counts } = make([INFO, CRIT, WARN, OK, WARN]);
    expect(counts().map((c) => c.dataset['type'])).toEqual([
      'critical',
      'warning',
      'info',
      'success',
    ]);
    expect(counts().map((c) => c.textContent!.trim())).toEqual(['1', '2', '1', '1']);
    expect(el.querySelector('.naif-alert-bar__ledger')!.getAttribute('aria-label')).toBe(
      'Jump to severity',
    );
  });

  it('leaves out a type that is not there', () => {
    const { counts } = make([INFO, WARN]);
    expect(counts().length).toBe(2);
  });

  it('marks the type being read, and names each count', () => {
    const { counts, button, render } = make([INFO, CRIT, WARN]);
    const on = () => counts().filter((c) => c.classList.contains('naif-alert-bar__count--on'));
    expect(on().length).toBe(1);
    expect(on()[0].dataset['type']).toBe('critical');
    expect(on()[0].getAttribute('aria-label')).toBe('Critical, 1 of 3');
    expect(on()[0].getAttribute('aria-pressed')).toBe('true');
    expect(counts()[1].getAttribute('aria-pressed')).toBe('false');
    button('Next alert').click();
    render();
    expect(on()[0].dataset['type']).toBe('warning');
  });

  it('a count goes to the first alert of its type', () => {
    const { fixture, counts, text, place, render } = make([INFO, CRIT, WARN, WARN]);
    counts()
      .find((c) => c.dataset['type'] === 'warning')!
      .click();
    render();
    expect(text()).toBe(WARN.text);
    expect(place()).toBe('3 / 4');
    expect(fixture.componentInstance.seen).toEqual([WARN]);
  });

  it('goes round at both ends', () => {
    const { text, button, render } = make([CRIT, WARN]);
    button('Previous alert').click();
    render();
    expect(text()).toBe(WARN.text);
    button('Next alert').click();
    render();
    expect(text()).toBe(CRIT.text);
  });

  it('pages with the arrow keys, in the page’s direction', () => {
    const { el, text, render } = make([CRIT, WARN, INFO]);
    const bar = el.querySelector<HTMLElement>('naif-alert-bar')!;
    const key = (k: string) =>
      bar.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    expect(key('ArrowRight')).toBe(false);
    render();
    expect(text()).toBe(WARN.text);
    key('ArrowLeft');
    render();
    expect(text()).toBe(CRIT.text);
    bar.style.direction = 'rtl';
    key('ArrowLeft');
    render();
    expect(text(), 'right to left, ← goes on').toBe(WARN.text);
  });

  it('says dismissed with the alert being read; the page owns the list', () => {
    const { fixture, el, place, render } = make([INFO, CRIT]);
    el.querySelector<HTMLButtonElement>('.naif-alert__close')!.click();
    render();
    expect(fixture.componentInstance.dropped).toEqual([CRIT]);
    expect(place()).toBe('2 / 2');
  });

  it('a lone alert says dismissed with itself', () => {
    const { fixture, el, render } = make([WARN]);
    const close = el.querySelector<HTMLButtonElement>('.naif-alert__close')!;
    expect(close.getAttribute('aria-label')).toBe('Dismiss');
    close.click();
    render();
    expect(fixture.componentInstance.dropped).toEqual([WARN]);
  });

  it('draws the × unless dismissible or UIStruct’s closable says not', () => {
    const { fixture, el, render } = make([INFO, WARN]);
    const close = () => el.querySelector('.naif-alert__close');
    expect(close(), 'on by default').not.toBeNull();
    fixture.componentInstance.closable.set(false);
    render();
    expect(close()).toBeNull();
    fixture.componentInstance.dismissible.set(true);
    render();
    expect(close(), 'the canonical name wins').not.toBeNull();
  });

  it('follows the alert being read when another one goes', () => {
    const { fixture, text, place, render } = make([INFO, CRIT, WARN]);
    expect(text()).toBe(CRIT.text);
    fixture.componentInstance.alerts.set([CRIT, WARN]);
    render();
    expect(text()).toBe(CRIT.text);
    expect(place()).toBe('1 / 2');
  });

  it('follows an alert with no id by its text, in a new list', () => {
    const { fixture, text, button, render } = make([
      { text: 'First note' },
      { text: 'Second note' },
    ]);
    button('Next alert').click();
    render();
    expect(text()).toBe('Second note');
    fixture.componentInstance.alerts.set([{ text: 'New note' }, { text: 'Second note' }]);
    render();
    expect(text()).toBe('Second note');
  });

  it('stays at its place when the alert being read goes', () => {
    const { fixture, text, button, render } = make([INFO, WARN]);
    button('Next alert').click();
    render();
    expect(text()).toBe(INFO.text);
    fixture.componentInstance.alerts.set([WARN]);
    render();
    expect(text()).toBe(WARN.text);
  });

  describe('what it says', () => {
    it('says a page politely: the reader asked for it', async () => {
      const { said, button, render } = make([WARN, INFO]);
      button('Next alert').click();
      await Promise.resolve();
      render();
      expect(said('polite')).toBe(INFO.text);
      expect(said('assertive')).toBe('');
    });

    it('says a critical at once when it is first drawn among others', async () => {
      const { said, render } = make([WARN, CRIT]);
      await Promise.resolve();
      render();
      expect(said('assertive')).toBe(CRIT.text);
    });

    it('says a critical that arrives at once, without moving the reader', async () => {
      const { fixture, said, text, counts, render } = make([INFO, WARN]);
      expect(text()).toBe(WARN.text);
      fixture.componentInstance.alerts.set([INFO, WARN, CRIT]);
      render();
      await Promise.resolve();
      render();
      expect(said('assertive')).toBe(CRIT.text);
      expect(text(), 'the reader stays').toBe(WARN.text);
      expect(counts().some((c) => c.dataset['type'] === 'critical')).toBe(true);
    });

    it('says one critical when several arrive together', async () => {
      const { fixture, said, render } = make([INFO, WARN]);
      fixture.componentInstance.alerts.set([
        INFO,
        WARN,
        CRIT,
        { id: 'e', text: 'HV-DC2-N07 is unreachable', type: 'critical' },
      ]);
      render();
      await Promise.resolve();
      render();
      expect(said('assertive')).toBe(CRIT.text);
    });

    it('does not say again a critical that was there; a lone one says itself', async () => {
      const { fixture, said, render } = make([CRIT]);
      await Promise.resolve();
      render();
      expect(said('assertive'), 'the lone alert is its own live region').toBe('');
      fixture.componentInstance.alerts.set([CRIT, WARN]);
      render();
      await Promise.resolve();
      render();
      expect(said('assertive')).toBe('');
    });
  });

  describe('words', () => {
    it('lays a bar’s labels over the defaults, the rest kept', () => {
      const fixture = TestBed.createComponent(NaifAlertBar);
      fixture.componentRef.setInput('alerts', [INFO, CRIT]);
      fixture.componentRef.setInput('labels', { next: 'Sonraki uyarı', critical: 'Kritik' });
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[aria-label="Sonraki uyarı"]')).not.toBeNull();
      expect(el.querySelector('[aria-label="Previous alert"]')).not.toBeNull();
      expect(
        el
          .querySelector('.naif-alert-bar__count[data-type="critical"]')!
          .getAttribute('aria-label'),
      ).toBe('Kritik, 1 of 2');
    });

    it('takes the app’s words: NaifText.alertBar, then provideNaifAlertBarText', () => {
      TestBed.configureTestingModule({
        providers: [
          provideNaifText({ alertBar: { region: 'Uyarılar', prev: 'Önceki' } }),
          provideNaifAlertBarText({ prev: 'Önceki uyarı', next: 'Sonraki uyarı' }),
        ],
      });
      const fixture = TestBed.createComponent(NaifAlertBar);
      fixture.componentRef.setInput('alerts', [INFO, CRIT]);
      fixture.componentRef.setInput('labels', { next: 'İleri' });
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('naif-alert')!.getAttribute('aria-label')).toBe('Uyarılar');
      expect(el.querySelector('[aria-label="Önceki uyarı"]')).not.toBeNull();
      expect(el.querySelector('[aria-label="İleri"]'), 'the bar’s own wins').not.toBeNull();
      expect(el.querySelector('.naif-alert__close')!.getAttribute('aria-label')).toBe('Dismiss');
    });

    it('holds UIStruct’s defaults in NAIF_ALERT_BAR_LABELS', () => {
      expect(NAIF_ALERT_BAR_LABELS.region).toBe('Alerts');
      expect(NAIF_ALERT_BAR_LABELS.success).toBe('Resolved');
      expect(NAIF_ALERT_BAR_LABELS.position(2, 5)).toBe('Alert 2 of 5');
      expect(NAIF_ALERT_BAR_LABELS.severity('Warning', 2, 5)).toBe('Warning, 2 of 5');
    });
  });

  it('takes an alert with no type as info', () => {
    const { alert, counts } = make([{ id: 'x', text: 'No type given' }, WARN]);
    expect(alert()!.classList).toContain('naif-alert--warning');
    expect(counts().some((c) => c.dataset['type'] === 'info')).toBe(true);
  });

  it('ranks success under info: a resolved note never sets the tone', () => {
    const { alert, text } = make([OK, INFO]);
    expect(alert()!.classList).toContain('naif-alert--info');
    expect(text()).toBe(INFO.text);
  });
});
