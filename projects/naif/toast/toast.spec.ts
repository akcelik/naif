import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifAnnouncer } from '@akcelik/naif/announcer';
import { NaifDrawer } from '@akcelik/naif/drawer';
import { NaifModal } from '@akcelik/naif/modal';
import { NAIF_NOTIFICATION_HISTORY_LIMIT, NaifToastOutlet, NaifToastService } from './toast';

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

describe('NaifToastService', () => {
  let toasts: NaifToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    toasts = TestBed.inject(NaifToastService);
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
    const t = toasts.success('Storage rescan completed');
    render();
    expect(outlet().parentElement).toBe(document.body);
    expect(outlet().hidden, 'shown with a toast (fixed, no Popover API in jsdom)').toBe(false);
    toasts.dismiss(t);
    render();
    expect(outlet().hidden, 'hidden again').toBe(true);
  });

  it('shows each toast once: a placed stack takes over from the body’s, and gives it back', async () => {
    const stacks = () => Array.from(document.querySelectorAll<HTMLElement>('naif-toast-outlet'));
    const holder = () => stacks().find((s) => s.querySelector('naif-toast'))?.parentElement;
    toasts.critical('Before the shell');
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

  it('draws the dot, the title, the description with the object in mono, and a named ×', () => {
    toasts.show('Storage rescan completed', {
      type: 'success',
      object: 'DC2.TnD.VG.01',
      description: '4.1 s',
    });
    render();
    const [toast] = shown();
    expect(toast.classList).toContain('naif-layer');
    expect(toast.querySelector('.naif-toast__dot')).toBeTruthy();
    expect(toast.querySelector('.naif-toast__object')?.textContent).toBe('DC2.TnD.VG.01');
    expect(
      toast.querySelector('.naif-toast__description')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('DC2.TnD.VG.01 · 4.1 s');
    const close = toast.querySelector('button[aria-label="Dismiss"]') as HTMLButtonElement;
    expect(close).toBeTruthy();
    close.click();
    render();
    expect(shown().length, 'closed by its ×').toBe(0);
  });

  it('is read through the announcer: politely, a critical one at once; no live region of its own (K-71)', () => {
    const said = (p: string) =>
      document.querySelector(`.naif-announcer[aria-live="${p}"]`)?.textContent ?? '';
    toasts.show('Storage rescan completed', {
      type: 'success',
      object: 'DC2.TnD.VG.01',
      description: '4.1 s',
    });
    render();
    vi.advanceTimersByTime(60);
    expect(said('polite')).toBe('Storage rescan completed, DC2.TnD.VG.01, 4.1 s');
    toasts.critical('Remediation failed');
    render();
    vi.advanceTimersByTime(60);
    expect(said('assertive')).toBe('Remediation failed');
    for (const t of shown()) {
      expect(t.hasAttribute('role'), 'read once, by the announcer').toBe(false);
      expect(t.closest('[aria-live]'), 'in no live region').toBeNull();
    }
  });

  it('a running job is not read; its result is, when update() ends it (§18)', () => {
    const said = () =>
      document.querySelector('.naif-announcer[aria-live="polite"]')?.textContent ?? '';
    const id = toasts.show('Copying 3 files', { progress: 10 });
    render();
    vi.advanceTimersByTime(60);
    expect(said(), 'not while it runs').toBe('');
    toasts.update(id, { progress: 60 });
    vi.advanceTimersByTime(60);
    expect(said(), 'nor its percentages').toBe('');
    toasts.update(id, { progress: undefined, type: 'success', message: 'Copied 3 files' });
    vi.advanceTimersByTime(60);
    expect(said()).toBe('Copied 3 files');
  });

  it('keeps success and info 6 s, warning 10 s, critical until closed', () => {
    toasts.success('success');
    toasts.info('info');
    toasts.warning('warning');
    render();
    wait(5999);
    expect(titles(), 'all three before 6 s').toEqual(['warning', 'info', 'success']);
    wait(1);
    expect(titles(), 'success and info gone at 6 s').toEqual(['warning']);
    wait(3999);
    expect(titles()).toEqual(['warning']);
    wait(1);
    expect(titles(), 'warning gone at 10 s').toEqual([]);

    toasts.critical('critical');
    render();
    wait(10 * 60_000);
    expect(titles(), 'critical stays').toEqual(['critical']);
  });

  it('holds its time while the pointer is over it', () => {
    toasts.success('ok');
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
    toasts.success('ok');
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
    toasts.success('Rescan done');
    render();
    const [held] = shown();
    held.dispatchEvent(new MouseEvent('mouseenter'));
    const jobs = [1, 2, 3].map((n) => toasts.critical(`Job ${n} failed`));
    render();
    expect(titles(), 'pushed off the stack').not.toContain('Rescan done');
    wait(6000);
    for (const job of jobs) toasts.dismiss(job);
    render();
    expect(titles(), 'its time ran out while it was behind').toEqual([]);
  });

  it('a toast holding the focus, pushed off the stack, hands the focus to the newest', () => {
    toasts.success('Rescan done');
    render();
    const close = shown()[0].querySelector('button') as HTMLButtonElement;
    close.focus();
    for (const n of [1, 2, 3]) toasts.critical(`Job ${n} failed`);
    render();
    expect(document.activeElement, 'not <body>').not.toBe(document.body);
    expect(shown()[0].contains(document.activeElement)).toBe(true);
  });

  it('never times out while it offers an action: closed or acted on only (WCAG 2.2.1)', () => {
    const view = toasts.show('Storage rescan completed', {
      type: 'success',
      action: { label: 'View', run: () => undefined },
    });
    toasts.show('Checkpoint kept', {
      type: 'warning',
      action: [
        { label: 'Retry', run: () => undefined },
        { label: 'Details', run: () => undefined },
      ],
    });
    toasts.success('Done');
    render();
    wait(10 * 60_000);
    expect(titles(), 'the plain one went after 6 s; the two with actions stay').toEqual([
      'Checkpoint kept',
      'Storage rescan completed',
    ]);
    toasts.update(view, { action: undefined });
    render();
    wait(6000);
    expect(titles(), 'without its action it keeps its type’s time again').toEqual([
      'Checkpoint kept',
    ]);
  });

  it('shows three, newest on top, and a "+N more" row', () => {
    for (const n of [1, 2, 3, 4, 5]) toasts.critical(`Job ${n} failed`);
    render();
    expect(titles()).toEqual(['Job 5 failed', 'Job 4 failed', 'Job 3 failed']);
    const more = outlet().querySelector('.naif-toasts__more');
    expect(more?.textContent?.trim()).toBe('+2 more');
    expect(more?.querySelector('button'), 'words without an overflow handler').toBeNull();
  });

  it('makes the row a button that calls the overflow handler', () => {
    const overflow = vi.fn();
    toasts.configure({ overflow });
    for (const n of [1, 2, 3, 4]) toasts.critical(`Job ${n} failed`);
    render();
    const button = outlet().querySelector('.naif-toasts__more button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('+1 more');
    button.click();
    expect(overflow).toHaveBeenCalledTimes(1);
  });

  it('turns a running job into its result in the same toast', () => {
    const job = toasts.show('Live migration · 64%', {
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

    toasts.update(job, {
      type: 'success',
      message: 'Live migration completed',
      description: '2 m 14 s',
      progress: undefined,
    });
    render();
    expect(shown().length, 'no new toast').toBe(1);
    expect(shown()[0], 'the same toast').toBe(toast);
    expect(toast.getAttribute('aria-busy')).toBeNull();
    expect(toast.querySelector('.naif-toast__line')).toBeNull();
    expect(titles()).toEqual(['Live migration completed']);
    wait(6000);
    expect(shown().length, 'the result times out as a success').toBe(0);
  });

  it('draws an unknown share as a drifting line', () => {
    toasts.show('Rescanning', { progress: 'indeterminate' });
    render();
    const line = shown()[0].querySelector('.naif-toast__line') as HTMLElement;
    expect(line.classList).toContain('naif-toast__line--indeterminate');
    expect(line.hasAttribute('aria-valuenow')).toBe(false);
  });

  it('runs one action as a quiet button, and closes after it', () => {
    const run = vi.fn();
    const id = toasts.show('Done', { type: 'success', action: { label: 'View', run } });
    render();
    const view = shown()[0].querySelector('.naif-toast__button') as HTMLButtonElement;
    expect(view.textContent?.trim()).toBe('View');
    expect(view.classList).toContain('naif-button--flat');
    view.click();
    render();
    expect(run).toHaveBeenCalledWith(expect.objectContaining({ id }));
    expect(shown().length).toBe(0);
  });

  it('sets several actions in a row: the first on a plate, the rest flat', () => {
    const retry = vi.fn();
    toasts.show('Remediation failed', {
      type: 'critical',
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
    expect(first.className).not.toMatch(/--flat/);
    expect(second.classList).toContain('naif-button--flat');
    first.click();
    render();
    expect(retry).toHaveBeenCalled();
    expect(shown().length, 'keepOpen').toBe(1);
  });

  // UIStruct's StrctToastService, under the prefix swap (K-61).

  it('success, info, warning and critical draw their type and return its id', () => {
    const ids = [
      toasts.success('Backup policy applied'),
      toasts.info('Rescan queued'),
      toasts.warning('Checkpoint kept'),
      toasts.critical('Remediation failed'),
    ];
    render();
    expect(new Set(ids).size, 'one id each').toBe(4);
    const classes = shown().map((t) => [...t.classList].find((c) => c.startsWith('naif-toast--')));
    expect(classes, 'three on screen, newest on top').toEqual([
      'naif-toast--critical',
      'naif-toast--warning',
      'naif-toast--info',
    ]);
    expect(toasts.toasts().map((t) => [t.id, t.type, t.message])).toEqual([
      [ids[0], 'success', 'Backup policy applied'],
      [ids[1], 'info', 'Rescan queued'],
      [ids[2], 'warning', 'Checkpoint kept'],
      [ids[3], 'critical', 'Remediation failed'],
    ]);
  });

  it('show(message) is an info toast; a title leads, the message goes under it', () => {
    toasts.show('Rescan queued');
    toasts.show('4 hosts rescanned', { type: 'success', title: 'Storage rescan completed' });
    render();
    const [titled, plain] = shown();
    expect(plain.classList).toContain('naif-toast--info');
    expect(plain.querySelector('.naif-toast__title')?.textContent).toBe('Rescan queued');
    expect(plain.querySelector('.naif-toast__message')).toBeNull();
    expect(titled.querySelector('.naif-toast__title')?.textContent).toBe(
      'Storage rescan completed',
    );
    expect(titled.querySelector('.naif-toast__message')?.textContent).toBe('4 hosts rescanned');
  });

  it('a duration of its own: so long, and 0 until dismissed', () => {
    const quick = toasts.success('quick', 2000);
    toasts.critical('timed', 3000);
    toasts.show('kept', { type: 'success', duration: 0 });
    render();
    expect(toasts.toasts().map((t) => t.duration)).toEqual([2000, 3000, 0]);
    wait(1999);
    expect(titles()).toContain('quick');
    wait(1);
    expect(titles()).not.toContain('quick');
    wait(1000);
    expect(titles(), 'a critical one given a duration goes too').toEqual(['kept']);
    wait(10 * 60_000);
    expect(titles()).toEqual(['kept']);
    expect(quick).toBeGreaterThan(0);
  });

  it('pause stops its time until resume; dismiss closes it by id', () => {
    const id = toasts.success('ok');
    render();
    wait(2000);
    toasts.pause(id);
    wait(60_000);
    expect(shown().length, 'paused').toBe(1);
    toasts.resume(id);
    wait(3999);
    expect(shown().length, 'the rest of its time').toBe(1);
    wait(1);
    expect(shown().length).toBe(0);

    const other = toasts.critical('stays');
    render();
    toasts.dismiss(other);
    render();
    expect(shown().length).toBe(0);
    expect(toasts.toasts()).toEqual([]);
  });

  it('keeps every toast in a history, unread until marked, capped at the limit', () => {
    toasts.clearHistory();
    const a = toasts.success('first');
    toasts.show('second', { type: 'warning', title: 'Lead' });
    expect(toasts.history().map((n) => [n.id, n.type, n.title, n.message, n.read])).toEqual([
      [a, 'success', '', 'first', false],
      [a + 1, 'warning', 'Lead', 'second', false],
    ]);
    expect(toasts.unreadCount()).toBe(2);
    toasts.markRead(a);
    expect(toasts.unreadCount()).toBe(1);
    toasts.markAllRead();
    expect(toasts.unreadCount()).toBe(0);
    toasts.clear();
    expect(toasts.history().length, 'clear leaves the history').toBe(2);
    toasts.clearHistory();
    expect(toasts.history()).toEqual([]);
    for (let n = 0; n < NAIF_NOTIFICATION_HISTORY_LIMIT + 5; n++) toasts.info(`n${n}`);
    expect(toasts.history().length).toBe(NAIF_NOTIFICATION_HISTORY_LIMIT);
    expect(toasts.history()[0].message, 'only the newest').toBe('n5');
    toasts.clearHistory();
  });
});

@Component({
  imports: [NaifToastOutlet],
  template: `<naif-toast-outlet ariaLabel="Job results" closeLabel="Close result" />`,
})
class Labelled {}

@Component({
  imports: [NaifToastOutlet],
  template: `<naif-toast-outlet regionLabel="Job results" dismissLabel="Close result" />`,
})
class LabelledUi {}

describe('NaifToastOutlet', () => {
  afterEach(() => TestBed.inject(NaifToastService).clear());

  it('is a region named Notifications; ariaLabel and closeLabel name it and every ×', () => {
    const toasts = TestBed.inject(NaifToastService);
    toasts.success('Done');
    TestBed.tick();
    const made = document.querySelector('naif-toast-outlet .naif-toasts__stack')!;
    expect(made.getAttribute('role')).toBe('region');
    expect(made.getAttribute('aria-label')).toBe('Notifications');

    const fixture = TestBed.createComponent(Labelled);
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.naif-toasts__stack')!.getAttribute('aria-label')).toBe('Job results');
    expect(el.querySelector('naif-toast button[aria-label="Close result"]')).toBeTruthy();
    fixture.destroy();
  });

  it('takes UIStruct’s regionLabel and dismissLabel too', () => {
    const toasts = TestBed.inject(NaifToastService);
    const fixture = TestBed.createComponent(LabelledUi);
    fixture.detectChanges();
    toasts.success('Done');
    fixture.detectChanges();
    TestBed.tick();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.naif-toasts__stack')!.getAttribute('aria-label')).toBe('Job results');
    expect(el.querySelector('naif-toast button[aria-label="Close result"]')).toBeTruthy();
    fixture.destroy();
  });
});

/** A page with two modals, one inside the other, and a drawer. */
@Component({
  imports: [NaifModal, NaifDrawer],
  template: `@if (present()) {
      <naif-modal [(open)]="outer" title="Edit host">
        <p>Outer</p>
        <naif-modal [(open)]="inner" title="Pick a network"><p>Inner</p></naif-modal>
      </naif-modal>
    }
    <naif-drawer [(open)]="drawer" title="Details"><p>Drawer</p></naif-drawer>`,
})
class Layers {
  present = signal(true);
  outer = signal(false);
  inner = signal(false);
  drawer = signal(false);
}

describe('NaifToastOutlet over a modal layer (K-73)', () => {
  // jsdom has no showModal(); the browser's is what makes the page inert.
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  beforeEach(() => {
    proto['showModal'] = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    proto['close'] = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });
  afterEach(() => {
    TestBed.inject(NaifToastService).clear();
    TestBed.tick();
    delete proto['showModal'];
    delete proto['close'];
  });

  const stack = () => document.querySelector('naif-toast-outlet') as HTMLElement;
  // The innermost dialog that holds the words: an outer one holds them too.
  const dialogOf = (words: string) =>
    [...document.querySelectorAll('dialog')].filter((d) => d.textContent?.includes(words)).pop() ??
    null;
  const settle = async (fixture: ComponentFixture<unknown>) => {
    fixture.detectChanges();
    await fixture.whenStable();
    TestBed.tick();
  };

  it('stands inside the open modal while it holds a toast, and goes back after', async () => {
    const toasts = TestBed.inject(NaifToastService);
    const announce = vi.spyOn(TestBed.inject(NaifAnnouncer), 'announce');
    const fixture = TestBed.createComponent(Layers);
    await settle(fixture);
    toasts.success('Snapshot taken');
    TestBed.tick();
    expect(stack().parentElement).toBe(document.body);

    fixture.componentInstance.outer.set(true);
    await settle(fixture);
    const outer = dialogOf('Outer')!;
    expect(stack().parentElement, 'inside the modal, last in it').toBe(outer);
    expect(outer.lastElementChild).toBe(stack());
    expect(outer.querySelector('naif-toast button'), 'its × is in the layer').toBeTruthy();

    fixture.componentInstance.inner.set(true);
    await settle(fixture);
    expect(stack().parentElement, 'the topmost of two').toBe(dialogOf('Inner'));
    fixture.componentInstance.inner.set(false);
    await settle(fixture);
    expect(stack().parentElement, 'back in the outer one').toBe(outer);

    fixture.componentInstance.outer.set(false);
    await settle(fixture);
    expect(stack().parentElement, 'home').toBe(document.body);
    expect(stack().isConnected).toBe(true);
    expect(document.querySelectorAll('naif-toast').length, 'the same one toast').toBe(1);
    expect(announce, 'said once').toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('follows a toast that arrives while the drawer is open, and stays home while empty', async () => {
    const toasts = TestBed.inject(NaifToastService);
    const fixture = TestBed.createComponent(Layers);
    toasts.success('Ready');
    TestBed.tick();
    toasts.clear();
    TestBed.tick();
    fixture.componentInstance.drawer.set(true);
    await settle(fixture);
    expect(stack().parentElement, 'empty, it does not move').toBe(document.body);

    toasts.success('Migration started');
    TestBed.tick();
    expect(stack().parentElement).toBe(dialogOf('Drawer'));
    fixture.componentInstance.drawer.set(false);
    await settle(fixture);
    expect(stack().parentElement).toBe(document.body);
    fixture.destroy();
  });

  it('comes home when the page takes the modal away around it', async () => {
    const toasts = TestBed.inject(NaifToastService);
    const fixture = TestBed.createComponent(Layers);
    fixture.componentInstance.outer.set(true);
    await settle(fixture);
    toasts.success('Saved');
    TestBed.tick();
    expect(stack().parentElement).toBe(dialogOf('Outer'));

    fixture.componentInstance.present.set(false);
    await settle(fixture);
    expect(stack().isConnected, 'not gone with the modal').toBe(true);
    expect(stack().parentElement).toBe(document.body);
    expect(stack().querySelector('naif-toast')).toBeTruthy();
    fixture.destroy();
  });
});
