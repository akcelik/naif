import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NAIF_KINDS, NaifGlyph } from './glyph';

@Component({
  imports: [NaifGlyph],
  template: `
    <naif-glyph kind="cluster" />
    <naif-glyph kind="host" size="lg" />
    <naif-glyph kind="host" icon="folder" />
  `,
})
class Host {}

describe('NaifGlyph', () => {
  it('draws the kind’s glyph at 15px in the tile, 24px at the large size', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const [m, l] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('naif-glyph'),
    ) as HTMLElement[];
    expect(m.getAttribute('aria-hidden')).toBe('true');
    expect(m.querySelector('naif-icon')!.getAttribute('style')).toContain('15px');
    expect(m.querySelector('naif-icon')!.classList).toContain('naif-icon--glyph');
    expect(l.classList).toContain('naif-glyph--l');
    expect(l.querySelector('naif-icon')!.getAttribute('style')).toContain('24px');
  });

  it('a named glyph wins over the kind', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const third = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-glyph')[2];
    const host = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-glyph')[1];
    expect(third.querySelector('svg')!.innerHTML).not.toBe(host.querySelector('svg')!.innerHTML);
  });

  it('every kind has a glyph and a word', () => {
    for (const [kind, k] of Object.entries(NAIF_KINDS)) {
      expect(k.icon, kind).toBeTruthy();
      expect(k.label, kind).toBeTruthy();
    }
  });
});
