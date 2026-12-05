import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import * as entry from '@akcelik/naif/validation';
import { NaifCellStatus, NaifValidationState, naifValidationMark } from './validation';

@Component({
  imports: [NaifCellStatus],
  template: `<naif-cell-status [state]="state()" [icon]="icon()" [announce]="announce()" />`,
})
class Cell {
  state = signal<NaifValidationState>({ status: 'idle' });
  icon = signal<'' | 'arrow-u'>('');
  announce = signal(true);
}

@Component({
  imports: [NaifField, NaifInput],
  template: `<naif-field
    label="Host address"
    hint="A name or an IPv4 address."
    required
    [validationState]="state()"
    [error]="error()"
  >
    <input naif-input />
  </naif-field>`,
})
class Field {
  state = signal<NaifValidationState | null>(null);
  error = signal('');
}

function cell() {
  const fixture = TestBed.createComponent(Cell);
  fixture.detectChanges();
  const host = (fixture.nativeElement as HTMLElement).querySelector(
    'naif-cell-status',
  ) as HTMLElement;
  const set = (state: NaifValidationState) => {
    fixture.componentInstance.state.set(state);
    fixture.detectChanges();
  };
  return { fixture, host, set, cmp: fixture.componentInstance };
}

function field() {
  const fixture = TestBed.createComponent(Field);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('input') as HTMLInputElement;
  const set = (state: NaifValidationState | null, error = '') => {
    fixture.componentInstance.state.set(state);
    fixture.componentInstance.error.set(error);
    fixture.detectChanges();
  };
  const described = () =>
    (input.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => el.querySelector(`#${id}`)?.textContent?.trim());
  return { fixture, el, input, set, described };
}

describe('naifValidationMark', () => {
  it('a verdict is a status mark; a fact or a check under way has none', () => {
    expect(naifValidationMark('ok')).toBe('ok');
    expect(naifValidationMark('watch')).toBe('watch');
    expect(naifValidationMark('error')).toBe('critical');
    expect(naifValidationMark('info')).toBe('info');
    expect(naifValidationMark('note')).toBeNull();
    expect(naifValidationMark('checking')).toBeNull();
    expect(naifValidationMark('idle')).toBeNull();
  });

  it('is the library’s own: the entry gives it out only under its ɵ name', () => {
    expect(entry.ɵnaifValidationMark).toBe(naifValidationMark);
    expect('naifValidationMark' in entry).toBe(false);
  });
});

describe('NaifCellStatus', () => {
  it('idle draws nothing', () => {
    const { host } = cell();
    expect(host.hidden).toBe(true);
    expect(host.textContent?.trim()).toBe('');
  });

  it('checking: the words over the loading line — no spinner', () => {
    const { host, set } = cell();
    set({ status: 'checking', message: 'Probing' });
    expect(host.hidden).toBe(false);
    expect(host.classList).toContain('naif-cell-status--checking');
    expect(host.querySelector('.naif-cell-status__words')?.textContent?.trim()).toBe('Probing');
    expect(host.querySelector('naif-loading-line')).not.toBeNull();
  });

  it('a verdict is a status — the mark and the reason — said politely', () => {
    const { host, set } = cell();
    set({ status: 'error', message: 'Port 5986 closed' });
    const status = host.querySelector('.naif-status') as HTMLElement;
    expect(status.classList).toContain('naif-status--critical');
    expect(status.textContent).toContain('Port 5986 closed');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(host.getAttribute('data-naif-tone')).toBe('error');
    set({ status: 'watch', message: 'Slow' });
    expect(host.querySelector('.naif-status')?.classList).toContain('naif-status--watch');
    expect(host.getAttribute('data-naif-tone')).toBe('watch');
    set({ status: 'info', message: 'Update available' });
    expect(host.querySelector('.naif-status')?.classList).toContain('naif-status--info');
  });

  it('an icon of the page’s own stands in for the mark; a fact is not announced', () => {
    const { fixture, host, set, cmp } = cell();
    cmp.icon.set('arrow-u');
    cmp.announce.set(false);
    set({ status: 'info', message: 'Update available' });
    expect(host.querySelector('.naif-status')).toBeNull();
    expect(host.querySelector('.naif-cell-status__icon')).not.toBeNull();
    const words = host.querySelector('.naif-cell-status__words') as HTMLElement;
    expect(words.textContent?.trim()).toBe('Update available');
    expect(words.hasAttribute('aria-live')).toBe(false);
    cmp.icon.set('');
    set({ status: 'note', message: 'Last checked 10:42' });
    fixture.detectChanges();
    expect(host.getAttribute('data-naif-tone')).toBe('note');
    expect(host.querySelector('.naif-status')).toBeNull();
    expect(host.textContent?.trim()).toBe('Last checked 10:42');
  });
});

describe('NaifField required and validationState', () => {
  it('required: a quiet star beside the label, hidden from speech; aria-required on the control', () => {
    const { el, input } = field();
    const star = el.querySelector('.naif-field__required') as HTMLElement;
    expect(star.textContent).toBe('*');
    expect(star.getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('aria-required')).toBe('true');
  });

  it('with no state the hint stays; a state takes the hint’s place', () => {
    const { el, input, set, described } = field();
    expect(described()).toEqual(['A name or an IPv4 address.']);
    set({ status: 'checking', message: 'Checking reachability…' });
    expect(described()).toEqual(['Checking reachability…']);
    expect(el.querySelector('.naif-field__checking')).not.toBeNull();
    expect(el.querySelector('.naif-field')?.classList).toContain('naif-field--checking');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    set({ status: 'ok', message: 'Reachable' });
    expect(el.querySelector('.naif-field__checking')).toBeNull();
    const state = el.querySelector('.naif-field__state') as HTMLElement;
    expect(state.getAttribute('aria-live')).toBe('polite');
    expect(state.querySelector('.naif-status--ok')?.textContent).toContain('Reachable');
  });

  it('watch and info carry their status mark; a note is words alone', () => {
    const { el, input, set } = field();
    const state = () => el.querySelector('.naif-field__state') as HTMLElement;
    set({ status: 'watch', message: 'Certificate expires in 6 days' });
    expect(state().classList).toContain('naif-field__state--watch');
    expect(state().querySelector('.naif-status--watch')).not.toBeNull();
    expect(input.getAttribute('aria-invalid')).toBeNull();
    set({ status: 'info', message: 'An agent update is available' });
    expect(state().classList).toContain('naif-field__state--info');
    expect(state().querySelector('.naif-status--info')).not.toBeNull();
    set({ status: 'note', message: 'Version 4.12, current' });
    expect(state().classList).toContain('naif-field__state--note');
    expect(state().querySelector('.naif-status')).toBeNull();
    expect(state().textContent?.trim()).toBe('Version 4.12, current');
  });

  it('an error state makes the control invalid and is an alert', () => {
    const { el, input, set } = field();
    set({ status: 'error', message: 'Host unreachable' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('.naif-field')?.classList).toContain('naif-field--error');
    const state = el.querySelector('.naif-field__state') as HTMLElement;
    expect(state.getAttribute('role')).toBe('alert');
    expect(state.querySelector('.naif-status--critical')).not.toBeNull();
  });

  it('a field error is stronger than the state', () => {
    const { el, input, set, described } = field();
    set({ status: 'ok', message: 'Reachable' }, 'Enter a host address.');
    expect(el.querySelector('.naif-field__state')).toBeNull();
    expect(described()).toContain('Enter a host address.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
