import { TestBed } from '@angular/core/testing';
import { NAIF_BOOT_SCRIPT, NAIF_DENSITY_KEY, NAIF_THEME_KEY, NaifDensity } from './theme';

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

describe('NAIF_BOOT_SCRIPT: the stored choices before the first paint (R-46)', () => {
  const root = document.documentElement;
  afterEach(() => {
    localStorage.clear();
    root.removeAttribute('data-theme');
    root.removeAttribute('data-naif-density');
  });

  it('writes the stored theme and density on <html>, as the services read them', () => {
    localStorage.setItem(NAIF_THEME_KEY, 'dark');
    localStorage.setItem(NAIF_DENSITY_KEY, 'compact');
    new Function(NAIF_BOOT_SCRIPT)();
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(root.getAttribute('data-naif-density')).toBe('compact');
  });

  it('leaves the defaults alone — system, comfortable — and survives no storage', () => {
    localStorage.setItem(NAIF_THEME_KEY, 'system');
    localStorage.setItem(NAIF_DENSITY_KEY, 'comfortable');
    new Function(NAIF_BOOT_SCRIPT)();
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(root.hasAttribute('data-naif-density')).toBe(false);
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => new Function(NAIF_BOOT_SCRIPT)()).not.toThrow();
    get.mockRestore();
  });
});
