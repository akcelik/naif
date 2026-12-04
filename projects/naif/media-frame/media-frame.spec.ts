import { TestBed } from '@angular/core/testing';
import { NaifMediaFrame } from './media-frame';

function build(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifMediaFrame);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('NaifMediaFrame', () => {
  it('keeps its ratio and shows the picture by default', () => {
    const { el } = build();
    expect(el.style.aspectRatio).toBe('4 / 3');
    expect(el.getAttribute('data-state')).toBe('content');
    expect(el.querySelector('.naif-media-frame__placeholder')).toBeNull();
    expect(build({ ratio: '16 / 9' }).el.style.aspectRatio).toBe('16 / 9');
  });

  it('says why there is no picture, in its own space', () => {
    const { el } = build({ state: 'off', message: 'The VM is off' });
    const placeholder = el.querySelector('.naif-media-frame__placeholder')!;
    expect(placeholder.querySelector('naif-icon')).toBeTruthy();
    expect(placeholder.querySelector('.naif-media-frame__msg')?.textContent).toBe('The VM is off');
    expect(el.getAttribute('data-state')).toBe('off');
  });

  it('runs the loading line while loading, and takes an icon given', () => {
    const loading = build({ state: 'loading', message: 'Connecting to the console' }).el;
    const line = loading.querySelector('naif-loading-line') as HTMLElement;
    expect(line).toBeTruthy();
    expect(line.hidden, 'at once, not after the delay').toBe(false);
    expect(loading.querySelector('naif-icon')).toBeNull();
    const { el } = build({ state: 'error', icon: 'lock', message: 'No permission' });
    expect(el.querySelector('naif-icon')).toBeTruthy();
    expect(el.querySelector('naif-loading-line')).toBeNull();
  });

  it('is one button when interactive, named by its message', () => {
    const { fixture, el } = build({ interactive: true, state: 'off', message: 'The VM is off' });
    const hit = el.querySelector('button.naif-media-frame__hit') as HTMLButtonElement;
    expect(hit.getAttribute('aria-label')).toBe('The VM is off');
    let n = 0;
    fixture.componentInstance.activated.subscribe(() => n++);
    hit.click();
    expect(n).toBe(1);
    expect(build().el.querySelector('.naif-media-frame__hit')).toBeNull();
    const named = build({ interactive: true, activateLabel: 'Open the console of web-03' }).el;
    expect(named.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Open the console of web-03',
    );
  });

  it('covers by default and contains on request', () => {
    expect(build().el.classList).not.toContain('naif-media-frame--contain');
    expect(build({ fit: 'contain' }).el.classList).toContain('naif-media-frame--contain');
  });
});
