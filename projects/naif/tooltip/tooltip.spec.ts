import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifTooltip, NaifTooltipPosition, NaifTooltips, naifShowTooltip } from './tooltip';

@Component({
  imports: [NaifTooltip, NaifButton],
  template: `
    <div lang="tr">
      <button id="a" style="color-scheme: dark" [naifTooltip]="text()">Rescan</button>
    </div>
    <button id="b" naifTooltip="157,840,048,128 bytes">147 GB</button>
    <span id="hint">Shown below</span>
    <button id="c" aria-describedby="hint" naifTooltip="Third">C</button>
    <button id="e" naifTooltip="">Empty</button>
    <button
      id="both"
      naif-button
      variant="flat"
      icon="power"
      iconOnly
      aria-label="Shut down"
      naifTooltip="Shut down"
      disabled
      disabledReason="Requires Compute Operator role"
    ></button>
    <button id="named" aria-label="Storage" naifTooltip="Storage">S</button>
    <button id="outside">Elsewhere</button>
    <dialog id="modal">
      <button id="inside" naifTooltip="Type the name to confirm">Delete</button>
    </dialog>
  `,
})
class Host {
  text = signal('Rescan all CSVs');
}

const enter = (el: Element) => el.dispatchEvent(new MouseEvent('pointerenter'));
const leave = (el: Element, to: EventTarget | null = document.body) =>
  el.dispatchEvent(new MouseEvent('pointerleave', { relatedTarget: to }));
const key = (el: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

/** Focus as the keyboard gives it: jsdom's :focus-visible reads the last key. */
const tabTo = (el: HTMLElement) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const $ = (id: string) => el.querySelector<HTMLElement>(`#${id}`)!;
  const tips = TestBed.inject(NaifTooltips);
  return { fixture, host: fixture.componentInstance, el, $, tips };
}

describe('NaifTooltip', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens 400 ms after the pointer comes, closes at once when it leaves', () => {
    const { $, tips } = setup();
    const a = $('a');
    expect(tips.element, 'nothing is made before it is needed').toBeNull();
    enter(a);
    const tip = tips.element!;
    expect(tip.getAttribute('role')).toBe('tooltip');
    expect(tip.parentElement, 'it lives in <body>').toBe(document.body);
    expect(tip.hidden, 'not yet').toBe(true);
    vi.advanceTimersByTime(399);
    expect(tip.hidden, 'still not').toBe(true);
    vi.advanceTimersByTime(1);
    expect(tip.hidden, 'after the delay').toBe(false);
    expect(tip.textContent).toBe('Rescan all CSVs');
    expect(tip.getAttribute('data-naif-side'), 'placed').toBeTruthy();
    leave(a);
    expect(tip.hidden, 'closes at once').toBe(true);
  });

  it('does not open when the pointer passes quickly', () => {
    const { $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(200);
    leave($('a'));
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(false);
  });

  it("answers the mouse's own events where no pointer event came, as UIStruct's (K-69)", () => {
    const { $, tips } = setup();
    const b = $('b');
    b.dispatchEvent(new MouseEvent('mouseenter'));
    expect(b.getAttribute('aria-describedby')).toBe(tips.element!.id);
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(true);
    b.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: document.body }));
    expect(tips.isShown).toBe(false);

    // Once a pointer event has come, the mouse's are its echo and change nothing.
    const a = $('a');
    enter(a);
    vi.advanceTimersByTime(400);
    a.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: document.body }));
    expect(tips.isShown, 'the echo does not close it').toBe(true);
    leave(a);
    a.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(400);
    expect(tips.isShown, 'nor open it').toBe(false);
  });

  it('is linked with aria-describedby while it belongs to the anchor, beside any other', () => {
    const { $, tips } = setup();
    const c = $('c');
    enter(c);
    const id = tips.element!.id;
    expect(c.getAttribute('aria-describedby'), 'linked before it shows').toBe(`hint ${id}`);
    vi.advanceTimersByTime(400);
    leave(c);
    expect(c.getAttribute('aria-describedby'), 'the other description stays').toBe('hint');
  });

  it('opens on keyboard focus too, and closes on blur', () => {
    const { $, tips } = setup();
    const b = $('b');
    tabTo(b);
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(true);
    expect(tips.element!.textContent).toBe('157,840,048,128 bytes');
    expect(b.getAttribute('aria-describedby')).toBe(tips.element!.id);
    b.blur();
    expect(tips.isShown).toBe(false);
    expect(b.hasAttribute('aria-describedby')).toBe(false);
  });

  it('stays while the pointer rests on it, and goes when it leaves for elsewhere', () => {
    const { $, tips } = setup();
    const a = $('a');
    enter(a);
    vi.advanceTimersByTime(400);
    const tip = tips.element!;
    leave(a, tip);
    enter(tip);
    expect(tips.isShown, 'crossed onto the tooltip').toBe(true);
    leave(tip, a);
    enter(a);
    expect(tips.isShown, 'back on the anchor').toBe(true);
    leave(a, tip);
    enter(tip);
    leave(tip, document.body);
    expect(tips.isShown, 'left for elsewhere').toBe(false);
  });

  it('stays while its anchor has the focus, though the pointer leaves', () => {
    const { $, tips } = setup();
    const b = $('b');
    tabTo(b);
    enter(b);
    vi.advanceTimersByTime(400);
    leave(b);
    expect(tips.isShown).toBe(true);
  });

  it('goes back to the focused anchor when the pointer has passed over another', () => {
    const { $, tips } = setup();
    tabTo($('b'));
    vi.advanceTimersByTime(400);
    enter($('a'));
    vi.advanceTimersByTime(400);
    expect(tips.element!.textContent, 'the pointer’s anchor').toBe('Rescan all CSVs');
    leave($('a'));
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(true);
    expect(tips.element!.textContent, 'the focused anchor again').toBe('157,840,048,128 bytes');
    expect($('b').getAttribute('aria-describedby')).toBe(tips.element!.id);
  });

  it('Esc puts it away without moving the pointer or the focus', () => {
    const { $, tips } = setup();
    const b = $('b');
    tabTo(b);
    vi.advanceTimersByTime(400);
    const event = key(b, 'Escape');
    expect(tips.isShown).toBe(false);
    expect(event.defaultPrevented, 'the key was the tooltip’s: its anchor has the focus').toBe(
      true,
    );
    expect(document.activeElement).toBe(b);
    // It stays away while the focus stays …
    enter(b);
    vi.advanceTimersByTime(400);
    expect(tips.isShown, 'quiet until focus and pointer have left').toBe(false);
    // … and comes again once both have left and one returns.
    leave(b);
    b.blur();
    tabTo(b);
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(true);
  });

  it('lets Esc go on when the focus is elsewhere (an open menu, a dialog)', () => {
    const { $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    const outside = $('outside');
    outside.focus();
    const event = key(outside, 'Escape');
    expect(tips.isShown).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('is one element for the document, moving from anchor to anchor', () => {
    const { $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    const tip = tips.element;
    leave($('a'));
    enter($('b'));
    expect($('a').hasAttribute('aria-describedby'), 'unlinked from the first').toBe(false);
    vi.advanceTimersByTime(400);
    expect(tips.element).toBe(tip);
    expect(document.querySelectorAll('naif-tooltip').length).toBe(1);
    expect(tip!.textContent).toBe('157,840,048,128 bytes');
  });

  it('in an open modal dialog it lives in the dialog, where the pointer can rest on it', () => {
    const { $, tips } = setup();
    const modal = $('modal') as HTMLDialogElement;
    // A modal dialog makes the rest of the page inert: a tooltip in <body>
    // could be seen but not hovered (WCAG 1.4.13; UIStruct BUG-50-04).
    modal.setAttribute('open', '');
    enter($('inside'));
    vi.advanceTimersByTime(400);
    expect(tips.element!.hidden).toBe(false);
    expect(tips.element!.parentElement).toBe(modal);
    leave($('inside'));
    modal.removeAttribute('open');
    enter($('b'));
    vi.advanceTimersByTime(400);
    expect(tips.element!.parentElement, 'back in <body> for the page').toBe(document.body);
  });

  it('an empty text says nothing', () => {
    const { $, tips } = setup();
    const e = $('e');
    enter(e);
    vi.advanceTimersByTime(400);
    expect(tips.isShown).toBe(false);
    expect(e.hasAttribute('aria-describedby')).toBe(false);
  });

  it('says new words while it shows, and goes when they are gone', () => {
    const { fixture, host, $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    host.text.set('Rescan the three CSVs');
    fixture.detectChanges();
    expect(tips.element!.textContent).toBe('Rescan the three CSVs');
    host.text.set('');
    fixture.detectChanges();
    expect(tips.isShown).toBe(false);
  });

  it('takes the language and the theme of its anchor’s corner of the page', () => {
    const { $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    expect(tips.element!.getAttribute('lang')).toBe('tr');
    expect(tips.element!.style.colorScheme).toBe('dark');
  });

  it('reads its delay from --nf-delay-tooltip', () => {
    const { $, tips } = setup();
    document.documentElement.style.setProperty('--nf-delay-tooltip', '1s');
    try {
      enter($('a'));
      vi.advanceTimersByTime(400);
      expect(tips.isShown, '1 s, not 400 ms').toBe(false);
      vi.advanceTimersByTime(600);
      expect(tips.isShown).toBe(true);
    } finally {
      document.documentElement.style.removeProperty('--nf-delay-tooltip');
    }
  });

  it('a press elsewhere puts it away', () => {
    const { $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    $('outside').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(tips.isShown).toBe(false);
  });

  it('says a button’s own words and why it cannot act, together', () => {
    const { $, tips } = setup();
    const both = $('both');
    enter(both);
    vi.advanceTimersByTime(400);
    expect(tips.element!.textContent).toBe('Shut down · Requires Compute Operator role');
  });

  it('a tooltip that only repeats the anchor’s name is not linked, so it is not read twice', () => {
    const { $, tips } = setup();
    const named = $('named');
    enter(named);
    vi.advanceTimersByTime(400);
    expect(tips.isShown, 'still shown for the eye').toBe(true);
    expect(named.hasAttribute('aria-describedby')).toBe(false);
  });

  it('lets go when the page is gone', () => {
    const { fixture, $, tips } = setup();
    enter($('a'));
    vi.advanceTimersByTime(400);
    fixture.destroy();
    expect(tips.isShown).toBe(false);
  });
});

@Component({
  imports: [NaifTooltip, NaifButton],
  template: `
    <button id="pos" naifTooltip="11:02 UTC" [placement]="side()">14:02</button>
    <button id="both" naifTooltip="UTC" placement="bottom" tooltipPosition="top">Both</button>
    <button id="rtl" style="direction: rtl" naifTooltip="UTC" tooltipPosition="right">RTL</button>
    <button
      id="reason"
      naif-button
      naifTooltip="Shut down"
      tooltipPosition="bottom"
      disabled
      disabledReason="Requires Compute Operator role"
    >
      Shut down
    </button>
  `,
})
class Positioned {
  side = signal<NaifTooltipPosition>('top');
}

describe('NaifTooltip, placement (UIStruct’s tooltipPosition)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function place() {
    const fixture = TestBed.createComponent(Positioned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const $ = (id: string) => {
      const b = el.querySelector<HTMLElement>(`#${id}`)!;
      // In the middle of the screen: every side has room.
      b.getBoundingClientRect = () => new DOMRect(400, 300, 80, 24);
      return b;
    };
    return { fixture, host: fixture.componentInstance, $, tips: TestBed.inject(NaifTooltips) };
  }

  it('opens on the side it asks for, above by default', () => {
    const { fixture, host, $, tips } = place();
    const pos = $('pos');
    const sides: [NaifTooltipPosition, string][] = [
      ['top', 'above'],
      ['bottom', 'below'],
      ['left', 'before'],
      ['right', 'after'],
    ];
    for (const [asked, side] of sides) {
      host.side.set(asked);
      fixture.detectChanges();
      enter(pos);
      vi.advanceTimersByTime(400);
      expect(tips.element!.getAttribute('data-naif-side'), asked).toBe(side);
      leave(pos);
    }
  });

  it('moves when the side changes while it shows', () => {
    const { fixture, host, $, tips } = place();
    const pos = $('pos');
    enter(pos);
    vi.advanceTimersByTime(400);
    expect(tips.element!.getAttribute('data-naif-side')).toBe('above');
    host.side.set('bottom');
    fixture.detectChanges();
    expect(tips.element!.getAttribute('data-naif-side')).toBe('below');
  });

  it('reads left and right in the text direction (K-27)', () => {
    const { fixture, host, $, tips } = place();
    const ltr = $('pos');
    host.side.set('right');
    fixture.detectChanges();
    enter(ltr);
    vi.advanceTimersByTime(400);
    expect(tips.element!.getAttribute('data-naif-side')).toBe('after');
    expect(parseFloat(tips.element!.style.left), 'right of the element').toBeGreaterThan(480);
    leave(ltr);
    const rtl = $('rtl');
    enter(rtl);
    vi.advanceTimersByTime(400);
    expect(tips.element!.getAttribute('data-naif-side')).toBe('after');
    expect(parseFloat(tips.element!.style.left), 'under RTL, left of it').toBeLessThan(400);
  });

  it('placement wins over UIStruct’s tooltipPosition', () => {
    const { $, tips } = place();
    enter($('both'));
    vi.advanceTimersByTime(400);
    expect(tips.element!.getAttribute('data-naif-side')).toBe('below');
  });

  it('a component’s own reason on the same element opens where the directive asks', () => {
    const { $, tips } = place();
    const reason = $('reason');
    enter(reason);
    vi.advanceTimersByTime(400);
    expect(tips.element!.textContent).toBe('Shut down · Requires Compute Operator role');
    expect(tips.element!.getAttribute('data-naif-side')).toBe('below');
  });
});

describe('naifShowTooltip', () => {
  afterEach(() => document.body.replaceChildren());

  function anchor(at = { top: 300, left: 400 }): HTMLElement {
    const host = document.createElement('button');
    host.textContent = 'Shut down';
    document.body.append(host);
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue(new DOMRect(at.left, at.top, 80, 28));
    return host;
  }

  it('says nothing for no words', () => {
    expect(naifShowTooltip(anchor(), '')).toBeNull();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('raises the words beside the anchor at once, and takes them down', () => {
    const host = anchor();
    const tip = naifShowTooltip(host, 'Requires Compute Operator role', 'bottom')!;
    const el = document.getElementById(tip.id)!;
    expect(el.getAttribute('role')).toBe('tooltip');
    expect(el.textContent).toBe('Requires Compute Operator role');
    expect(el.parentElement).toBe(document.body);
    expect(el.style.position).toBe('fixed');
    expect(el.style.getPropertyValue('background')).toBe('var(--nf-text-primary)');
    expect(el.getAttribute('data-naif-side')).toBe('below');
    expect(Number.parseFloat(el.style.top)).toBeGreaterThanOrEqual(300 + 28);
    tip.dispose();
    expect(document.getElementById(tip.id)).toBeNull();
  });

  it('opens above by default, and each raised tooltip has its own id', () => {
    const host = anchor();
    const one = naifShowTooltip(host, 'One')!;
    const two = naifShowTooltip(host, 'Two')!;
    expect(one.id).not.toBe(two.id);
    expect(document.getElementById(one.id)!.getAttribute('data-naif-side')).toBe('above');
  });

  it('takes the anchor’s language and stands in its open dialog', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    dialog.setAttribute('lang', 'tr');
    document.body.append(dialog);
    const host = anchor();
    dialog.append(host);
    const tip = naifShowTooltip(host, 'Yetki gerekli', 'right')!;
    const el = document.getElementById(tip.id)!;
    expect(el.parentElement).toBe(dialog);
    expect(el.getAttribute('lang')).toBe('tr');
    expect(el.getAttribute('data-naif-side')).toBe('after');
  });
});
