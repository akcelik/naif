import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifWindow,
  NaifWindowBounds,
  NaifWindowDock,
  NaifWindowDockItem,
  NaifWindowService,
} from './window';

@Component({
  imports: [NaifWindow, NaifWindowDock, NaifWindowDockItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="opener" (click)="open.set(true)">Open console</button>
    <naif-window
      [(open)]="open"
      [(minimized)]="min"
      [(bounds)]="rect"
      [(maximized)]="max"
      title="APP01"
      icon="console"
      [minWidth]="300"
      [minHeight]="200"
      [palette]="palette()"
      [closeOnOutside]="outside()"
      [titleDblclick]="dbl()"
      [labels]="{ minimizeHint: 'Minimize — stays connected' }"
      [data]="{ vm: 'APP01' }"
      (closed)="closes = closes + 1"
      (titleDblclicked)="dbls = dbls + 1"
      (outsidePointer)="veto() && $event.cancel()"
    >
      <span naifWindowTitleMeta class="meta">Running</span>
      <p class="content">screen</p>
      <span naifWindowStatus class="status">Connected</span>
    </naif-window>
    <naif-window-dock [restoreMode]="mode()" (restoreRequest)="asked.push($event.title())">
      @if (custom()) {
        <ng-template naifWindowDockItem let-w let-data="data">
          <span class="chip">{{ data.vm }} · console</span>
        </ng-template>
      }
    </naif-window-dock>
    <button type="button" class="page">Elsewhere</button>
  `,
})
class Host {
  open = signal(false);
  min = signal(false);
  max = signal(false);
  rect = signal<NaifWindowBounds | null>({ x: 100, y: 80, width: 600, height: 400 });
  palette = signal<'inherit' | 'dark' | 'light'>('inherit');
  outside = signal<'none' | 'minimize'>('none');
  dbl = signal<'maximize' | 'none'>('maximize');
  veto = signal(false);
  mode = signal<'dock' | 'request'>('dock');
  custom = signal(false);
  closes = 0;
  dbls = 0;
  asked: string[] = [];
}

function build(before?: (h: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  before?.(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const settle = () => fixture.detectChanges();
  const frame = () => el.querySelector<HTMLElement>('.naif-window__frame');
  const title = () => el.querySelector<HTMLElement>('.naif-window__title')!;
  const controls = () => [...el.querySelectorAll<HTMLElement>('.naif-window__controls button')];
  const openIt = () => {
    fixture.componentInstance.open.set(true);
    settle();
  };
  return { fixture, el, host: fixture.componentInstance, settle, frame, title, controls, openIt };
}
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};
const pointer = (el: Element, type: string, x: number, y: number) =>
  el.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }),
  );

describe('NaifWindow', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a non-modal dialog named by its heading, a layer over the page', () => {
    const { frame, el, openIt } = build();
    expect(frame()).toBeNull();
    openIt();
    const f = frame()!;
    expect(f.getAttribute('role')).toBe('dialog');
    expect(f.getAttribute('aria-modal')).toBe('false');
    expect(f.getAttribute('aria-labelledby')).toBe(el.querySelector('.naif-window__heading')!.id);
    expect(f.classList).toContain('naif-layer');
    expect(f.style.zIndex).toContain('--nf-z-popover');
  });

  it('takes the focus on its title bar, and gives it back when it closes', async () => {
    const { el, fixture, settle, controls, host } = build();
    const opener = el.querySelector<HTMLElement>('.opener')!;
    opener.focus();
    opener.click();
    settle();
    await fixture.whenStable();
    expect(document.activeElement).toBe(el.querySelector('.naif-window__title'));
    controls()[2].click();
    settle();
    expect(host.open()).toBe(false);
    expect(host.closes).toBe(1);
    expect(document.activeElement).toBe(opener);
  });

  it('stands where bounds say, and moves with Alt+arrows', () => {
    const { frame, title, host, settle, openIt } = build();
    openIt();
    expect(frame()!.style.left).toBe('100px');
    expect(frame()!.style.width).toBe('600px');
    press(title(), 'ArrowRight', { altKey: true });
    settle();
    expect(host.rect()?.x).toBe(116);
    press(title(), 'ArrowDown', { altKey: true, shiftKey: true });
    expect(host.rect()?.y).toBe(144);
    press(title(), 'ArrowRight');
    expect(host.rect()?.x, 'no Alt: it stays').toBe(116);
  });

  it('moves with the title bar under the pointer, never past its own title', () => {
    const { title, host, openIt } = build();
    openIt();
    pointer(title(), 'pointerdown', 300, 100);
    pointer(title(), 'pointermove', 340, 130);
    expect(host.rect()).toEqual({ x: 140, y: 110, width: 600, height: 400 });
    pointer(title(), 'pointermove', -5000, -5000);
    expect(host.rect()?.x, 'its title bar stays on screen').toBe(48 - 600);
    expect(host.rect()?.y).toBe(0);
    pointer(title(), 'pointerup', 0, 0);
    pointer(title(), 'pointermove', 340, 130);
    expect(host.rect()?.y, 'the drag has ended').toBe(0);
  });

  it('resizes from a named corner grip by the keyboard, down to its minimum', () => {
    const { el, host, settle, openIt } = build();
    openIt();
    const se = el.querySelector<HTMLElement>('.naif-window__grip--se')!;
    expect(se.tagName).toBe('BUTTON');
    expect(se.getAttribute('aria-label')).toBe('Resize (south-east)');
    press(se, 'ArrowRight');
    expect(host.rect()?.width).toBe(616);
    press(se, 'ArrowUp', { shiftKey: true });
    expect(host.rect()?.height).toBe(336);
    for (let i = 0; i < 10; i++) press(se, 'ArrowUp', { shiftKey: true });
    expect(host.rect()?.height, 'held at minHeight').toBe(200);
    settle();
    const nw = el.querySelector<HTMLElement>('.naif-window__grip--nw')!;
    const before = host.rect()!;
    press(nw, 'ArrowRight');
    expect(host.rect()?.width).toBe(before.width - 16);
    expect(host.rect()?.x, 'the opposite corner stays put').toBe(before.x + 16);
  });

  it('resizes by the pointer from a corner', () => {
    const { el, host, openIt } = build();
    openIt();
    const se = el.querySelector<HTMLElement>('.naif-window__grip--se')!;
    pointer(se, 'pointerdown', 700, 480);
    pointer(se, 'pointermove', 760, 500);
    pointer(se, 'pointerup', 760, 500);
    expect(host.rect()).toEqual({ x: 100, y: 80, width: 660, height: 420 });
  });

  it('minimizes to the dock and comes back from it; the × on a chip closes', () => {
    const { el, host, settle, controls, frame, openIt } = build();
    openIt();
    const dock = el.querySelector('naif-window-dock')!;
    expect(dock.getAttribute('role')).toBe('group');
    expect(dock.getAttribute('aria-label')).toBe('Minimized windows');
    expect(dock.querySelector('.naif-window-dock__chip'), 'nothing minimized').toBeNull();
    controls()[0].click();
    settle();
    expect(host.min()).toBe(true);
    expect(frame()).toBeNull();
    const chip = el.querySelector<HTMLElement>('.naif-window-dock__open')!;
    expect(chip.textContent!.trim()).toBe('APP01');
    expect(chip.getAttribute('aria-label')).toBe('Restore APP01');
    expect(chip.classList, 'UIStruct’s class, a hook (K-69)').toContain('naif-windock__open');
    expect(chip.closest('.naif-window-dock__chip')!.classList).toContain('naif-windock__chip');
    chip.click();
    settle();
    expect(host.min()).toBe(false);
    expect(frame()).toBeTruthy();
    controls()[0].click();
    settle();
    const close = el.querySelector<HTMLElement>('.naif-window-dock__close')!;
    expect(close.getAttribute('aria-label')).toBe('Close APP01');
    close.click();
    settle();
    expect(host.open()).toBe(false);
    expect(el.querySelector('.naif-window-dock__chip')).toBeNull();
  });

  it('draws a chip from its template, and can leave the restore to the app', () => {
    const { el, host, settle, controls, openIt } = build((h) => {
      h.custom.set(true);
      h.mode.set('request');
    });
    openIt();
    controls()[0].click();
    settle();
    const chip = el.querySelector<HTMLElement>('.naif-window-dock__open')!;
    expect(chip.querySelector('.chip')!.textContent).toBe('APP01 · console');
    chip.click();
    settle();
    expect(host.asked).toEqual(['APP01']);
    expect(host.min(), 'the app restores it').toBe(true);
  });

  it('minimizes on Esc: a window is not dismissed', () => {
    const { frame, host, settle, openIt } = build();
    openIt();
    press(frame()!, 'Escape');
    settle();
    expect(host.min()).toBe(true);
    expect(host.open()).toBe(true);
  });

  it('projects its title meta, actions, content and status', () => {
    const { el, openIt } = build();
    openIt();
    expect(el.querySelector('.naif-window__meta .meta')?.textContent).toBe('Running');
    expect(el.querySelector('.naif-window__body .content')?.textContent).toBe('screen');
    expect(el.querySelector('.naif-window__status .status')?.textContent).toBe('Connected');
    expect(el.querySelector('.naif-window__icon')).toBeTruthy();
  });

  it('names its controls, with a hint in the tooltip and never a native title', () => {
    const { controls, openIt, settle, host } = build();
    openIt();
    const [min, max, close] = controls();
    expect(min.getAttribute('aria-label')).toBe('Minimize');
    expect(max.getAttribute('aria-label')).toBe('Maximize');
    expect(close.getAttribute('aria-label')).toBe('Close');
    for (const c of controls()) expect(c.hasAttribute('title')).toBe(false);
    expect(min.getAttribute('aria-description'), 'the hint is its description too (K-71)').toBe(
      'Minimize — stays connected',
    );
    expect(max.hasAttribute('aria-description'), 'no hint: the tooltip is the name').toBe(false);
    max.click();
    settle();
    expect(host.max()).toBe(true);
    expect(max.getAttribute('aria-label')).toBe('Restore');
  });

  it('maximizes on a double click of its title, unless the app takes it', () => {
    const { title, host, settle, openIt, frame } = build();
    openIt();
    title().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    settle();
    expect(host.max()).toBe(true);
    expect(frame()!.classList).toContain('naif-window__frame--max');
    expect(frame()!.style.left).toBe('');
    host.dbl.set('none');
    settle();
    title().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(host.max()).toBe(true);
    expect(host.dbls).toBe(2);
  });

  it('holds a colour scheme inside when asked', () => {
    const { frame, openIt, host, settle } = build();
    openIt();
    const inside = () => frame()!.querySelector<HTMLElement>('.naif-window__scheme')!;
    expect(inside().style.colorScheme).toBe('');
    host.palette.set('dark');
    settle();
    expect(inside().style.colorScheme).toBe('dark');
    expect(frame()!.style.colorScheme, 'the frame and its mat keep the page’s').toBe('');
  });

  it('minimizes on a press outside when asked, not inside it or in a layer, and can be vetoed', async () => {
    const { el, host, settle, openIt, fixture, frame } = build((h) => h.outside.set('minimize'));
    openIt();
    await new Promise((r) => setTimeout(r));
    frame()!
      .querySelector('.content')!
      .dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(host.min()).toBe(false);
    const layer = document.createElement('div');
    layer.className = 'naif-layer';
    document.body.append(layer);
    layer.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(host.min(), 'a menu the window opened is not outside').toBe(false);
    host.veto.set(true);
    el.querySelector('.page')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(host.min(), 'vetoed').toBe(false);
    host.veto.set(false);
    el.querySelector('.page')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    settle();
    await fixture.whenStable();
    expect(host.min()).toBe(true);
  });

  it('puts the window pressed last over the others', () => {
    const { openIt, frame } = build();
    openIt();
    const windows = TestBed.inject(NaifWindowService);
    expect(windows.windows().length).toBe(1);
    frame()!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(frame()!.style.zIndex).toBe('calc(var(--nf-z-popover) - 1)');
  });
});

@Component({
  imports: [NaifWindow, NaifWindowDock],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <naif-window
      class="one"
      [(open)]="one"
      [(minimized)]="oneMin"
      heading="APP01"
      [inline]="inline()"
    />
    <naif-window class="two" [(open)]="two" title="APP02" heading="ignored" [inline]="inline()" />
    <naif-window-dock />
  `,
})
class Pair {
  inline = signal(true);
  one = signal(true);
  oneMin = signal(false);
  two = signal(true);
}

describe('NaifWindow — UIStruct’s names and the service', () => {
  afterEach(() => document.body.replaceChildren());

  function pair(inline = true) {
    const fixture = TestBed.createComponent(Pair);
    fixture.componentInstance.inline.set(inline);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const frame = (which: 'one' | 'two') =>
      el.querySelector<HTMLElement>(`naif-window.${which} .naif-window__frame`);
    return { fixture, el, frame, host: fixture.componentInstance };
  }

  it('takes UIStruct’s heading when no title is given; a title wins over it', () => {
    const { el } = pair();
    const names = [...el.querySelectorAll('.naif-window__heading')].map((n) => n.textContent);
    expect(names).toEqual(['APP01', 'APP02']);
    expect(el.querySelector('naif-window.two')!.hasAttribute('title')).toBe(false);
  });

  it('the dock names a chip by the title as shown', () => {
    const { el, fixture, host } = pair();
    host.oneMin.set(true);
    fixture.detectChanges();
    const chip = el.querySelector('.naif-window-dock__open')!;
    expect(chip.textContent!.trim()).toBe('APP01');
    expect(chip.getAttribute('aria-label')).toBe('Restore APP01');
  });

  it('keeps the windows in a writable signal, registers and unregisters them', () => {
    const { fixture } = pair();
    const service = TestBed.inject(NaifWindowService);
    expect(service.windows().map((w) => w.shownTitle())).toEqual(['APP01', 'APP02']);
    const [first] = service.windows();
    service.unregister(first);
    expect(service.windows().length).toBe(1);
    service.register(first);
    expect(service.windows().length).toBe(2);
    fixture.destroy();
    expect(service.windows().length).toBe(0);
  });

  it('raise() hands out a rising offset; the window raised last stands on top', () => {
    const { fixture, frame } = pair(false);
    const service = TestBed.inject(NaifWindowService);
    const a = service.raise();
    expect(service.raise()).toBe(a + 1);
    // Opened in order: the second over the first.
    expect(frame('two')!.style.zIndex).toBe('calc(var(--nf-z-popover) - 1)');
    expect(frame('one')!.style.zIndex).toBe('calc(var(--nf-z-popover) - 2)');
    frame('one')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(frame('one')!.style.zIndex).toBe('calc(var(--nf-z-popover) - 1)');
    expect(frame('two')!.style.zIndex).toBe('calc(var(--nf-z-popover) - 2)');
  });
});
