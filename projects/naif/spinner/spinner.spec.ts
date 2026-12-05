import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNaifText } from '@akcelik/naif/text';
import { NaifSpinner, NaifSpinnerSize } from './spinner';

@Component({
  imports: [NaifSpinner],
  template: `
    <naif-spinner id="bare" [size]="size()" />
    <naif-spinner id="named" label="Loading hosts" />
    <naif-spinner id="said" [caption]="caption()" label="Loading hosts" />
    <naif-spinner id="now" [delayed]="false" />
  `,
})
class Host {
  size = signal<NaifSpinnerSize>('md');
  caption = signal('Reading the inventory…');
}

describe('NaifSpinner', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup() {
    const fixture = TestBed.createComponent(Host);
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    const get = (id: string) => el.querySelector<HTMLElement>(`#${id}`)!;
    return { host: fixture.componentInstance, render, get };
  }

  it('is an indeterminate progress bar, named by its caption, its label or the words', () => {
    const { get } = setup();
    expect(get('bare').getAttribute('role')).toBe('progressbar');
    expect(get('bare').hasAttribute('aria-valuenow'), 'no value: indeterminate').toBe(false);
    expect(get('bare').getAttribute('aria-label'), 'a name by default').toBe('Loading');
    expect(get('named').getAttribute('aria-label')).toBe('Loading hosts');
    expect(get('said').getAttribute('aria-label'), 'what it says is its name').toBe(
      'Reading the inventory…',
    );
  });

  it('draws the loading line, not a ring; its own line is not a second progress bar', () => {
    const { get } = setup();
    const line = get('bare').querySelector('naif-loading-line')!;
    expect(line).toBeTruthy();
    expect(line.getAttribute('aria-hidden')).toBe('true');
    expect((line as HTMLElement).hidden, 'the spinner times it, not the line').toBe(false);
  });

  it('shows its caption on the line', () => {
    const { host, render, get } = setup();
    const said = get('said');
    expect(said.classList).toContain('naif-spinner--captioned');
    expect(said.querySelector('.naif-spinner__caption')!.textContent).toBe(
      'Reading the inventory…',
    );
    host.caption.set('');
    render();
    expect(said.classList).not.toContain('naif-spinner--captioned');
    expect(said.querySelector('.naif-spinner__caption')).toBeNull();
    expect(said.getAttribute('aria-label')).toBe('Loading hosts');
  });

  it('takes its footprint from size', () => {
    const { host, render, get } = setup();
    const bare = get('bare');
    expect(bare.classList).not.toContain('naif-spinner--sm');
    expect(bare.classList).not.toContain('naif-spinner--lg');
    host.size.set('sm');
    render();
    expect(bare.classList).toContain('naif-spinner--sm');
    host.size.set('lg');
    render();
    expect(bare.classList).toContain('naif-spinner--lg');
    expect(bare.classList).not.toContain('naif-spinner--sm');
  });

  it('keeps its place unseen for --nf-delay-loading (400 ms), then shows', () => {
    const { render, get } = setup();
    expect(get('bare').classList).toContain('naif-spinner--waiting');
    expect(get('now').classList, 'undelayed: at once').not.toContain('naif-spinner--waiting');
    vi.advanceTimersByTime(399);
    render();
    expect(get('bare').classList).toContain('naif-spinner--waiting');
    vi.advanceTimersByTime(1);
    render();
    expect(get('bare').classList).not.toContain('naif-spinner--waiting');
  });

  it('says "Loading" in the words the app gives', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideNaifText({ loading: 'Yükleniyor' })] });
    const { get } = setup();
    expect(get('bare').getAttribute('aria-label')).toBe('Yükleniyor');
  });
});
