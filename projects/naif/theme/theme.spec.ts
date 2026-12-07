import { TestBed } from '@angular/core/testing';
import { provideNaifUiStructWriteBack } from '@akcelik/naif/core';
import {
  NAIF_BOOT_SCRIPT,
  NAIF_DENSITY_KEY,
  NAIF_PALETTE_KEY,
  NAIF_THEME_KEY,
  NaifDensity,
  NaifThemeService,
} from './theme';
import { NaifThemeSwitcher } from './theme-switcher';

describe('NaifThemeService', () => {
  const root = document.documentElement;
  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('data-theme');
  });
  afterEach(() => {
    localStorage.clear();
    root.removeAttribute('data-theme');
  });

  it('starts on the system choice, with no attribute; mode is the theme in effect', () => {
    const theme = TestBed.inject(NaifThemeService);
    expect(theme.choice()).toBe('system');
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(['light', 'dark']).toContain(theme.mode());
    expect(theme.isDark()).toBe(theme.mode() === 'dark');
  });

  it('setMode writes data-theme and stores it; system takes the attribute away', () => {
    const theme = TestBed.inject(NaifThemeService);
    theme.setMode('dark');
    expect(theme.mode()).toBe('dark');
    expect(theme.choice()).toBe('dark');
    expect(theme.isDark()).toBe(true);
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBe('dark');
    theme.setMode('system');
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBe('system');
  });

  it('toggleMode flips between dark and light (UIStruct)', () => {
    const theme = TestBed.inject(NaifThemeService);
    theme.setMode('dark');
    theme.toggleMode();
    expect(theme.mode()).toBe('light');
    expect(theme.isDark()).toBe(false);
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  describe('with no choice stored (K-70)', () => {
    const win = window as { matchMedia?: unknown };
    let original: unknown;
    beforeEach(() => (original = win.matchMedia));
    afterEach(() => (win.matchMedia = original));

    it("follows the system over the page's data-theme, as UIStruct's does", () => {
      win.matchMedia = (media: string) => ({
        matches: false,
        media,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      });
      root.setAttribute('data-theme', 'dark');
      const theme = TestBed.inject(NaifThemeService);
      expect(theme.choice()).toBe('system');
      expect(theme.mode(), 'the system is light').toBe('light');
      expect(root.hasAttribute('data-theme')).toBe(false);
    });

    it("takes the page's data-theme where there is no system to ask", () => {
      win.matchMedia = undefined;
      root.setAttribute('data-theme', 'dark');
      expect(TestBed.inject(NaifThemeService).choice()).toBe('dark');
    });

    it('still lets a stored choice win', () => {
      localStorage.setItem(NAIF_THEME_KEY, 'dark');
      root.setAttribute('data-theme', 'light');
      expect(TestBed.inject(NaifThemeService).choice()).toBe('dark');
    });
  });

  it('reads a stored choice', () => {
    localStorage.setItem(NAIF_THEME_KEY, 'light');
    expect(TestBed.inject(NaifThemeService).choice()).toBe('light');
  });

  it("takes UIStruct's stored theme and palette once, and keeps them for the way back (K-72, K-75)", () => {
    localStorage.setItem('strct-theme', 'dark');
    localStorage.setItem('strct-palette', 'sage');
    const theme = TestBed.inject(NaifThemeService);
    expect(theme.choice()).toBe('dark');
    expect(theme.palette()).toBe('sage');
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBe('dark');
    expect(localStorage.getItem(NAIF_PALETTE_KEY)).toBe('sage');
    expect(localStorage.getItem('strct-theme'), 'copied, and left for the way back').toBe('dark');
    expect(localStorage.getItem('strct-palette')).toBe('sage');
    theme.setMode('light');
    theme.setPalette('ember');
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBe('light');
    expect(localStorage.getItem('strct-theme'), 'Naif writes only its own key').toBe('dark');
    expect(localStorage.getItem('strct-palette')).toBe('sage');
  });

  it("writes the theme and palette under UIStruct's keys too, in UIStruct's words, while the way back is open (K-75)", () => {
    let open = true;
    TestBed.configureTestingModule({ providers: [provideNaifUiStructWriteBack(() => open)] });
    localStorage.setItem('strct-palette', 'sage');
    const theme = TestBed.inject(NaifThemeService);
    theme.setMode('light');
    expect(localStorage.getItem('strct-theme')).toBe('light');
    theme.setMode('system');
    expect(localStorage.getItem('strct-theme'), 'UIStruct follows the system with no key').toBeNull();
    theme.setPalette('ember');
    expect(localStorage.getItem('strct-palette')).toBe('ember');
    theme.setPalette('naif');
    expect(localStorage.getItem('strct-palette'), 'not a palette UIStruct has').toBe('ember');
    open = false;
    theme.setMode('dark');
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBe('dark');
    expect(localStorage.getItem('strct-theme'), 'closed: left as last written').toBeNull();
  });

  it('writes nothing of UIStruct when the application turns it off', () => {
    TestBed.configureTestingModule({ providers: [provideNaifUiStructWriteBack(false)] });
    TestBed.inject(NaifThemeService).setMode('dark');
    expect(localStorage.getItem('strct-theme')).toBeNull();
  });

  it("leaves a UIStruct value it does not know, and Naif's own wins", () => {
    localStorage.setItem('strct-theme', 'purple');
    localStorage.setItem('naif-palette', 'ember');
    localStorage.setItem('strct-palette', 'sage');
    const theme = TestBed.inject(NaifThemeService);
    expect(theme.palette()).toBe('ember');
    expect(localStorage.getItem('strct-theme')).toBe('purple');
    expect(localStorage.getItem(NAIF_THEME_KEY)).toBeNull();
  });

  it("lists UIStruct's palettes and keeps the one chosen, changing nothing on screen", () => {
    const theme = TestBed.inject(NaifThemeService);
    expect(theme.palettes.map((p) => p.id)).toEqual(['arctic', 'ember', 'sage', 'naif']);
    expect(theme.palette()).toBe('naif');
    theme.setPalette('ember');
    expect(theme.palette()).toBe('ember');
    expect(localStorage.getItem(NAIF_PALETTE_KEY)).toBe('ember');
    expect(root.hasAttribute('data-palette'), 'one look: no palette attribute').toBe(false);
  });
});

describe('NaifThemeSwitcher', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('is a named group of the sun and the moon that sets the theme', () => {
    const fixture = TestBed.createComponent(NaifThemeSwitcher);
    fixture.componentRef.setInput('lightLabel', 'Açık');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const group = el.querySelector('naif-segmented')!;
    expect(group.getAttribute('aria-label')).toBe('Theme');
    const radios = [...el.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios.length).toBe(2);
    expect(el.textContent).toContain('Açık');
    radios[1].click();
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(TestBed.inject(NaifThemeService).isDark()).toBe(true);
  });
});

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
