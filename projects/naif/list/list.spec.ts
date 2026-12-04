import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifSheet } from '@akcelik/naif/sheet';
import {
  NaifList,
  NaifListAction,
  NaifListDetail,
  NaifListItem,
  NaifListLead,
  NaifListLink,
  NaifListMeta,
} from './list';

@Component({
  imports: [
    NaifSheet,
    NaifList,
    NaifListItem,
    NaifListLead,
    NaifListDetail,
    NaifListMeta,
    NaifListAction,
    NaifListLink,
  ],
  template: `
    <ul naif-list class="page" aria-label="Alarms">
      <li naif-list-item class="full">
        <span naifListLead>Critical</span>
        Datastore latency above 40 ms
        <span naifListDetail mono>DS-DC2-03</span>
        <span naifListMeta>11:46</span>
        <button type="button" naifListAction (click)="acked.set(acked() + 1)">Acknowledge</button>
      </li>
      <li naif-list-item class="bare" mono>HV-DC2-N04</li>
      <li naif-list-item class="linked">
        <a naifListLink href="#cl">DC2.TnD.CL.01</a>
      </li>
    </ul>
    <naif-sheet heading="Runs">
      <ol naif-list class="sheet">
        @for (run of runs; track run) {
          <li naif-list-item [class]="'run-' + run">
            <button naifListLink [current]="run === shown()" (click)="shown.set(run)">
              Run {{ run }}
            </button>
            <span naifListDetail>nightly</span>
            <button type="button" naifListAction (click)="acked.set(acked() + 1)">Retry</button>
          </li>
        }
        <li naif-list-item class="plain">No link</li>
      </ol>
    </naif-sheet>
    <form>
      <ul naif-list>
        <li naif-list-item><button naifListLink type="submit" class="submit">Go</button></li>
      </ul>
    </form>
  `,
})
class Host {
  runs = [412, 413];
  shown = signal(412);
  acked = signal(0);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
  return { fixture, el, q, host: fixture.componentInstance };
}

describe('NaifList', () => {
  it('is a native list, said to be one even without its markers', () => {
    const { q } = setup();
    const list = q('ul.page');
    expect(list.classList).toContain('naif-list');
    expect(list.getAttribute('role')).toBe('list');
    expect(list.getAttribute('aria-label')).toBe('Alarms');
    expect(q('ol.sheet').getAttribute('role')).toBe('list');
    expect(q('li.full').classList).toContain('naif-list-item');
  });

  it('puts each part of a row in its own column', () => {
    const { q } = setup();
    const row = q('li.full');
    const part = (name: string) => row.querySelector(`.naif-list-item__${name}`) as HTMLElement;
    expect(part('lead').textContent?.trim()).toBe('Critical');
    expect(part('title').textContent?.trim()).toBe('Datastore latency above 40 ms');
    expect(part('main').querySelector('.naif-list-item__detail')?.textContent).toBe('DS-DC2-03');
    expect(part('meta').textContent?.trim()).toBe('11:46');
    expect(part('action').querySelector('button')?.textContent).toBe('Acknowledge');
    // The columns go in reading order: lead, title, meta, action.
    expect(Array.from(row.children).map((c) => c.className)).toEqual([
      'naif-list-item__lead',
      'naif-list-item__main',
      'naif-list-item__meta',
      'naif-list-item__action',
    ]);
  });

  it('lets the meta take its own direction: a number and its unit read left to right', () => {
    const { q } = setup();
    expect(q('li.full .naif-list-item__meta').getAttribute('dir')).toBe('auto');
  });

  it('leaves the parts a row does not have empty, so that they take no room', () => {
    const { q } = setup();
    const row = q('li.bare');
    for (const name of ['lead', 'meta', 'action']) {
      const part = row.querySelector(`.naif-list-item__${name}`) as HTMLElement;
      expect(part.childNodes.length, name).toBe(0);
    }
    expect(row.querySelector('.naif-list-item__title')?.textContent).toBe('HV-DC2-N04');
  });

  it('sets an identifier in mono, the title or the detail', () => {
    const { q } = setup();
    expect(q('li.bare').classList).toContain('naif-list-item--mono');
    expect(q('li.full').classList).not.toContain('naif-list-item--mono');
    expect(q('li.full .naif-list-item__detail').classList).toContain(
      'naif-list-item__detail--mono',
    );
  });

  it('knows a row with a way to its thing, and the one shown now', () => {
    const { fixture, q, host } = setup();
    expect(q('li.linked').classList).toContain('naif-list-item--link');
    expect(q('li.full').classList).not.toContain('naif-list-item--link');
    expect(q('li.run-412').classList).toContain('naif-list-item--current');
    expect(q('li.run-412 button[naifListLink]').getAttribute('aria-current')).toBe('true');
    expect(q('li.run-413 button[naifListLink]').hasAttribute('aria-current')).toBe(false);

    host.shown.set(413);
    fixture.detectChanges();
    expect(q('li.run-412').classList).not.toContain('naif-list-item--current');
    expect(q('li.run-413').classList).toContain('naif-list-item--current');
  });

  it('makes a title button one that never submits, unless it is told to', () => {
    const { q } = setup();
    expect(q('li.run-412 button[naifListLink]').getAttribute('type')).toBe('button');
    expect(q('button.submit').getAttribute('type')).toBe('submit');
    expect(q('li.linked a').hasAttribute('type')).toBe(false);
  });

  it('in a sheet, takes a click anywhere on the row to its title', () => {
    const { fixture, q, host } = setup();
    q('li.run-413 .naif-list-item__detail').click();
    fixture.detectChanges();
    expect(host.shown()).toBe(413);
  });

  it('leaves a click on the row’s own action to the action', () => {
    const { fixture, q, host } = setup();
    q('li.run-413 [naifListAction]').click();
    fixture.detectChanges();
    expect(host.acked()).toBe(1);
    expect(host.shown(), 'the title was not clicked too').toBe(412);
  });

  it('leaves a row alone while its text is being selected', () => {
    const { fixture, q, host } = setup();
    const detail = q('li.run-413 .naif-list-item__detail');
    const range = document.createRange();
    range.selectNodeContents(detail);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    detail.click();
    fixture.detectChanges();
    expect(host.shown()).toBe(412);
    selection.removeAllRanges();
  });

  it('outside a sheet, only the title is the way: the row stays text', () => {
    const { q } = setup();
    const link = q<HTMLAnchorElement>('li.linked a');
    let followed = 0;
    link.addEventListener('click', (e) => {
      followed++;
      e.preventDefault();
    });
    q('li.linked').click();
    expect(followed).toBe(0);
    link.click();
    expect(followed).toBe(1);
  });

  it('does nothing for a click on a row with no title link', () => {
    const { q, host } = setup();
    expect(() => q('li.plain').click()).not.toThrow();
    expect(host.shown()).toBe(412);
  });
});
