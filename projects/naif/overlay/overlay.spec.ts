import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifOverlay, NaifOverlayPlacement } from './overlay';

@Component({
  imports: [NaifOverlay],
  template: `
    <button #anchor>Anchor</button>
    @if (shown()) {
      <div
        id="panel"
        [naifOverlay]="anchor"
        [naifOverlayPlacement]="placement()"
        [naifOverlayGap]="gap()"
        [naifOverlayMatchWidth]="matchWidth()"
      >
        <button id="inside">Inside</button>
      </div>
    }
  `,
})
class Host {
  readonly anchor = viewChild.required<ElementRef<HTMLElement>>('anchor');
  readonly overlay = viewChild(NaifOverlay);
  readonly shown = signal(true);
  readonly placement = signal<NaifOverlayPlacement>('bottom-start');
  readonly gap = signal<number | undefined>(undefined);
  readonly matchWidth = signal(false);
}

// The anchor: left 100, right 300, top 100, bottom 130; the panel 60 × 40.
const BOX = {
  x: 100,
  y: 100,
  width: 200,
  height: 30,
  top: 100,
  right: 300,
  bottom: 130,
  left: 100,
  toJSON: () => ({}),
} as DOMRect;

function setup(placement: NaifOverlayPlacement = 'bottom-start', rtl = false) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.placement.set(placement);
  fixture.detectChanges();
  TestBed.tick();
  const anchor = host.anchor().nativeElement;
  const panel = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#panel')!;
  anchor.style.direction = rtl ? 'rtl' : 'ltr';
  vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(BOX);
  Object.defineProperty(panel, 'offsetWidth', { value: 60, configurable: true });
  Object.defineProperty(panel, 'offsetHeight', { value: 40, configurable: true });
  host.overlay()!.position();
  return { fixture, host, anchor, panel };
}

describe('NaifOverlay (UIStruct [strctOverlay])', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lays its element over the page as a layer, shown, beside the anchor', () => {
    const { panel } = setup();
    expect(panel.classList).toContain('naif-layer');
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute('data-naif-side')).toBe('below');
  });

  it('start and end: the anchor’s edges, one mat (6 px) below it', () => {
    let { panel } = setup('bottom-start');
    expect(panel.style.left).toBe('100px');
    expect(panel.style.top).toBe('136px');
    ({ panel } = setup('bottom-end'));
    expect(panel.style.left).toBe('240px');
  });

  it('mirrors start and end right to left, above as below', () => {
    expect(setup('bottom-start', true).panel.style.left).toBe('240px');
    expect(setup('bottom-end', true).panel.style.left).toBe('100px');
    const { panel } = setup('top-start', true);
    expect(panel.style.left).toBe('240px');
    expect(panel.style.top).toBe('54px');
  });

  it('right and left are the after and before sides: they mirror too (D-3)', () => {
    expect(setup('right').panel.style.left).toBe('306px');
    expect(setup('left').panel.style.left).toBe('34px');
    expect(setup('right', true).panel.style.left).toBe('34px');
    expect(setup('left', true).panel.style.left).toBe('306px');
  });

  it('a gap of its own, and at least the anchor’s width', () => {
    const { fixture, host, panel } = setup();
    host.gap.set(10);
    host.matchWidth.set(true);
    fixture.detectChanges();
    host.overlay()!.position();
    expect(panel.style.top).toBe('140px');
    expect(panel.style.minWidth).toBe('200px');
  });

  it('reads naifOverlayMatchWidth="false" as false', () => {
    @Component({
      imports: [NaifOverlay],
      template: `<button #anchor>Anchor</button>
        <div [naifOverlay]="anchor" naifOverlayMatchWidth="false">Panel</div>`,
    })
    class Written {
      readonly overlay = viewChild.required(NaifOverlay);
    }
    const fixture = TestBed.createComponent(Written);
    fixture.detectChanges();
    expect(fixture.componentInstance.overlay().matchWidth()).toBe(false);
    expect(fixture.componentInstance.overlay().placement()).toBe('bottom-start');
  });

  it('its controls take the focus; it goes with its element', () => {
    const { fixture, host, panel } = setup();
    const inside = panel.querySelector<HTMLElement>('#inside')!;
    inside.focus();
    expect(document.activeElement).toBe(inside);
    host.shown.set(false);
    fixture.detectChanges();
    expect(document.querySelector('#panel')).toBeNull();
  });
});
