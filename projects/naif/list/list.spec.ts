import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifSheet } from '@akcelik/naif/sheet';
import {
  NaifList,
  NaifListItemTrailing,
  NaifListItemDescription,
  NaifListItem,
  NaifListItemLeading,
  NaifListLink,
  NaifListItemMeta,
} from './list';

@Component({
  imports: [
    NaifSheet,
    NaifList,
    NaifListItem,
    NaifListItemLeading,
    NaifListItemDescription,
    NaifListItemMeta,
    NaifListItemTrailing,
    NaifListLink,
  ],
  template: `
    <ul naif-list class="page" aria-label="Alarms">
      <li naif-list-item class="full">
        <span naifListItemLeading>Critical</span>
        Datastore latency above 40 ms
        <span naifListItemDescription mono>DS-DC2-03</span>
        <span naifListItemMeta>11:46</span>
        <button type="button" naifListItemTrailing (click)="acked.set(acked() + 1)">
          Acknowledge
        </button>
      </li>
      <li naif-list-item class="bare" mono>HV-DC2-N04</li>
      <li naif-list-item class="linked">
        <a naifListLink href="#cl">DC2.TnD.CL.01</a>
      </li>
    </ul>
    <naif-sheet title="Runs">
      <ol naif-list class="sheet">
        @for (run of runs; track run) {
          <li naif-list-item [class]="'run-' + run">
            <button naifListLink [current]="run === shown()" (click)="shown.set(run)">
              Run {{ run }}
            </button>
            <span naifListItemDescription>nightly</span>
            <button type="button" naifListItemTrailing (click)="acked.set(acked() + 1)">
              Retry
            </button>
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
    expect(part('leading').textContent?.trim()).toBe('Critical');
    expect(part('title').textContent?.trim()).toBe('Datastore latency above 40 ms');
    expect(part('main').querySelector('.naif-list-item__description')?.textContent).toBe(
      'DS-DC2-03',
    );
    expect(part('meta').textContent?.trim()).toBe('11:46');
    expect(part('trailing').querySelector('button')?.textContent?.trim()).toBe('Acknowledge');
    // The columns go in reading order: leading, title, meta, trailing.
    expect(Array.from(row.children).map((c) => c.className)).toEqual([
      'naif-list-item__leading',
      'naif-list-item__main',
      'naif-list-item__meta naif-li__meta',
      'naif-list-item__trailing',
    ]);
  });

  it('leaves the parts a row does not have empty, so that they take no room', () => {
    const { q } = setup();
    const row = q('li.bare');
    for (const name of ['leading', 'meta', 'trailing']) {
      const part = row.querySelector(`.naif-list-item__${name}`) as HTMLElement;
      expect(part.children.length, name).toBe(0);
      expect(part.textContent, name).toBe('');
    }
    expect(row.querySelector('.naif-list-item__title')?.textContent).toBe('HV-DC2-N04');
  });

  it('sets an identifier in mono, the title or the description', () => {
    const { q } = setup();
    expect(q('li.bare').classList).toContain('naif-list-item--mono');
    expect(q('li.full').classList).not.toContain('naif-list-item--mono');
    expect(q('li.full .naif-list-item__description').classList).toContain(
      'naif-list-item__description--mono',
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
    q('li.run-413 .naif-list-item__description').click();
    fixture.detectChanges();
    expect(host.shown()).toBe(413);
  });

  it('leaves a click on the row’s own trailing control to it', () => {
    const { fixture, q, host } = setup();
    q('li.run-413 [naifListItemTrailing]').click();
    fixture.detectChanges();
    expect(host.acked()).toBe(1);
    expect(host.shown(), 'the title was not clicked too').toBe(412);
  });

  it('leaves a row alone while its text is being selected', () => {
    const { fixture, q, host } = setup();
    const detail = q('li.run-413 .naif-list-item__description');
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

describe('NaifList — UIStruct’s list', () => {
  @Component({
    imports: [NaifList, NaifListItem, NaifListItemLeading, NaifListItemMeta, NaifListItemTrailing],
    template: `
      <naif-list
        class="alarms"
        label="Active alarms"
        [dense]="dense()"
        [flush]="flush()"
        [dividers]="dividers()"
        [wrap]="wrap()"
      >
        <naif-list-item
          class="open"
          interactive
          status="critical"
          [selected]="selected()"
          (activated)="opened.set(opened() + 1)"
        >
          <span naifListItemLeading>Critical</span>
          Node unreachable
          <span naifListItemMeta>14:20</span>
          <button type="button" naifListItemTrailing (click)="acked.set(acked() + 1)">
            Acknowledge
          </button>
        </naif-list-item>
        <naif-list-item
          class="locked"
          interactive
          [disabled]="locked()"
          disabledReason="A reply is still arriving"
          (activated)="opened.set(opened() + 1)"
        >
          VLAN 1200
        </naif-list-item>
        <naif-list-item class="still" [selected]="selected()" wrap>HV-DC2-N04</naif-list-item>
      </naif-list>
      <naif-list class="empty" ariaLabel="Volumes" label="ignored" emptyText="No volumes" />
      <ul naif-list class="named" aria-label="Checks"></ul>
    `,
  })
  class Host {
    dense = signal(false);
    flush = signal(false);
    dividers = signal(true);
    wrap = signal(false);
    selected = signal(false);
    locked = signal(true);
    opened = signal(0);
    acked = signal(0);
  }

  function build() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
    return { fixture, el, q, host: fixture.componentInstance };
  }

  it('takes the element forms, each saying what it is', () => {
    const { q } = build();
    const list = q('naif-list.alarms');
    expect(list.classList).toContain('naif-list');
    expect(list.getAttribute('role')).toBe('list');
    expect(list.getAttribute('aria-label')).toBe('Active alarms');
    const row = q('naif-list-item.open');
    expect(row.classList).toContain('naif-list-item');
    expect(row.getAttribute('role')).toBe('listitem');
  });

  it('names itself: ariaLabel first, then UIStruct’s label, then its own aria-label', () => {
    const { q } = build();
    expect(q('naif-list.empty').getAttribute('aria-label')).toBe('Volumes');
    expect(q('ul.named').getAttribute('aria-label')).toBe('Checks');
  });

  it('interactive: the leading, title and meta are one button that emits activated', () => {
    const { fixture, q, host } = build();
    const press = q<HTMLButtonElement>('naif-list-item.open > .naif-list-item__press');
    expect(press.tagName).toBe('BUTTON');
    expect(press.getAttribute('type')).toBe('button');
    const parts = Array.from(press.children).map((c) => c.className);
    expect(parts).toEqual([
      'naif-list-item__leading',
      'naif-list-item__main',
      'naif-list-item__meta naif-li__meta',
    ]);
    expect(press.querySelector('.naif-list-item__title')?.textContent?.trim()).toBe(
      'Node unreachable',
    );
    expect(q('naif-list-item.open > .naif-list-item__trailing button')).not.toBeNull();
    press.click();
    fixture.detectChanges();
    expect(host.opened()).toBe(1);
  });

  it('takes a click anywhere on the row, but leaves its trailing control its own', () => {
    const { fixture, q, host } = build();
    q('naif-list-item.open').click();
    fixture.detectChanges();
    expect(host.opened()).toBe(1);
    q<HTMLButtonElement>('naif-list-item.open [naifListItemTrailing]').click();
    fixture.detectChanges();
    expect(host.acked()).toBe(1);
    expect(host.opened(), 'the row did not act too').toBe(1);
  });

  it('disabled: keeps its tab stop, says so, does not act, and gives its reason', () => {
    const { fixture, q, host } = build();
    const row = q('naif-list-item.locked');
    const press = q<HTMLButtonElement>('naif-list-item.locked .naif-list-item__press');
    expect(press.hasAttribute('disabled')).toBe(false);
    expect(press.getAttribute('aria-disabled')).toBe('true');
    expect(press.getAttribute('aria-description')).toBe('A reply is still arriving');
    expect(row.classList).toContain('naif-list-item--disabled');
    expect(row.hasAttribute('title'), 'no native title (K-13)').toBe(false);
    press.click();
    row.click();
    fixture.detectChanges();
    expect(host.opened()).toBe(0);

    host.locked.set(false);
    fixture.detectChanges();
    expect(press.hasAttribute('aria-disabled')).toBe(false);
    expect(press.hasAttribute('aria-description'), 'the reason only while disabled').toBe(false);
    press.click();
    fixture.detectChanges();
    expect(host.opened()).toBe(1);
  });

  it('selected: aria-current on what acts, and the selection’s tint', () => {
    const { fixture, q, host } = build();
    host.selected.set(true);
    fixture.detectChanges();
    expect(q('naif-list-item.open .naif-list-item__press').getAttribute('aria-current')).toBe(
      'true',
    );
    expect(q('naif-list-item.open').hasAttribute('aria-current')).toBe(false);
    expect(q('naif-list-item.still').getAttribute('aria-current')).toBe('true');
    expect(q('naif-list-item.still').classList).toContain('naif-list-item--selected');
  });

  it('status: a dot before the leading, with its word', () => {
    const { q } = build();
    const row = q('naif-list-item.open');
    expect(row.getAttribute('data-status')).toBe('critical');
    const dot = row.querySelector('.naif-list-item__leading > naif-status-dot') as HTMLElement;
    expect(dot.classList).toContain('naif-status-dot--critical');
    expect(dot.textContent?.trim()).toBe('Critical');
    expect(q('naif-list-item.still').querySelector('naif-status-dot')).toBeNull();
  });

  it('dense, flush, dividers and wrap mark the list; wrap marks a row', () => {
    const { fixture, q, host } = build();
    const list = q('naif-list.alarms');
    expect(list.hasAttribute('data-naif-density')).toBe(false);
    expect(list.classList).not.toContain('naif-list--plain');
    expect(q('naif-list-item.still').classList).toContain('naif-list-item--wrap');
    host.dense.set(true);
    host.flush.set(true);
    host.dividers.set(false);
    host.wrap.set(true);
    fixture.detectChanges();
    expect(list.getAttribute('data-naif-density')).toBe('compact');
    expect(list.classList).toContain('naif-list--flush');
    expect(list.classList).toContain('naif-list--plain');
    expect(list.classList).toContain('naif-list--wrap');
  });

  it('with no rows, says its emptyText in the empty state, in a list item', () => {
    const { q } = build();
    const empty = q('naif-list.empty > li.naif-list__empty');
    expect(empty.querySelector('naif-empty-state')?.textContent).toContain('No volumes');
    expect(q('naif-list.alarms .naif-list__empty')).toBeNull();
  });
});
