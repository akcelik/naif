import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifLogLine, NaifLogViewer, parseAnsi } from './log-viewer';

@Component({
  imports: [NaifLogViewer],
  template: `<naif-log-viewer
    [lines]="lines()"
    [(follow)]="follow"
    [(wrapMode)]="wrap"
    [live]="live()"
    [height]="200"
  />`,
})
class HostComponent {
  lines = signal<(string | NaifLogLine)[]>([]);
  follow = signal(true);
  wrap = signal(false);
  live = signal(true);
}

function setup(lines: (string | NaifLogLine)[]) {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.lines.set(lines);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

const button = (el: HTMLElement, word: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.includes(word))!;

/** Focus as the keyboard gives it: jsdom's :focus-visible reads the last key. */
const tabTo = (el: HTMLElement) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

describe('parseAnsi', () => {
  it('passes plain text through as a single default segment', () => {
    expect(parseAnsi('hello [INFO] world')).toEqual([{ text: 'hello [INFO] world', cls: 'c37' }]);
  });

  it('splits SGR-coloured text into class-tagged segments and resets on 0', () => {
    const segs = parseAnsi('ok \u001b[31mFAIL\u001b[0m done');
    expect(segs.map((s) => s.text)).toEqual(['ok ', 'FAIL', ' done']);
    expect(segs[1].cls).toBe('c31');
    expect(segs[2].cls).toBe('c37');
  });

  it('stacks bold with colour and lets a new colour replace the old', () => {
    const segs = parseAnsi('\u001b[1;32mup\u001b[33mwarn\u001b[0m');
    expect(segs[0].cls.split(' naif-log-viewer__seg-').sort()).toEqual(['b', 'c32']);
    expect(segs[1].cls).toContain('c33');
    expect(segs[1].cls).not.toContain('c32');
  });

  it('strips non-SGR CSI sequences (erase in line, cursor moves)', () => {
    const segs = parseAnsi('\u001b[2K\r\u001b[1Aok \u001b[31mFAIL\u001b[0m\u001b[K');
    expect(segs.map((s) => s.text)).toEqual(['\rok ', 'FAIL']);
    expect(segs[1].cls).toBe('c31');
  });
});

describe('NaifLogViewer', () => {
  it('windows: 10k lines draw only the lines in view', () => {
    const { el } = setup(Array.from({ length: 10_000 }, (_, i) => `line ${i}`));
    expect(el.querySelectorAll('.naif-log-viewer__line').length).toBeLessThan(60);
    expect(el.querySelector('.naif-log-viewer__count')?.textContent).toBe('10,000 lines');
    const spacer = el.querySelector<HTMLElement>('.naif-log-viewer__spacer')!;
    expect(parseInt(spacer.style.height)).toBe(10_000 * 20);
  });

  it('draws a line number, not writes it', () => {
    const { el } = setup(['first', 'second']);
    const lines = el.querySelectorAll('.naif-log-viewer__line');
    expect(lines[1].getAttribute('data-n')).toBe('2');
    expect(lines[1].textContent!.trim()).toBe('second');
  });

  it('tints by explicit level and auto-detects tokens on plain strings', () => {
    const { el } = setup([
      { text: 'disk failure', level: 'error' },
      'WARN something odd',
      'plain line',
    ]);
    expect(el.querySelector('.naif-log-viewer__line--error')?.textContent).toContain(
      'disk failure',
    );
    expect(el.querySelector('.naif-log-viewer__line--warn')?.textContent).toContain('WARN');
    expect(el.querySelectorAll('.naif-log-viewer__line--none').length).toBe(1);
  });

  it('never reads a line as markup', () => {
    const { el } = setup(['<b>bold</b> \u001b[31m<img src=x>\u001b[0m']);
    expect(el.querySelector('.naif-log-viewer__text b, .naif-log-viewer__text img')).toBeNull();
    expect(el.querySelector('.naif-log-viewer__text')?.textContent).toBe('<b>bold</b> <img src=x>');
  });

  it('is a named log region with a focusable scroll area', () => {
    const { el } = setup(['a']);
    const region = el.querySelector('.naif-log-viewer__scroll')!;
    expect(region.getAttribute('role')).toBe('log');
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.getAttribute('aria-label')).toBe('Logs');
    expect(region.getAttribute('dir')).toBe('ltr');
  });

  it('takes its title, and its empty sentence by either name (emptyText wins)', () => {
    const fixture = TestBed.createComponent(NaifLogViewer);
    fixture.componentRef.setInput('title', 'naif-agent · HV-DC2-N04');
    fixture.componentRef.setInput('emptyLabel', 'Nothing logged yet');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.naif-log-viewer__scroll')!.getAttribute('aria-label')).toBe(
      'naif-agent · HV-DC2-N04',
    );
    expect(el.hasAttribute('title'), 'no native tooltip').toBe(false);
    expect(el.textContent).toContain('Nothing logged yet');
    fixture.componentRef.setInput('emptyText', 'No lines from the agent');
    fixture.detectChanges();
    expect(el.textContent).toContain('No lines from the agent');
    expect(el.textContent).not.toContain('Nothing logged yet');
  });

  it('an empty emptyLabel or wrapLimitNote says nothing, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifLogViewer);
    fixture.componentRef.setInput('emptyLabel', '');
    fixture.componentRef.setInput('wrapLimitNote', '');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-empty-state')).toBeNull();
    expect(fixture.componentInstance['wrapNote']()).toBe('');
    fixture.componentRef.setInput('emptyText', 'No lines');
    fixture.detectChanges();
    expect(el.querySelector('naif-empty-state')?.textContent, 'emptyText wins').toContain(
      'No lines',
    );
  });

  it('follow toggle reflects and flips the two-way model', () => {
    const { fixture, host, el } = setup(['a', 'b']);
    const btn = button(el, 'Follow');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    btn.click();
    fixture.detectChanges();
    expect(host.follow()).toBe(false);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });

  it('wrap toggle switches the window into soft-wrap mode', () => {
    const { fixture, el } = setup(['x'.repeat(500)]);
    expect(el.querySelector('.naif-log-viewer__window--wrap')).toBeNull();
    button(el, 'Wrap').click();
    fixture.detectChanges();
    expect(el.querySelector('.naif-log-viewer__window--wrap')).toBeTruthy();
    expect(button(el, 'Wrap').getAttribute('aria-pressed')).toBe('true');
  });

  it('wrap mode disables windowing and draws every line', () => {
    const { fixture, host, el } = setup(
      Array.from({ length: 500 }, (_, i) => `line ${i} ` + 'x'.repeat(300)),
    );
    host.wrap.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.naif-log-viewer__window--wrap')).toBeTruthy();
    expect(el.querySelectorAll('.naif-log-viewer__line').length).toBe(500);
    const spacer = el.querySelector<HTMLElement>('.naif-log-viewer__spacer')!;
    expect(spacer.style.height).toBe('');
    const win = el.querySelector<HTMLElement>('.naif-log-viewer__window')!;
    expect(win.style.transform).toBe('translateY(0px)');
  });

  it('wrap mode past the line cap falls back to windowed lines, and says why in a tooltip', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, el } = setup(Array.from({ length: 10_001 }, (_, i) => `line ${i}`));
      host.wrap.set(true);
      fixture.detectChanges();
      expect(el.querySelector('.naif-log-viewer__window--wrap')).toBeNull();
      expect(el.querySelectorAll('.naif-log-viewer__line').length).toBeLessThan(60);
      const spacer = el.querySelector<HTMLElement>('.naif-log-viewer__spacer')!;
      expect(parseInt(spacer.style.height)).toBe(10_001 * 20);
      const wrap = button(el, 'Wrap');
      expect(wrap.hasAttribute('title')).toBe(false);
      tabTo(wrap);
      vi.advanceTimersByTime(400);
      expect(TestBed.inject(NaifTooltips).element!.textContent).toContain('wrapping disabled');
      wrap.blur();
    } finally {
      vi.useRealTimers();
    }
  });

  it('exposes aria-live="off" only when live is false', () => {
    const { fixture, host, el } = setup(['a']);
    const region = el.querySelector('.naif-log-viewer__scroll')!;
    expect(region.getAttribute('aria-live')).toBeNull();
    host.live.set(false);
    fixture.detectChanges();
    expect(region.getAttribute('aria-live')).toBe('off');
  });

  it('says it is empty with the state, in place of the lines', () => {
    const { el } = setup([]);
    expect(el.querySelector('naif-empty-state')?.textContent).toContain('No log lines.');
    expect(el.querySelector('.naif-log-viewer__line')).toBeNull();
    expect(el.querySelector('.naif-log-viewer__count')?.textContent).toBe('0 lines');
  });
});
