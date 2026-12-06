import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifFilterBar, type NaifFilterChip } from './filter-bar';

@Component({
  imports: [NaifFilterBar],
  template: `<naif-filter-bar
    placeholder="Search hosts"
    [(query)]="query"
    [filters]="filters()"
    [count]="count()"
    (search)="searched.set($event)"
    (removed)="drop($event)"
    (cleared)="cleared.set(cleared() + 1)"
    ><button class="mine" type="button">More</button></naif-filter-bar
  >`,
})
class Host {
  query = signal('');
  filters = signal<NaifFilterChip[]>([
    { id: 'state', label: 'state: running' },
    { id: 'host', label: 'host: N02' },
  ]);
  count = signal<number | null>(1240);
  searched = signal<string | null>(null);
  cleared = signal(0);
  drop(chip: NaifFilterChip) {
    this.filters.update((list) => list.filter((c) => c.id !== chip.id));
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const bar = el.querySelector('naif-filter-bar') as HTMLElement;
  const input = bar.querySelector('input[type="search"]') as HTMLInputElement;
  return { fixture, el, bar, input, host: fixture.componentInstance };
}

describe('NaifFilterBar', () => {
  it('searches in a named native search field, two-way', () => {
    const { fixture, input, host } = setup();
    expect(input.placeholder).toBe('Search hosts');
    expect(input.getAttribute('role'), 'said outright, as UIStruct’s is (K-69)').toBe('searchbox');
    expect(input.labels?.[0]?.textContent?.trim()).toBe('Search hosts');
    input.value = 'n02';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.query()).toBe('n02');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(host.searched()).toBe('n02');
    // The field's native search event does not reach the output's listener.
    host.searched.set(null);
    input.dispatchEvent(new Event('search', { bubbles: true }));
    expect(host.searched()).toBeNull();
  });

  it('shows each filter as a tag whose remove button names it', () => {
    const { bar } = setup();
    const tags = bar.querySelectorAll('naif-tag');
    expect(tags.length).toBe(2);
    const remove = tags[0].querySelector('.naif-tag__remove') as HTMLButtonElement;
    expect(remove.getAttribute('aria-label')).toBe('Remove filter state: running');
  });

  it('gives a removed tag’s focus to the next remove button, then to the search', async () => {
    const { fixture, bar, host, input } = setup();
    (bar.querySelector('.naif-tag__remove') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.filters().map((f) => f.id)).toEqual(['host']);
    const next = bar.querySelector('.naif-tag__remove') as HTMLButtonElement;
    expect(document.activeElement).toBe(next);
    next.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.filters()).toEqual([]);
    expect(document.activeElement).toBe(input);
  });

  it('offers "Clear filters" only while there are filters', () => {
    const { fixture, bar, host } = setup();
    const clear = [...bar.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Clear filters',
    )!;
    clear.click();
    expect(host.cleared()).toBe(1);
    host.filters.set([]);
    fixture.detectChanges();
    expect(
      [...bar.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Clear filters'),
    ).toBe(false);
  });

  it('says the count politely, through Intl, and not at all when it is null', () => {
    const { fixture, bar, host } = setup();
    const count = bar.querySelector('.naif-filter-bar__count') as HTMLElement;
    expect(count.getAttribute('aria-live')).toBe('polite');
    expect(count.textContent?.trim()).toBe(
      `${new Intl.NumberFormat('en-US').format(1240)} results`,
    );
    host.count.set(null);
    fixture.detectChanges();
    expect(bar.querySelector('.naif-filter-bar__count')).toBeNull();
  });

  it('keeps the page’s own controls after the filters', () => {
    const { bar } = setup();
    const mine = bar.querySelector('button.mine') as HTMLElement;
    const lastTag = [...bar.querySelectorAll('naif-tag')].at(-1)!;
    expect(lastTag.compareDocumentPosition(mine) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
