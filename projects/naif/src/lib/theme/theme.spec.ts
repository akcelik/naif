import { TestBed } from '@angular/core/testing';
import { NaifDensity } from './theme';

describe('NaifDensity', () => {
  afterEach(() => {
    localStorage.removeItem('naif-density');
    document.documentElement.removeAttribute('data-naif-density');
  });

  it('comfortable is no attribute; compact writes data-naif-density and remembers it', () => {
    const density = TestBed.inject(NaifDensity);
    expect(density.mode()).toBe('comfortable');
    expect(document.documentElement.hasAttribute('data-naif-density')).toBe(false);
    density.set('compact');
    expect(document.documentElement.getAttribute('data-naif-density')).toBe('compact');
    expect(localStorage.getItem('naif-density')).toBe('compact');
    density.set('comfortable');
    expect(document.documentElement.hasAttribute('data-naif-density')).toBe(false);
  });
});
