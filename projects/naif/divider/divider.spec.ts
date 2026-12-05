import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDivider } from './divider';

@Component({
  imports: [NaifDivider],
  template: `
    <naif-divider class="plain" />
    <naif-divider class="word">or</naif-divider>
    <naif-divider class="up" orientation="vertical" />
    <naif-divider class="uistruct" vertical />
    <naif-divider class="both" vertical orientation="horizontal" />
  `,
})
class Host {}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return (name: string) => el.querySelector(`naif-divider.${name}`) as HTMLElement;
}

describe('NaifDivider', () => {
  it('is a horizontal separator by default', () => {
    const plain = setup()('plain');
    expect(plain.classList).toContain('naif-divider');
    expect(plain.getAttribute('role')).toBe('separator');
    expect(plain.getAttribute('aria-orientation')).toBe('horizontal');
    expect(plain.classList).not.toContain('naif-divider--vertical');
  });

  it('holds a projected word in its middle', () => {
    const word = setup()('word');
    expect(word.querySelector('.naif-divider__label')?.textContent).toBe('or');
  });

  it('stands upright with orientation="vertical"', () => {
    const up = setup()('up');
    expect(up.classList).toContain('naif-divider--vertical');
    expect(up.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('takes UIStruct’s vertical; orientation, when given, wins', () => {
    const divider = setup();
    expect(divider('uistruct').getAttribute('aria-orientation')).toBe('vertical');
    expect(divider('both').getAttribute('aria-orientation')).toBe('horizontal');
    expect(divider('both').classList).not.toContain('naif-divider--vertical');
  });
});
