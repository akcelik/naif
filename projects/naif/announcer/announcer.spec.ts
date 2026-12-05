import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifAnnouncer } from './announcer';

const regions = () => [...document.querySelectorAll<HTMLElement>('.naif-announcer')];

describe('NaifAnnouncer', () => {
  afterEach(() => vi.useRealTimers());

  it('has one hidden live region a politeness before anything is said', () => {
    TestBed.inject(NaifAnnouncer);
    const [polite, assertive] = regions();
    expect(regions().length).toBe(2);
    expect(polite.getAttribute('aria-live')).toBe('polite');
    expect(assertive.getAttribute('aria-live')).toBe('assertive');
    expect(polite.getAttribute('aria-atomic')).toBe('true');
    expect(polite.style.position).toBe('absolute');
    expect(polite.style.width).toBe('1px');
    expect(polite.textContent).toBe('');
  });

  it('says a message into its region, polite by default', () => {
    vi.useFakeTimers();
    const announcer = TestBed.inject(NaifAnnouncer);
    announcer.announce('12 rows loaded');
    vi.advanceTimersByTime(60);
    const [polite, assertive] = regions();
    expect(polite.textContent).toBe('12 rows loaded');
    announcer.announce('Disk failure on HV-N02', 'assertive');
    vi.advanceTimersByTime(60);
    expect(assertive.textContent).toBe('Disk failure on HV-N02');
    expect(polite.textContent).toBe('12 rows loaded');
  });

  it('says the same words again: the region is emptied first', () => {
    vi.useFakeTimers();
    const announcer = TestBed.inject(NaifAnnouncer);
    announcer.announce('Saved');
    vi.advanceTimersByTime(60);
    announcer.announce('Saved');
    const [polite] = regions();
    expect(polite.textContent).toBe('');
    vi.advanceTimersByTime(60);
    expect(polite.textContent).toBe('Saved');
  });

  it('takes the words away after ten seconds, each region on its own clock', () => {
    vi.useFakeTimers();
    const announcer = TestBed.inject(NaifAnnouncer);
    announcer.announce('12 rows loaded');
    announcer.announce('Disk failure', 'assertive');
    vi.advanceTimersByTime(60);
    const [polite, assertive] = regions();
    expect(polite.textContent).toBe('12 rows loaded');
    vi.advanceTimersByTime(10_000);
    expect(polite.textContent).toBe('');
    expect(assertive.textContent).toBe('');
  });

  it('stands in an open modal dialog, whose outside is inert, and back in the body after', () => {
    vi.useFakeTimers();
    const announcer = TestBed.inject(NaifAnnouncer);
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    const matches = dialog.matches.bind(dialog);
    vi.spyOn(dialog, 'matches').mockImplementation((s) => s === ':modal' || matches(s));
    dialog.setAttribute('open', '');
    announcer.announce('Snapshot created');
    const polite = document.querySelector('.naif-announcer[aria-live="polite"]')!;
    expect(polite.parentElement).toBe(dialog);
    dialog.removeAttribute('open');
    announcer.announce('Snapshot deleted');
    expect(polite.parentElement).toBe(document.body);
    dialog.remove();
  });

  it('takes its regions away when it goes', () => {
    TestBed.inject(NaifAnnouncer).ngOnDestroy();
    expect(regions().length).toBe(0);
  });

  it('says nothing and makes nothing in the server’s render', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const announcer = TestBed.inject(NaifAnnouncer);
    announcer.announce('12 rows loaded');
    expect(regions().length).toBe(0);
  });
});
