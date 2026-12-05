import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifPagination } from './pagination';

@Component({
  imports: [NaifPagination],
  template: `<naif-pagination
    [total]="total()"
    [pageSize]="size()"
    [(page)]="page"
    [pageLabel]="pageLabel()"
  />`,
})
class Host {
  total = signal(248);
  size = signal(10);
  page = signal(6);
  pageLabel = signal('');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const pager = el.querySelector('naif-pagination') as HTMLElement;
  const pages = () =>
    [...pager.querySelectorAll<HTMLButtonElement>('.naif-pagination__page')].map((b) =>
      b.textContent?.trim(),
    );
  const steps = () => pager.querySelectorAll<HTMLButtonElement>('.naif-pagination__step');
  return { fixture, el, pager, pages, steps, host: fixture.componentInstance };
}

describe('NaifPagination', () => {
  it('is a named navigation landmark', () => {
    const { pager } = setup();
    expect(pager.getAttribute('role')).toBe('navigation');
    expect(pager.getAttribute('aria-label')).toBe('Pagination');
  });

  it('takes its name from ariaLabel, the aria-label attribute, or UIStruct’s regionLabel', () => {
    @Component({
      imports: [NaifPagination],
      template: `
        <naif-pagination id="a" [total]="20" ariaLabel="Hosts pages" regionLabel="Pages" />
        <naif-pagination id="b" [total]="20" aria-label="VM pages" regionLabel="Pages" />
        <naif-pagination id="c" [total]="20" regionLabel="Volume pages" />
      `,
    })
    class Named {}
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#a')!.getAttribute('aria-label')).toBe('Hosts pages');
    expect(el.querySelector('#b')!.getAttribute('aria-label')).toBe('VM pages');
    expect(el.querySelector('#c')!.getAttribute('aria-label')).toBe('Volume pages');
  });

  it('shows the ends, the current page’s neighbours and gaps between', () => {
    const { pager, pages } = setup();
    expect(pages()).toEqual(['1', '5', '6', '7', '25']);
    expect(pager.querySelectorAll('.naif-pagination__gap').length).toBe(2);
    expect(pager.querySelector('.naif-pagination__gap')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('marks the current page and names every page', () => {
    const { pager } = setup();
    const current = pager.querySelector('[aria-current="page"]') as HTMLElement;
    expect(current.textContent?.trim()).toBe('6');
    expect(current.classList).toContain('naif-pagination__page--current');
    expect(current.getAttribute('aria-label')).toBe('Page 6');
  });

  it('lists every page when there are seven or fewer', () => {
    const { fixture, host, pages, pager } = setup();
    host.total.set(64);
    host.page.set(3);
    fixture.detectChanges();
    expect(pages()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(pager.querySelector('.naif-pagination__gap')).toBeNull();
  });

  it('moves with the steps and the pages, two-way', () => {
    const { fixture, host, steps, pager } = setup();
    steps()[1].click();
    fixture.detectChanges();
    expect(host.page()).toBe(7);
    steps()[0].click();
    fixture.detectChanges();
    expect(host.page()).toBe(6);
    const last = [...pager.querySelectorAll<HTMLButtonElement>('.naif-pagination__page')].at(-1)!;
    last.click();
    fixture.detectChanges();
    expect(host.page()).toBe(25);
  });

  it('keeps the ends on screen, unavailable, saying why — not disabled', () => {
    const { fixture, host, steps } = setup();
    host.page.set(1);
    fixture.detectChanges();
    const prev = steps()[0];
    expect(prev.hasAttribute('disabled')).toBe(false);
    expect(prev.getAttribute('aria-disabled')).toBe('true');
    expect(prev.getAttribute('aria-label')).toBe('Previous page');
    prev.click();
    fixture.detectChanges();
    expect(host.page()).toBe(1);
    host.page.set(25);
    fixture.detectChanges();
    expect(steps()[1].getAttribute('aria-disabled')).toBe('true');
    expect(steps()[0].hasAttribute('aria-disabled')).toBe(false);
  });

  it('pulls the page back into range when the count shrinks', () => {
    const { fixture, host } = setup();
    host.total.set(30);
    fixture.detectChanges();
    expect(host.page()).toBe(3);
  });

  it('takes the page’s name from pageLabel', () => {
    const { fixture, host, pager } = setup();
    host.pageLabel.set('Sayfa');
    fixture.detectChanges();
    expect(pager.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe(
      'Sayfa 6',
    );
  });
});
