import { TestBed } from '@angular/core/testing';
import { NAIF_ICONS, NAIF_ICON_NAMES, NAIF_SPEC_ICONS } from './glyphs';
import { NaifIcon, naifIconWeight, registerNaifIcon } from './icon';

function render(name: string, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifIcon);
  fixture.componentRef.setInput('name', name);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, svg: host.querySelector('svg') as SVGSVGElement };
}

describe('NaifIcon', () => {
  it('draws on the 16 grid with square ends and mitred corners', () => {
    const { svg } = render('host');
    expect(svg.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke-linecap')).toBe('butt');
    expect(svg.getAttribute('stroke-linejoin')).toBe('miter');
    expect(svg.innerHTML).toContain('rect');
  });

  it('is decorative without a label and an image with one', () => {
    const plain = render('refresh').svg;
    expect(plain.getAttribute('aria-hidden')).toBe('true');
    expect(plain.getAttribute('role')).toBeNull();
    const named = render('warning', { label: 'Warning' }).svg;
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('Warning');
    expect(named.getAttribute('aria-hidden')).toBeNull();
  });

  it('takes the pen from the meaning of the name, and the call site can say otherwise', () => {
    expect(naifIconWeight('host')).toBe('glyph');
    expect(naifIconWeight('csv')).toBe('glyph');
    expect(naifIconWeight('chev-r')).toBe('chevron');
    expect(naifIconWeight('refresh')).toBe('ui');
    expect(render('vg').host.classList).toContain('naif-icon--glyph');
    expect(render('chev-d').host.classList).toContain('naif-icon--chevron');
    const told = render('host', { weight: 'ui' }).host.classList;
    expect(told).not.toContain('naif-icon--glyph');
  });

  it('writes a given size on itself', () => {
    const { host } = render('plus', { size: 24 });
    expect(host.style.getPropertyValue('--naif-icon-size')).toBe('24px');
    expect(render('plus').host.style.getPropertyValue('--naif-icon-size')).toBe('');
  });

  it('draws registered app icons too', () => {
    registerNaifIcon('app-only', '<path d="M3 3h10"/>');
    expect(render('app-only').svg.innerHTML).toContain('M3 3h10');
  });

  it("has every name of the spec's reference set (§21)", () => {
    expect(NAIF_SPEC_ICONS.length).toBe(46);
    for (const name of NAIF_SPEC_ICONS) expect(NAIF_ICONS[name], name).toBeTruthy();
    expect(NAIF_ICON_NAMES.length).toBe(Object.keys(NAIF_ICONS).length);
  });
});
