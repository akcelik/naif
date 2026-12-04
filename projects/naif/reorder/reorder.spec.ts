import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifReorder,
  NaifReorderGroup,
  NaifReorderHandle,
  NaifReorderItem,
  type NaifReorderEvent,
  type NaifReorderMoveEvent,
} from './reorder';

interface Step {
  id: string;
  label: string;
}

const move = <T>(list: T[], from: number, to: number) => {
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
};

@Component({
  imports: [NaifReorder, NaifReorderItem, NaifReorderHandle, NaifReorderGroup],
  template: `
    <ul class="steps" naifReorder [reorderDisabled]="off()" (reordered)="reorder($event)">
      @for (s of steps(); track s.id) {
        <li naifReorderItem><span naifReorderHandle aria-hidden="true"></span>{{ s.label }}</li>
      }
    </ul>
    <div naifReorderGroup (moved)="moves.push($event)">
      <div class="left" naifReorder listId="Tonight">
        <div naifReorderItem>Drain</div>
        <div naifReorderItem>Patch</div>
      </div>
      <div class="right" naifReorder listId="Weekend">
        <div naifReorderItem>Validate</div>
      </div>
    </div>
  `,
})
class Host {
  off = signal(false);
  steps = signal<Step[]>([
    { id: 'a', label: 'Drain' },
    { id: 'b', label: 'Patch' },
    { id: 'c', label: 'Restart' },
  ]);
  events: NaifReorderEvent[] = [];
  moves: NaifReorderMoveEvent[] = [];
  reorder(e: NaifReorderEvent) {
    this.events.push(e);
    this.steps.update((s) => move(s, e.from, e.to));
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const items = () => [...el.querySelectorAll<HTMLElement>('.steps li')];
  const key = (target: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));
    fixture.detectChanges();
  };
  return { fixture, el, items, key, host: fixture.componentInstance };
}

describe('NaifReorder', () => {
  afterEach(() => vi.useRealTimers());

  it('makes each item a sortable, focusable member of its set', () => {
    const { items } = setup();
    const li = items()[1];
    expect(li.getAttribute('draggable')).toBe('true');
    expect(li.getAttribute('tabindex')).toBe('0');
    expect(li.getAttribute('aria-roledescription')).toBe('sortable');
    expect(li.getAttribute('aria-keyshortcuts')).toBe('Alt+ArrowUp Alt+ArrowDown');
    expect(li.getAttribute('aria-posinset')).toBe('2');
    expect(li.getAttribute('aria-setsize')).toBe('3');
  });

  it('points every item at the keys’ instructions, kept hidden', () => {
    const { items } = setup();
    const id = items()[0].getAttribute('aria-describedby')!;
    const hint = document.getElementById(id)!;
    expect(hint.textContent).toBe('Press Alt+ArrowUp or Alt+ArrowDown to move this item');
    expect(hint.hasAttribute('hidden')).toBe(true);
  });

  it('moves the focused item with Alt and the arrows, and says where it went', async () => {
    vi.useFakeTimers();
    const { fixture, items, key, host } = setup();
    key(items()[0], 'ArrowDown', { altKey: true });
    expect(host.events).toEqual([{ from: 0, to: 1 }]);
    expect(host.steps().map((s) => s.id)).toEqual(['b', 'a', 'c']);
    vi.advanceTimersByTime(60);
    const said = document.querySelector('.naif-reorder__said') as HTMLElement;
    expect(said.getAttribute('aria-live')).toBe('polite');
    expect(said.textContent).toBe('Moved Drain to position 2 of 3');
    vi.useRealTimers();
    await fixture.whenStable();
    expect(document.activeElement).toBe(items()[1]);
  });

  it('does nothing without Alt, or past the ends', () => {
    const { items, key, host } = setup();
    key(items()[0], 'ArrowDown');
    key(items()[0], 'ArrowUp', { altKey: true });
    key(items()[2], 'ArrowDown', { altKey: true });
    expect(host.events).toEqual([]);
  });

  it('starts a drag only from the handle when there is one', () => {
    const { items } = setup();
    const li = items()[0];
    li.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const fromBody = new Event('dragstart', { bubbles: true, cancelable: true });
    li.dispatchEvent(fromBody);
    expect(fromBody.defaultPrevented).toBe(true);
    li.querySelector('[naifReorderHandle]')!.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true }),
    );
    const fromHandle = new Event('dragstart', { bubbles: true, cancelable: true });
    li.dispatchEvent(fromHandle);
    expect(fromHandle.defaultPrevented).toBe(false);
  });

  it('marks the item in the hand and where it will land, and drops it there', () => {
    const { fixture, items, host } = setup();
    const [first, , third] = items();
    first
      .querySelector('[naifReorderHandle]')!
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    first.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(first.classList).toContain('naif-reorder--dragging');
    third.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(third.classList).toContain('naif-reorder--over');
    // Coming from above, it lands after the target: the mark is on the lower edge.
    expect(third.classList).toContain('naif-reorder--after');
    third.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(host.events).toEqual([{ from: 0, to: 2 }]);
  });

  it('says nothing of sorting when it is only read', () => {
    const { fixture, host, items } = setup();
    host.off.set(true);
    fixture.detectChanges();
    const li = items()[0];
    expect(li.getAttribute('draggable')).toBe('false');
    expect(li.hasAttribute('tabindex')).toBe(false);
    expect(li.hasAttribute('aria-roledescription')).toBe(false);
    expect(li.hasAttribute('aria-describedby')).toBe(false);
    expect(li.hasAttribute('aria-posinset')).toBe(false);
  });

  it('leaves a place in a set off an element that has none', () => {
    const { el } = setup();
    const card = el.querySelector('.left [naifReorderItem]') as HTMLElement;
    expect(card.hasAttribute('aria-posinset')).toBe(false);
    expect(card.getAttribute('aria-keyshortcuts')).toContain('Alt+ArrowRight');
  });

  it('passes an item to the list beside it with Alt and the side arrows', () => {
    const { el, key, host } = setup();
    const card = el.querySelectorAll<HTMLElement>('.left [naifReorderItem]')[1];
    key(card, 'ArrowRight', { altKey: true });
    expect(host.moves.length).toBe(1);
    expect(host.moves[0]).toMatchObject({
      fromList: 'Tonight',
      toList: 'Weekend',
      fromIndex: 1,
      toIndex: 1,
    });
    key(card, 'ArrowLeft', { altKey: true });
    expect(host.moves.length).toBe(1);
  });
});
