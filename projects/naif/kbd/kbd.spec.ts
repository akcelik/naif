import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifKbd } from './kbd';

@Component({
  imports: [NaifKbd],
  template: `Press <naif-kbd>Ctrl</naif-kbd>+<naif-kbd>K</naif-kbd> to search.`,
})
class Host {}

describe('NaifKbd', () => {
  it('writes the key inside a native kbd, in the text', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const keys = Array.from(el.querySelectorAll('naif-kbd'));
    expect(keys.length).toBe(2);
    expect(keys[0].classList).toContain('naif-kbd');
    expect(keys.map((k) => k.querySelector('kbd')?.textContent)).toEqual(['Ctrl', 'K']);
    expect(el.textContent?.replace(/\s+/g, ' ').trim()).toBe('Press Ctrl+K to search.');
  });
});
