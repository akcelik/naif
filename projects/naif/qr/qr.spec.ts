import { TestBed } from '@angular/core/testing';
import { NaifQr } from './qr';

function build(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifQr);
  fixture.componentRef.setInput('value', 'otpauth://totp/NaifDemo:ada?secret=JBSWY3DPEHPK3PXP');
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('NaifQr', () => {
  it('draws an svg named for assistive tech, at the asked size', () => {
    const { el } = build({ size: 200, label: 'Scan with your authenticator app' });
    const svg = el.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Scan with your authenticator app');
    expect(svg.getAttribute('width')).toBe('200');
    expect(svg.getAttribute('height')).toBe('200');
  });

  it('is named by the words when it is given no label', () => {
    const svg = build().el.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('aria-label')).toBe('QR code');
  });

  it('keeps the four-module quiet zone the standard asks for', () => {
    const { el } = build();
    const svg = el.querySelector('svg') as SVGElement;
    const [, , span] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    const modules = el.querySelectorAll('.naif-qr__module');
    const xs = [...modules].map((m) => Number(m.getAttribute('x')));
    const ys = [...modules].map((m) => Number(m.getAttribute('y')));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(4);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...xs)).toBeLessThanOrEqual(span - 4 - 1);
    const quiet = el.querySelector('.naif-qr__quiet')!;
    expect(Number(quiet.getAttribute('width'))).toBe(span);
  });

  it('merges dark modules into runs instead of one rect per module', () => {
    const { el } = build();
    const rects = [...el.querySelectorAll('.naif-qr__module')];
    expect(rects.length).toBeGreaterThan(0);
    // a finder pattern's solid rows become single wide rects
    expect(rects.some((r) => Number(r.getAttribute('width')) >= 7)).toBe(true);
  });
});
