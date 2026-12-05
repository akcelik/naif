import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifToolbar, NaifToolbarCaption, NaifToolbarSpacer } from './toolbar';

@Component({
  imports: [NaifToolbar, NaifToolbarSpacer, NaifToolbarCaption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <naif-toolbar
      [selectionCount]="count()"
      [divided]="divided()"
      [orientation]="orientation()"
      [selectionLabel]="label()"
      (cleared)="clears.set(clears() + 1)"
    >
      <span naifToolbarCaption>Updated 11:46</span>
      <button type="button" class="a">Start</button>
      <button type="button" class="b">Stop</button>
      <input class="field" type="search" />
      <naif-toolbar-spacer />
      <button type="button" class="c">New VM</button>
    </naif-toolbar>
  `,
})
class Host {
  count = signal(0);
  divided = signal(false);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
  label = signal<((n: number) => string) | null>(null);
  clears = signal(0);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  document.body.append(fixture.nativeElement);
  const el = fixture.nativeElement as HTMLElement;
  const settle = () => fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, el, settle };
}

const key = (target: Element, key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('NaifToolbar', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a named toolbar with its orientation', () => {
    const { el } = setup();
    const bar = el.querySelector('naif-toolbar')!;
    expect(bar.getAttribute('role')).toBe('toolbar');
    expect(bar.getAttribute('aria-label')).toBe('Toolbar');
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('takes its name from aria-label', () => {
    @Component({
      imports: [NaifToolbar],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<naif-toolbar aria-label="VM actions"
        ><button type="button">Start</button></naif-toolbar
      >`,
    })
    class Named {}
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    const bar = (fixture.nativeElement as HTMLElement).querySelector('naif-toolbar')!;
    expect(bar.getAttribute('aria-label')).toBe('VM actions');
  });

  it('takes its name from ariaLabel (UIStruct’s input), over the attribute', () => {
    @Component({
      imports: [NaifToolbar],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<naif-toolbar ariaLabel="Host actions" aria-label="VM actions"
        ><button type="button">Start</button></naif-toolbar
      >`,
    })
    class Named {}
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    const bar = (fixture.nativeElement as HTMLElement).querySelector('naif-toolbar')!;
    expect(bar.getAttribute('aria-label')).toBe('Host actions');
  });

  it('shows the count and its × only with a selection; the × emits cleared', () => {
    const { el, host, settle } = setup();
    expect(el.querySelector('.naif-toolbar__selection')).toBeNull();
    host.count.set(3);
    settle();
    expect(el.querySelector('.naif-toolbar__count')!.textContent).toContain('3 selected');
    const clear = el.querySelector<HTMLButtonElement>('.naif-toolbar__clear')!;
    expect(clear.getAttribute('aria-label')).toBe('Clear selection');
    clear.click();
    expect(host.clears()).toBe(1);
    expect(el.querySelector('[role="separator"]')!.getAttribute('aria-orientation')).toBe(
      'vertical',
    );
  });

  it('writes the count with the page’s own words', () => {
    const { el, host, settle } = setup();
    host.label.set((n) => `${n} ausgewählt`);
    host.count.set(2);
    settle();
    expect(el.querySelector('.naif-toolbar__count')!.textContent).toContain('2 ausgewählt');
  });

  it('projects the caption and the spacer; divided draws the rule', () => {
    const { el, host, settle } = setup();
    expect(el.querySelector('.naif-toolbar__caption')!.textContent).toContain('Updated 11:46');
    expect(el.querySelector('naif-toolbar-spacer')!.classList).toContain('naif-toolbar-spacer');
    host.divided.set(true);
    settle();
    expect(el.querySelector('naif-toolbar')!.classList).toContain('naif-toolbar--divided');
  });

  it('goes round its controls with ← →, and Home End to the ends', () => {
    const { el } = setup();
    const [a, b] = Array.from(el.querySelectorAll<HTMLButtonElement>('button.a, button.b'));
    const field = el.querySelector<HTMLInputElement>('.field')!;
    const c = el.querySelector<HTMLButtonElement>('button.c')!;
    a.focus();
    key(a, 'ArrowRight');
    expect(document.activeElement).toBe(b);
    key(b, 'ArrowRight');
    expect(document.activeElement).toBe(field);
    field.focus();
    key(field, 'ArrowRight');
    expect(document.activeElement, 'a field keeps its arrows for the caret').toBe(field);
    c.focus();
    key(c, 'ArrowRight');
    expect(document.activeElement, 'round to the first').toBe(a);
    key(a, 'ArrowLeft');
    expect(document.activeElement, 'round to the last').toBe(c);
    key(c, 'Home');
    expect(document.activeElement).toBe(a);
    key(a, 'End');
    expect(document.activeElement).toBe(c);
  });

  it('takes the × into the round', () => {
    const { el, host, settle } = setup();
    host.count.set(1);
    settle();
    const clear = el.querySelector<HTMLButtonElement>('.naif-toolbar__clear')!;
    clear.focus();
    key(clear, 'ArrowRight');
    expect(document.activeElement).toBe(el.querySelector('button.a'));
  });

  it('leaves the arrows to a control that has opened something', () => {
    const { el } = setup();
    const a = el.querySelector<HTMLButtonElement>('button.a')!;
    a.setAttribute('aria-expanded', 'true');
    a.focus();
    key(a, 'ArrowRight');
    expect(document.activeElement).toBe(a);
  });

  it('goes along ↑ ↓ when vertical, and ignores ← →', () => {
    const { el, host, settle } = setup();
    host.orientation.set('vertical');
    settle();
    const [a, b] = Array.from(el.querySelectorAll<HTMLButtonElement>('button.a, button.b'));
    a.focus();
    key(a, 'ArrowDown');
    expect(document.activeElement).toBe(b);
    key(b, 'ArrowRight');
    expect(document.activeElement).toBe(b);
    expect(el.querySelector('naif-toolbar')!.getAttribute('aria-orientation')).toBe('vertical');
  });
});
