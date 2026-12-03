import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifToastOutlet, NaifToasts } from './toast';

/** An app that places its own stacks (in its shell), while it wants them. */
@Component({
  imports: [NaifToastOutlet],
  template: `@if (first()) {
      <div class="first"><naif-toast-outlet /></div>
    }
    @if (second()) {
      <div class="second"><naif-toast-outlet /></div>
    }`,
})
class Placed {
  first = signal(true);
  second = signal(false);
}

describe('NaifToasts', () => {
  let toasts: NaifToasts;

  beforeEach(() => {
    vi.useFakeTimers();
    toasts = TestBed.inject(NaifToasts);
  });

  afterEach(() => {
    toasts.clear();
    vi.useRealTimers();
  });

  const render = () => TestBed.tick();
  const outlet = () => document.querySelector('naif-toast-outlet') as HTMLElement;
  const shown = () => Array.from(document.querySelectorAll<HTMLElement>('naif-toast'));
  const titles = () => shown().map((t) => t.querySelector('.naif-toast__title')?.textContent);
  const wait = (ms: number) => {
    vi.advanceTimersByTime(ms);
    render();
  };

  it('makes its outlet in the body on first use, hidden while empty', () => {
    expect(outlet(), 'nothing before').toBeNull();
    const t = toasts.show({ tone: 'ok', title: 'Storage rescan completed' });
    render();
    expect(outlet().parentElement).toBe(document.body);
    expect(outlet().hidden, 'shown with a toast (fixed, no Popover API in jsdom)').toBe(false);
    t.close();
    render();
    expect(outlet().hidden, 'hidden again').toBe(true);
  });

  it('shows each toast once: a placed stack takes over from the body’s, and gives it back', async () => {
    const stacks = () => Array.from(document.querySelectorAll<HTMLElement>('naif-toast-outlet'));
    const holder = () => stacks().find((s) => s.querySelector('naif-toast'))?.parentElement;
    toasts.show({ tone: 'critical', title: 'Before the shell' });
    render();
    expect(holder(), 'made in the body on first use').toBe(document.body);

    const fixture = TestBed.createComponent(Placed);
    fixture.detectChanges();
    render();
    expect(stacks().length, 'the body’s stack went').toBe(1);
    expect(holder()?.className).toBe('first');
    expect(titles(), 'shown once').toEqual(['Before the shell']);

    fixture.componentInstance.second.set(true);
    fixture.detectChanges();
    render();
    expect(stacks().length).toBe(2);
    expect(holder()?.className, 'the one placed last shows them').toBe('second');
    expect(titles(), 'still once').toEqual(['Before the shell']);

    fixture.componentInstance.second.set(false);
    fixture.detectChanges();
    render();
    expect(holder()?.className, 'the one placed before shows them again').toBe('first');

    fixture.componentInstance.first.set(false);
    fixture.detectChanges();
    await Promise.resolve();
    render();
    expect(holder(), 'a toast on screen is never lost: back in the body').toBe(document.body);
    expect(titles()).toEqual(['Before the shell']);
    fixture.destroy();
  });

  it('draws the dot, the title, the meta with the object in mono, and a named ×', () => {
    toasts.show({
      tone: 'ok',
      title: 'Storage rescan completed',
      object: 'DC2.TnD.VG.01',
      meta: '4.1 s',
    });
    render();
    const [toast] = shown();
    expect(toast.classList).toContain('naif-layer');
    expect(toast.querySelector('.naif-toast__dot')).toBeTruthy();
    expect(toast.querySelector('.naif-toast__object')?.textContent).toBe('DC2.TnD.VG.01');
    expect(toast.querySelector('.naif-toast__meta')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'DC2.TnD.VG.01 · 4.1 s',
    );
    const close = toast.querySelector('button[aria-label="Dismiss"]') as HTMLButtonElement;
    expect(close).toBeTruthy();
    close.click();
    render();
    expect(shown().length, 'closed by its ×').toBe(0);
  });

  it('is a polite status; a critical one is an alert', () => {
    toasts.show({ tone: 'ok', title: 'Done' });
    toasts.show({ tone: 'critical', title: 'Remediation failed' });
    render();
    const [critical, ok] = shown();
    expect(ok.getAttribute('role')).toBe('status');
    expect(critical.getAttribute('role')).toBe('alert');
  });

  it('keeps ok and info 6 s, watch 10 s, critical until closed', () => {
    toasts.show({ tone: 'ok', title: 'ok' });
    toasts.show({ tone: 'info', title: 'info' });
    toasts.show({ tone: 'watch', title: 'watch' });
    render();
    wait(5999);
    expect(titles(), 'all three before 6 s').toEqual(['watch', 'info', 'ok']);
    wait(1);
    expect(titles(), 'ok and info gone at 6 s').toEqual(['watch']);
    wait(3999);
    expect(titles()).toEqual(['watch']);
    wait(1);
    expect(titles(), 'watch gone at 10 s').toEqual([]);

    toasts.show({ tone: 'critical', title: 'critical' });
    render();
    wait(10 * 60_000);
    expect(titles(), 'critical stays').toEqual(['critical']);
  });

  it('holds its time while the pointer is over it', () => {
    toasts.show({ tone: 'ok', title: 'ok' });
    render();
    wait(3000);
    const [toast] = shown();
    toast.dispatchEvent(new MouseEvent('mouseenter'));
    wait(60_000);
    expect(shown().length, 'held').toBe(1);
    toast.dispatchEvent(new MouseEvent('mouseleave'));
    wait(2999);
    expect(shown().length, 'the rest of its time').toBe(1);
    wait(1);
    expect(shown().length).toBe(0);
  });

  it('holds its time while focus is in it, until focus leaves the toast', () => {
    toasts.show({ tone: 'ok', title: 'ok' });
    render();
    const [toast] = shown();
    const close = toast.querySelector('button') as HTMLButtonElement;
    const inside = toast.querySelector('.naif-toast__text') as HTMLElement;
    close.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    wait(10_000);
    expect(shown().length, 'held by focus').toBe(1);
    close.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }));
    wait(10_000);
    expect(shown().length, 'still held: focus only moved inside').toBe(1);
    close.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    wait(6000);
    expect(shown().length, 'released').toBe(0);
  });

  it('a held toast pushed behind "+N more" lets go: its time goes on (K-13)', () => {
    toasts.show({ tone: 'ok', title: 'Rescan done' });
    render();
    const [held] = shown();
    held.dispatchEvent(new MouseEvent('mouseenter'));
    const jobs = [1, 2, 3].map((n) => toasts.show({ tone: 'critical', title: `Job ${n} failed` }));
    render();
    expect(titles(), 'pushed off the stack').not.toContain('Rescan done');
    wait(6000);
    for (const job of jobs) job.close();
    render();
    expect(titles(), 'its time ran out while it was behind').toEqual([]);
  });

  it('a toast holding the focus, pushed off the stack, hands the focus to the newest', () => {
    toasts.show({ tone: 'ok', title: 'Rescan done' });
    render();
    const close = shown()[0].querySelector('button') as HTMLButtonElement;
    close.focus();
    for (const n of [1, 2, 3]) toasts.show({ tone: 'critical', title: `Job ${n} failed` });
    render();
    expect(document.activeElement, 'not <body>').not.toBe(document.body);
    expect(shown()[0].contains(document.activeElement)).toBe(true);
  });

  it('never times out while it offers an action: closed or acted on only (WCAG 2.2.1)', () => {
    const view = toasts.show({
      tone: 'ok',
      title: 'Storage rescan completed',
      action: { label: 'View', run: () => undefined },
    });
    toasts.show({
      tone: 'watch',
      title: 'Checkpoint kept',
      action: [
        { label: 'Retry', run: () => undefined },
        { label: 'Details', run: () => undefined },
      ],
    });
    toasts.show({ tone: 'ok', title: 'Done' });
    render();
    wait(10 * 60_000);
    expect(titles(), 'the plain one went after 6 s; the two with actions stay').toEqual([
      'Checkpoint kept',
      'Storage rescan completed',
    ]);
    view.update({ action: undefined });
    render();
    wait(6000);
    expect(titles(), 'without its action it keeps its tone’s time again').toEqual([
      'Checkpoint kept',
    ]);
  });

  it('shows three, newest on top, and a "+N more" row', () => {
    for (const n of [1, 2, 3, 4, 5]) toasts.show({ tone: 'critical', title: `Job ${n} failed` });
    render();
    expect(titles()).toEqual(['Job 5 failed', 'Job 4 failed', 'Job 3 failed']);
    const more = outlet().querySelector('.naif-toasts__more');
    expect(more?.textContent?.trim()).toBe('+2 more');
    expect(more?.querySelector('button'), 'words without an overflow handler').toBeNull();
  });

  it('makes the row a button that calls the overflow handler', () => {
    const overflow = vi.fn();
    toasts.configure({ overflow });
    for (const n of [1, 2, 3, 4]) toasts.show({ tone: 'critical', title: `Job ${n} failed` });
    render();
    const button = outlet().querySelector('.naif-toasts__more button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('+1 more');
    button.click();
    expect(overflow).toHaveBeenCalledTimes(1);
  });

  it('turns a running job into its result in the same toast', () => {
    const job = toasts.show({
      tone: 'info',
      title: 'Live migration · 64%',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 64,
    });
    render();
    const [toast] = shown();
    expect(toast.getAttribute('aria-busy'), 'percentages are not read out').toBe('true');
    const line = toast.querySelector('.naif-toast__line') as HTMLElement;
    expect(line.style.width).toBe('64%');
    expect(line.getAttribute('role')).toBe('progressbar');
    expect(line.getAttribute('aria-valuenow')).toBe('64');

    wait(60_000);
    expect(shown().length, 'a running job does not time out').toBe(1);

    job.update({
      tone: 'ok',
      title: 'Live migration completed',
      meta: '2 m 14 s',
      progress: undefined,
    });
    render();
    expect(shown().length, 'no new toast').toBe(1);
    expect(shown()[0], 'the same toast').toBe(toast);
    expect(toast.getAttribute('aria-busy')).toBeNull();
    expect(toast.querySelector('.naif-toast__line')).toBeNull();
    expect(titles()).toEqual(['Live migration completed']);
    wait(6000);
    expect(shown().length, 'the result times out as ok').toBe(0);
  });

  it('draws an unknown share as a drifting line', () => {
    toasts.show({ tone: 'info', title: 'Rescanning', progress: 'indeterminate' });
    render();
    const line = shown()[0].querySelector('.naif-toast__line') as HTMLElement;
    expect(line.classList).toContain('naif-toast__line--indeterminate');
    expect(line.hasAttribute('aria-valuenow')).toBe(false);
  });

  it('runs one action as a quiet button, and closes after it', () => {
    const run = vi.fn();
    const ref = toasts.show({ tone: 'ok', title: 'Done', action: { label: 'View', run } });
    render();
    const view = shown()[0].querySelector('.naif-toast__button') as HTMLButtonElement;
    expect(view.textContent?.trim()).toBe('View');
    expect(view.classList).toContain('naif-button--quiet');
    view.click();
    render();
    expect(run).toHaveBeenCalledWith(ref);
    expect(shown().length).toBe(0);
  });

  it('sets several actions in a row: the first on a plate, the rest quiet', () => {
    const retry = vi.fn();
    toasts.show({
      tone: 'critical',
      title: 'Remediation failed',
      action: [
        { label: 'Retry', run: retry, keepOpen: true },
        { label: 'Details', run: () => undefined },
      ],
    });
    render();
    const [first, second] = Array.from(
      shown()[0].querySelectorAll<HTMLButtonElement>('.naif-toast__actions button'),
    );
    expect(first.textContent?.trim()).toBe('Retry');
    expect(first.className).not.toMatch(/--quiet/);
    expect(second.classList).toContain('naif-button--quiet');
    first.click();
    render();
    expect(retry).toHaveBeenCalled();
    expect(shown().length, 'keepOpen').toBe(1);
  });
});
