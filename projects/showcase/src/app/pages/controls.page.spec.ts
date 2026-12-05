import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ControlsPage } from './controls.page';

describe('the controls chapter', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ControlsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  /** A region's name: its label, or the words of what labels it. */
  const nameOf = (el: Element) => {
    const by = el.getAttribute('aria-labelledby');
    const text = by
      ? by
          .split(' ')
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
      : (el.getAttribute('aria-label') ?? '');
    return text.replace(/\s+/g, ' ').trim();
  };

  // The whole chapter renders here; on a busy machine that takes longer
  // than the default 15 s.
  it('names every scroll region, each one apart (the künye of each component)', () => {
    const page = render();
    document.body.append(page);
    try {
      const regions = [...page.querySelectorAll('[role="region"]')];
      const names = regions.map(nameOf);
      expect(names.every(Boolean), 'every region is named').toBe(true);
      expect(new Set(names).size, `no two alike: ${names.join(' | ')}`).toBe(names.length);
      expect(names).toContain('Künye · API · NaifButton');
      expect(names).toContain('Künye · API · NaifSegmented');
    } finally {
      page.remove();
    }
  }, 60_000);

  it('sets the wide figures in their own scroll regions, which the keyboard reaches (WCAG 1.4.10)', () => {
    const page = render();
    const matrix = page.querySelector('#button .matrix')!;
    const matrixRegion = matrix.closest('[role="region"]')!;
    expect(matrixRegion, 'the button matrix scrolls on its own').not.toBeNull();
    expect(matrixRegion.getAttribute('tabindex')).toBe('0');
    expect(matrixRegion.getAttribute('aria-label')).toBe('Buton durumları');
    const table = page.querySelector('#badge table')!;
    const tableRegion = table.closest('[role="region"]')!;
    expect(tableRegion, 'the status table scrolls on its own').not.toBeNull();
    expect(tableRegion.getAttribute('tabindex')).toBe('0');
    expect(tableRegion.getAttribute('aria-label')).toBe('Nesne durumları');
  });
});
