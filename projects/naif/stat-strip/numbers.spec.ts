import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifObjectCardMeasure } from '@akcelik/naif/object-card';
import { NaifStat, NaifStatStrip } from './stat-strip';

/** Values that are not numbers, and a percentage with too many places (review §6). */
@Component({
  imports: [NaifStatStrip, NaifStat, NaifObjectCardMeasure],
  template: `
    <naif-stat-strip>
      <div naif-stat label="Used" [value]="nan" unit="%"></div>
      <div naif-stat label="Free" [value]="null" unit="TB"></div>
    </naif-stat-strip>
    <dl><div naif-object-card-measure label="Memory" [value]="74.256" unit="%"></div></dl>
  `,
})
class Numbers {
  nan = Number.NaN;
}

describe('Values that are not numbers (review §6)', () => {
  it('a stat with no number says —, and leaves no unit behind', () => {
    const fixture = TestBed.createComponent(Numbers);
    fixture.detectChanges();
    const values = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('.naif-stat__value'),
    ].map((v) => v.textContent?.replace(/\s+/g, ' ').trim());
    expect(values).toEqual(['—', '—']);
  });

  it('a card measure writes a percentage with one place at most (K-21)', () => {
    const fixture = TestBed.createComponent(Numbers);
    fixture.detectChanges();
    const value = (fixture.nativeElement as HTMLElement).querySelector(
      '.naif-object-card-measure__value',
    );
    expect(value?.textContent?.replace(/\s+/g, '')).toBe('74.3%');
  });
});
