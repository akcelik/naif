import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifTour, NaifTourStep } from './tour';

@Component({
  imports: [NaifTour],
  template: `
    <div tabindex="-1" (keydown)="pageKeys.push($any($event).key)">
      <button id="migrate" type="button">Live migrate</button>
      <naif-tour
        [(open)]="open"
        [steps]="steps"
        [doneLabel]="doneLabel()"
        (finished)="finished = finished + 1"
        (closed)="dismissed = dismissed + 1"
        (dismissed)="uiDismissed = uiDismissed + 1"
      />
    </div>
  `,
})
class Host {
  open = signal(false);
  doneLabel = signal('');
  finished = 0;
  dismissed = 0;
  uiDismissed = 0;
  pageKeys: string[] = [];
  steps: NaifTourStep[] = [
    { target: '#migrate', title: 'Live migration', body: 'Moves a running VM to another host.' },
    { target: null, title: 'That is all', body: 'The tour is in Help when you need it again.' },
  ];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup(open = true) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const opener = el.querySelector<HTMLButtonElement>('#migrate')!;
  if (open) {
    opener.focus();
    host.open.set(true);
    await settle(fixture);
  }
  const card = () => el.querySelector<HTMLElement>('.naif-tour__card');
  const count = () => el.querySelector('.naif-tour__count')?.textContent?.trim();
  const buttons = () => Array.from(card()?.querySelectorAll<HTMLButtonElement>('button') ?? []);
  const next = () => buttons().at(-1)!;
  const key = async (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    (document.activeElement ?? card()!).dispatchEvent(event);
    await settle(fixture);
    return event;
  };
  return { fixture, host, el, opener, card, count, buttons, next, key };
}

describe('NaifTour', () => {
  it('draws nothing while closed; open, a named dialog card and its target lifted', async () => {
    const closed = await setup(false);
    expect(closed.card()).toBeNull();
    const { el, card, count } = await setup();
    expect(card()!.getAttribute('role')).toBe('dialog');
    expect(card()!.classList).toContain('naif-layer');
    const title = el.querySelector('.naif-tour__title')!;
    expect(card()!.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.textContent).toBe('Live migration');
    const body = el.querySelector('.naif-tour__body')!;
    expect(card()!.getAttribute('aria-describedby')).toBe(body.id);
    expect(el.querySelector('.naif-tour__spot'), 'the target lifted').toBeTruthy();
    expect(el.querySelector('.naif-tour__catch--dim'), 'the spot dims, not the catch').toBeNull();
    expect(count()).toBe('Step 1 of 2');
  });

  it('Next steps on; a step with no target is in the middle; Done finishes', async () => {
    const { fixture, host, el, card, count, next, buttons } = await setup();
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Skip', 'Next']);
    next().click();
    await settle(fixture);
    expect(count()).toBe('Step 2 of 2');
    expect(el.querySelector('.naif-tour__spot')).toBeNull();
    expect(el.querySelector('.naif-tour__catch--dim')).toBeTruthy();
    expect(card()!.classList).toContain('naif-tour__card--center');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Skip', 'Back', 'Done']);
    next().click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.finished).toBe(1);
    expect(host.dismissed).toBe(0);
  });

  it('its words can be the page’s own', async () => {
    const { fixture, host, next } = await setup();
    host.doneLabel.set('Got it');
    next().click();
    await settle(fixture);
    expect(next().textContent!.trim()).toBe('Got it');
  });

  it('Esc ends it, closed (and UIStruct’s dismissed), and a layer under it never hears it', async () => {
    const { host, key } = await setup();
    const event = await key('Escape');
    expect(host.open()).toBe(false);
    expect(host.dismissed).toBe(1);
    expect(host.uiDismissed).toBe(1);
    expect(host.finished).toBe(0);
    expect(event.defaultPrevented).toBe(true);
    expect(host.pageKeys).toEqual([]);
  });

  it('Skip and a press off the card end it', async () => {
    const first = await setup();
    first.buttons()[0].click();
    await settle(first.fixture);
    expect(first.host.dismissed).toBe(1);
    const { fixture, host, el } = await setup();
    (el.querySelector('.naif-tour__catch') as HTMLElement).click();
    await settle(fixture);
    expect(host.open()).toBe(false);
    expect(host.dismissed).toBe(1);
  });

  it('the focus goes to Next at each step, and back to where it was at the end', async () => {
    const { fixture, opener, next } = await setup();
    expect(document.activeElement).toBe(next());
    next().click();
    await settle(fixture);
    expect(document.activeElement, 'Done').toBe(next());
    next().click();
    await settle(fixture);
    expect(document.activeElement).toBe(opener);
  });

  it('holds Tab inside the card', async () => {
    const { buttons, key } = await setup();
    const [skip, nextButton] = buttons();
    nextButton.focus();
    const tab = await key('Tab');
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(skip);
    await key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(nextButton);
  });

  it('the arrows step and stop at the ends; Home and End; mirrored right to left', async () => {
    const { host, card, count, key } = await setup();
    await key('ArrowRight');
    expect(count()).toBe('Step 2 of 2');
    await key('ArrowRight');
    expect(host.open(), 'an arrow never finishes').toBe(true);
    expect(host.finished).toBe(0);
    await key('ArrowLeft');
    expect(count()).toBe('Step 1 of 2');
    await key('End');
    expect(count()).toBe('Step 2 of 2');
    await key('Home');
    expect(count()).toBe('Step 1 of 2');
    card()!.style.direction = 'rtl';
    await key('ArrowRight');
    expect(count(), 'already the first').toBe('Step 1 of 2');
    await key('ArrowLeft');
    expect(count()).toBe('Step 2 of 2');
  });

  it('each opening starts at the first step', async () => {
    const { fixture, host, count, key } = await setup();
    await key('End');
    await key('Escape');
    host.open.set(true);
    await settle(fixture);
    expect(count()).toBe('Step 1 of 2');
  });

  it('inline draws its first card in the page, with no scrim and no layer', async () => {
    const fixture = TestBed.createComponent(NaifTour);
    fixture.componentRef.setInput('steps', [
      { target: '#nowhere', title: 'Live migration', body: 'Moves a running VM.' },
    ]);
    fixture.componentRef.setInput('inline', true);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const card = el.querySelector('.naif-tour__card')!;
    expect(card.classList).toContain('naif-layer--inline');
    expect(card.hasAttribute('popover')).toBe(false);
    expect(el.querySelector('.naif-tour__catch')).toBeNull();
    expect(el.querySelector('.naif-tour__spot')).toBeNull();
    expect(card.querySelector('.naif-tour__next')!.textContent!.trim()).toBe('Done');
  });
});
