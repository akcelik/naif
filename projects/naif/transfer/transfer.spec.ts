import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifTransfer, type NaifTransferItem, type NaifTransferMove } from './transfer';

const ITEMS: NaifTransferItem[] = [
  { id: 'v711', label: 'VLAN 711' },
  { id: 'v712', label: 'VLAN 712' },
  { id: 'v720', label: 'VLAN 720' },
  { id: 'v740', label: 'VLAN 740', disabled: true },
];

@Component({
  imports: [NaifTransfer],
  template: `<naif-transfer
    [items]="items()"
    [(assigned)]="assigned"
    sourceLabel="Available networks"
    targetLabel="Assigned"
    noun="networks"
    (moved)="moves.push($event)"
  />`,
})
class Host {
  items = signal(ITEMS);
  assigned = signal<string[]>(['v720', 'gone-1']);
  moves: NaifTransferMove[] = [];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const sides = () => el.querySelectorAll<HTMLElement>('.naif-transfer__side');
  const labels = (i: number) =>
    [...sides()[i].querySelectorAll('.naif-transfer__label')].map((l) => l.textContent?.trim());
  const box = (i: number, n: number) =>
    sides()[i].querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[n];
  const moves = () => el.querySelectorAll<HTMLButtonElement>('.naif-transfer__moves button');
  const search = (i: number) =>
    sides()[i].querySelector('input[type="search"]') as HTMLInputElement;
  return { fixture, el, sides, labels, box, moves, search, host: fixture.componentInstance };
}

describe('NaifTransfer', () => {
  it('splits the items into two named groups with their counts', () => {
    const { sides, labels } = setup();
    expect(labels(0)).toEqual(['VLAN 711', 'VLAN 712', 'VLAN 740']);
    // An id the items do not know stays, under its id.
    expect(labels(1)).toEqual(['VLAN 720', 'gone-1']);
    const head = sides()[0].querySelector('.naif-transfer__title') as HTMLElement;
    expect(sides()[0].getAttribute('role')).toBe('group');
    expect(sides()[0].getAttribute('aria-labelledby')).toBe(head.id);
    expect(head.textContent?.trim()).toBe('Available networks');
    expect(sides()[0].querySelector('.naif-transfer__count')?.textContent?.trim()).toBe('3');
  });

  it('names each checkbox with its item and its list', () => {
    const { box } = setup();
    expect(box(0, 0).getAttribute('aria-label')).toBe('VLAN 711, Available networks');
  });

  it('keeps the moves on screen without a pick, unavailable and saying why', () => {
    const { fixture, moves, host } = setup();
    expect(moves()[0].getAttribute('aria-disabled')).toBe('true');
    expect(moves()[0].hasAttribute('disabled')).toBe(false);
    expect(moves()[0].getAttribute('aria-label')).toBe('Assign selected');
    moves()[0].click();
    fixture.detectChanges();
    expect(host.moves).toEqual([]);
  });

  it('moves the picked items across and back, two-way, and says what moved', () => {
    const { fixture, box, moves, labels, host, sides } = setup();
    box(0, 0).click();
    box(0, 1).click();
    fixture.detectChanges();
    expect(sides()[0].querySelectorAll('.naif-transfer__item--picked').length).toBe(2);
    expect(moves()[0].hasAttribute('aria-disabled')).toBe(false);
    moves()[0].click();
    fixture.detectChanges();
    expect(host.assigned()).toEqual(['v720', 'gone-1', 'v711', 'v712']);
    expect(host.moves[0]).toEqual({ direction: 'assign', ids: ['v711', 'v712'] });
    expect(labels(0)).toEqual(['VLAN 740']);
    box(1, 0).click();
    fixture.detectChanges();
    moves()[1].click();
    fixture.detectChanges();
    // The assigned side reads in the items' order, unknown ids last: v711 is first.
    expect(host.assigned()).toEqual(['v720', 'gone-1', 'v712']);
    expect(host.moves[1]).toEqual({ direction: 'unassign', ids: ['v711'] });
  });

  it('does not pick a disabled item', () => {
    const { box } = setup();
    expect(box(0, 2).disabled).toBe(true);
  });

  it('keeps an item that says why it cannot move focusable, says why, and does not pick it', () => {
    const { fixture, box, moves, host } = setup();
    host.items.set([
      ...ITEMS,
      { id: 'v750', label: 'VLAN 750', disabled: true, disabledReason: 'In use by 3 VMs' },
      { id: 'v760', label: 'VLAN 760', disabledReason: 'In use by 3 VMs' },
    ]);
    fixture.detectChanges();
    expect(box(0, 4).getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
    const kept = box(0, 3);
    expect(kept.disabled, 'never natively disabled: it keeps the focus and the tooltip').toBe(
      false,
    );
    expect(kept.getAttribute('aria-disabled')).toBe('true');
    expect(kept.getAttribute('aria-describedby')?.split(' ')).toContain(
      TestBed.inject(NaifTooltips).id,
    );
    kept.click();
    fixture.detectChanges();
    expect(kept.checked).toBe(false);
    expect(moves()[0].getAttribute('aria-disabled'), 'nothing picked: no move').toBe('true');
    moves()[0].click();
    fixture.detectChanges();
    expect(host.moves).toEqual([]);
  });

  it('searches each side on its own, and says when nothing matches', () => {
    const { fixture, search, labels, sides } = setup();
    search(0).value = '712';
    search(0).dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(labels(0)).toEqual(['VLAN 712']);
    expect(labels(1)).toEqual(['VLAN 720', 'gone-1']);
    search(0).value = 'zzz';
    search(0).dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(sides()[0].querySelector('naif-empty-state')?.textContent).toContain('zzz');
  });

  it('says a list is empty in its place', () => {
    const { fixture, host, sides } = setup();
    host.assigned.set([]);
    fixture.detectChanges();
    expect(sides()[1].querySelector('naif-empty-state')?.textContent).toContain('No items');
  });

  it('says it in its own words: emptyText, or UIStruct’s emptyLabel; emptyText wins', () => {
    @Component({
      imports: [NaifTransfer],
      template: `
        <naif-transfer id="ui" [items]="[]" emptyLabel="Nothing to assign" />
        <naif-transfer id="both" [items]="[]" emptyText="No networks" emptyLabel="Nothing" />
      `,
    })
    class Words {}
    const fixture = TestBed.createComponent(Words);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#ui naif-empty-state')?.textContent).toContain('Nothing to assign');
    expect(el.querySelector('#both naif-empty-state')?.textContent).toContain('No networks');
  });

  it('an empty emptyLabel says nothing, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifTransfer);
    fixture.componentRef.setInput('items', []);
    fixture.componentRef.setInput('emptyLabel', '');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('naif-empty-state')).toBeNull();
  });
});
