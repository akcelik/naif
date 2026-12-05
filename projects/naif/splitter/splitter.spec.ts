import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifResizeHandle } from './resize-handle';
import { NaifSplitter } from './splitter';

@Component({
  imports: [NaifSplitter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-splitter
    [(split)]="split"
    [(collapsed)]="collapsed"
    [collapsible]="collapsible()"
    [orientation]="vertical() ? 'vertical' : 'horizontal'"
    [unit]="unit()"
    [minSize]="minSize()"
    [maxSize]="maxSize()"
    [min]="20"
    [max]="80"
    [step]="5"
    [style.width.px]="1000"
    [style.height.px]="400"
  >
    <div naifPaneStart>Virtual machines</div>
    <div naifPaneEnd>SQL-PRD-01</div>
  </naif-splitter>`,
})
class Host {
  split = signal(40);
  collapsed = signal(false);
  collapsible = signal(false);
  vertical = signal(false);
  unit = signal<'percent' | 'px'>('percent');
  minSize = signal<number | null>(null);
  maxSize = signal<number | null>(null);
}

@Component({
  imports: [NaifResizeHandle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    [naifResizeHandle]="axis()"
    aria-label="Resize the task panel"
    [(size)]="size"
    [(collapsed)]="collapsed"
    [collapsible]="true"
    [min]="120"
    [max]="600"
    [side]="side()"
  ></div>`,
})
class HandleHost {
  axis = signal<'x' | 'y'>('y');
  size = signal(240);
  collapsed = signal(false);
  side = signal<'before' | 'after'>('before');
}

const key = (target: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};
const pointer = (target: Element, type: string, x: number, y = 0) =>
  target.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }),
  );

function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const gutter = () => el.querySelector<HTMLElement>('[role="separator"]')!;
  const start = () => el.querySelector<HTMLElement>('.naif-splitter__pane')!;
  return { fixture, host: fixture.componentInstance, el, gutter, start };
}

describe('NaifSplitter', () => {
  afterEach(() => document.body.replaceChildren());

  it('puts the panes in their slots and the share on the first one', () => {
    const { el, start } = setup();
    const panes = el.querySelectorAll('.naif-splitter__pane');
    expect(panes[0].textContent?.trim()).toBe('Virtual machines');
    expect(panes[1].textContent?.trim()).toBe('SQL-PRD-01');
    expect(start().style.flexBasis).toBe('40%');
  });

  it('is a named window splitter that controls the first pane', () => {
    const { gutter, start } = setup();
    const g = gutter();
    expect(g.getAttribute('tabindex')).toBe('0');
    expect(g.getAttribute('aria-label')).toBe('Resize panes');
    expect(g.getAttribute('aria-orientation')).toBe('vertical');
    expect(g.getAttribute('aria-controls')).toBe(start().id);
    expect(g.getAttribute('aria-valuenow')).toBe('40');
    expect(g.getAttribute('aria-valuemin')).toBe('20');
    expect(g.getAttribute('aria-valuemax')).toBe('80');
  });

  it('moves the line with ← → a step, Home End to the bounds', () => {
    const { gutter, host, fixture } = setup();
    const g = gutter();
    expect(key(g, 'ArrowRight').defaultPrevented).toBe(true);
    expect(host.split()).toBe(45);
    key(g, 'ArrowLeft');
    key(g, 'ArrowLeft');
    expect(host.split()).toBe(35);
    key(g, 'Home');
    expect(host.split()).toBe(20);
    key(g, 'ArrowLeft');
    expect(host.split(), 'held at the bound').toBe(20);
    key(g, 'End');
    fixture.detectChanges();
    expect(host.split()).toBe(80);
    expect(g.getAttribute('aria-valuenow')).toBe('80');
    expect(key(g, 'a').defaultPrevented).toBe(false);
  });

  it('turns ← → right to left, where the first pane is on the right', () => {
    const { gutter, host, el } = setup();
    el.querySelector<HTMLElement>('naif-splitter')!.style.direction = 'rtl';
    key(gutter(), 'ArrowLeft');
    expect(host.split()).toBe(45);
  });

  it('stands the panes one above the other with orientation vertical; ↑ ↓ move the line', () => {
    const { gutter, host, fixture, el } = setup();
    host.vertical.set(true);
    fixture.detectChanges();
    expect(el.querySelector('naif-splitter')!.classList).toContain('naif-splitter--vertical');
    expect(gutter().getAttribute('aria-orientation')).toBe('horizontal');
    expect(gutter().classList).toContain('naif-resize-handle--y');
    key(gutter(), 'ArrowDown');
    expect(host.split()).toBe(45);
    key(gutter(), 'ArrowRight');
    expect(host.split(), '→ is not its key').toBe(45);
  });

  it('follows the pointer, held to the bounds, until it lets go', () => {
    const { gutter, host, fixture, el } = setup();
    const splitter = el.querySelector('naif-splitter')!;
    vi.spyOn(splitter, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 1000, 400));
    const left = 100;
    pointer(gutter(), 'pointerdown', left + 400);
    fixture.detectChanges();
    expect(gutter().classList).toContain('naif-resize-handle--dragging');
    pointer(gutter(), 'pointermove', left + 600);
    expect(host.split()).toBe(60);
    pointer(gutter(), 'pointermove', left + 990);
    expect(host.split()).toBe(80);
    pointer(gutter(), 'pointerup', left + 990);
    fixture.detectChanges();
    pointer(gutter(), 'pointermove', left + 300);
    expect(host.split(), 'the drag has ended').toBe(80);
    expect(gutter().classList).not.toContain('naif-resize-handle--dragging');
  });

  it('collapses the first pane with Enter or Space when collapsible, and says so', () => {
    const { gutter, host, fixture, start } = setup();
    key(gutter(), 'Enter');
    expect(host.collapsed(), 'not collapsible').toBe(false);
    host.collapsible.set(true);
    fixture.detectChanges();
    key(gutter(), 'Enter');
    fixture.detectChanges();
    expect(host.collapsed()).toBe(true);
    expect(start().style.flexBasis).toBe('0px');
    expect(gutter().getAttribute('aria-valuenow')).toBe('0');
    expect(gutter().getAttribute('aria-valuetext')).toBe('Collapsed');
    expect(gutter().getAttribute('data-collapsed')).toBe('true');
    key(gutter(), ' ');
    fixture.detectChanges();
    expect(host.collapsed()).toBe(false);
    expect(start().style.flexBasis).toBe('40%');
    host.collapsed.set(true);
    fixture.detectChanges();
    key(gutter(), 'ArrowRight');
    expect(host.collapsed(), 'moving the line brings it back').toBe(false);
  });

  it('counts in px with unit="px", between minSize and maxSize', () => {
    const { gutter, host, fixture, start } = setup();
    host.unit.set('px');
    host.split.set(280);
    host.minSize.set(200);
    host.maxSize.set(480);
    fixture.detectChanges();
    expect(start().style.flexBasis).toBe('280px');
    expect(gutter().getAttribute('aria-valuemin')).toBe('200');
    expect(gutter().getAttribute('aria-valuemax')).toBe('480');
    key(gutter(), 'ArrowRight');
    expect(host.split(), 'a px step is eight of the percent step').toBe(320);
    key(gutter(), 'End');
    expect(host.split()).toBe(480);
  });
});

describe('NaifResizeHandle', () => {
  afterEach(() => document.body.replaceChildren());

  function handle() {
    const fixture = TestBed.createComponent(HandleHost);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const el = (fixture.nativeElement as HTMLElement).firstElementChild as HTMLElement;
    return { fixture, host: fixture.componentInstance, el };
  }

  it('is a separator with its size as its value', () => {
    const { el } = handle();
    expect(el.classList).toContain('naif-resize-handle');
    expect(el.classList).toContain('naif-resize-handle--y');
    expect(el.getAttribute('role')).toBe('separator');
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('aria-orientation')).toBe('horizontal');
    expect(el.getAttribute('aria-valuenow')).toBe('240');
    expect(el.getAttribute('aria-valuemin')).toBe('120');
    expect(el.getAttribute('aria-valuemax')).toBe('600');
  });

  it('takes ↑ ↓ a step, Shift four, Home End the bounds', () => {
    const { el, host, fixture } = handle();
    key(el, 'ArrowDown');
    expect(host.size()).toBe(256);
    key(el, 'ArrowUp', { shiftKey: true });
    expect(host.size()).toBe(192);
    key(el, 'Home');
    expect(host.size()).toBe(120);
    key(el, 'End');
    fixture.detectChanges();
    expect(host.size()).toBe(600);
    expect(el.getAttribute('aria-valuenow')).toBe('600');
  });

  it('sizes the pane after it the other way with side="after"', () => {
    const { el, host, fixture } = handle();
    host.side.set('after');
    host.axis.set('x');
    fixture.detectChanges();
    expect(el.getAttribute('aria-orientation')).toBe('vertical');
    key(el, 'ArrowLeft');
    expect(host.size(), '← widens what is after it').toBe(256);
    pointer(el, 'pointerdown', 500);
    pointer(el, 'pointermove', 460);
    expect(host.size()).toBe(296);
    pointer(el, 'pointerup', 460);
  });

  it('follows the drag along its axis and collapses with Enter', () => {
    const { el, host, fixture } = handle();
    pointer(el, 'pointerdown', 0, 300);
    fixture.detectChanges();
    expect(el.classList).toContain('naif-resize-handle--dragging');
    pointer(el, 'pointermove', 0, 350);
    expect(host.size()).toBe(290);
    pointer(el, 'pointermove', 0, 0);
    expect(host.size()).toBe(120);
    pointer(el, 'pointerup', 0, 0);
    fixture.detectChanges();
    expect(el.classList).not.toContain('naif-resize-handle--dragging');
    key(el, 'Enter');
    fixture.detectChanges();
    expect(host.collapsed()).toBe(true);
    expect(el.getAttribute('aria-valuetext')).toBe('Collapsed');
    expect(el.getAttribute('aria-valuenow')).toBe('0');
  });
});

describe('NaifSplitter, UIStruct’s vertical', () => {
  it('stands the panes one above the other; orientation wins', () => {
    @Component({
      imports: [NaifSplitter],
      template: `
        <naif-splitter id="ui" vertical
          ><div naifPaneStart></div>
          <div naifPaneEnd></div
        ></naif-splitter>
        <naif-splitter id="both" orientation="horizontal" vertical
          ><div naifPaneStart></div>
          <div naifPaneEnd></div
        ></naif-splitter>
      `,
    })
    class UiHost {}
    const fixture = TestBed.createComponent(UiHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#ui')!.classList).toContain('naif-splitter--vertical');
    expect(el.querySelector('#ui [role="separator"]')!.getAttribute('aria-orientation')).toBe(
      'horizontal',
    );
    expect(el.querySelector('#both')!.classList).not.toContain('naif-splitter--vertical');
  });
});
