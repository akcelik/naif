import { NAIF_LAYER_STYLES, NaifDismissReason, NaifLayer } from './layer';

describe('NaifLayer', () => {
  let anchor: HTMLButtonElement;
  let panel: HTMLDivElement;
  let outside: HTMLDivElement;
  let reasons: NaifDismissReason[];
  let layer: NaifLayer;

  beforeEach(() => {
    anchor = document.createElement('button');
    panel = document.createElement('div');
    panel.className = 'naif-layer';
    panel.innerHTML = '<ul><li>One</li></ul>';
    outside = document.createElement('div');
    document.body.append(anchor, panel, outside);
    reasons = [];
    layer = new NaifLayer(panel, { anchor: () => anchor, dismiss: (r) => reasons.push(r) });
  });

  afterEach(() => {
    layer.destroy();
    anchor.remove();
    panel.remove();
    outside.remove();
  });

  const press = (el: Element) =>
    el.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));

  it('starts hidden and shows on open (no Popover API in jsdom: the hidden attribute)', () => {
    expect(panel.hidden, 'closed').toBe(true);
    layer.open();
    expect(panel.hidden, 'open').toBe(false);
    expect(layer.isOpen).toBe(true);
    expect(panel.style.top, 'placed').toMatch(/px$/);
    expect(panel.getAttribute('data-naif-side')).toBe('below');
    layer.close();
    expect(panel.hidden, 'closed again').toBe(true);
  });

  it('asks to close on a press outside, not on the panel or the anchor', () => {
    layer.open();
    press(panel.querySelector('li')!);
    press(anchor);
    expect(reasons, 'inside').toEqual([]);
    press(outside);
    expect(reasons).toEqual(['outside']);
  });

  it('counts extra elements as inside', () => {
    const submenu = document.createElement('div');
    document.body.append(submenu);
    layer.destroy();
    layer = new NaifLayer(panel, {
      anchor: () => anchor,
      inside: () => [submenu],
      dismiss: (r) => reasons.push(r),
    });
    layer.open();
    press(submenu);
    expect(reasons).toEqual([]);
    submenu.remove();
  });

  it('asks to close when the page scrolls, not when its own list does', () => {
    layer.open();
    panel.querySelector('ul')!.dispatchEvent(new Event('scroll'));
    expect(reasons, 'own scroll').toEqual([]);
    document.dispatchEvent(new Event('scroll'));
    expect(reasons).toEqual(['scroll']);
  });

  it('follows its anchor instead with closeOnScroll: false', () => {
    layer.destroy();
    layer = new NaifLayer(panel, {
      anchor: () => anchor,
      closeOnScroll: false,
      dismiss: (r) => reasons.push(r),
    });
    layer.open();
    document.dispatchEvent(new Event('scroll'));
    expect(reasons).toEqual([]);
  });

  it('stops listening once closed', () => {
    layer.open();
    layer.close();
    press(outside);
    document.dispatchEvent(new Event('scroll'));
    expect(reasons).toEqual([]);
  });
});

describe('NAIF_LAYER_STYLES', () => {
  const css = NAIF_LAYER_STYLES.replace(/\s+/g, ' ');

  it('lifts every layer off the page by the overlay’s shadow: no mat, no frame (K-79)', () => {
    expect(css).toContain('box-shadow: var(--nf-overlay-shadow);');
    expect(css).toContain('border: 0;');
    expect(css, 'the mat is gone').not.toContain('--nf-overlay-mat');
  });

  it('gives forced colours a 1 px edge in the shadow’s place', () => {
    expect(css).toContain(
      '@media (forced-colors: active) { .naif-layer { box-shadow: none; border: 1px solid CanvasText; } }',
    );
  });
});
