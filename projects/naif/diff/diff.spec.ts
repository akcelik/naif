import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDiff, naifComputeDiff } from './diff';

const lines = (n: number, prefix = 'line') =>
  Array.from({ length: n }, (_, i) => `${prefix} ${i + 1}`);

const BEFORE = [...lines(10), 'memory: 16GB', ...lines(10, 'tail')].join('\n');
const AFTER = [...lines(10), 'memory: 24GB', 'dynamic: true', ...lines(10, 'tail')].join('\n');

@Component({
  imports: [NaifDiff],
  template: `
    <naif-diff
      class="unified"
      [before]="before()"
      [after]="after()"
      title="vm.yaml"
      language="yaml"
      [maxHeight]="200"
    />
    <naif-diff
      class="split"
      mode="split"
      [before]="before()"
      [after]="after()"
      beforeLabel="Running"
      afterLabel="Draft"
      [copyable]="false"
    />
    <naif-diff class="open" [before]="before()" [after]="after()" [context]="0" />
  `,
})
class Host {
  before = signal(BEFORE);
  after = signal(AFTER);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const diff = (name: string) => el.querySelector(`naif-diff.${name}`) as HTMLElement;
  return { fixture, el, diff, host: fixture.componentInstance };
}

describe('naifComputeDiff', () => {
  it('finds the lines removed and added, numbered on each side', () => {
    const rows = naifComputeDiff('a\nb\nc', 'a\nB\nc\nd');
    expect(rows).toEqual([
      { type: 'ctx', oldNo: 1, newNo: 1, text: 'a' },
      { type: 'del', oldNo: 2, newNo: null, text: 'b' },
      { type: 'add', oldNo: null, newNo: 2, text: 'B' },
      { type: 'ctx', oldNo: 3, newNo: 3, text: 'c' },
      { type: 'add', oldNo: null, newNo: 4, text: 'd' },
    ]);
  });

  it('says two equal texts are all context', () => {
    expect(naifComputeDiff('x\ny', 'x\ny').every((r) => r.type === 'ctx')).toBe(true);
  });
});

describe('NaifDiff', () => {
  it('heads the box with the name, the language, the counts and a copy of the new text', () => {
    const { diff } = setup();
    const head = diff('unified').querySelector('.naif-diff__head') as HTMLElement;
    expect(head.querySelector('.naif-diff__title')?.textContent).toBe('vm.yaml');
    expect(diff('unified').hasAttribute('title'), 'no native tooltip over the box (K-13)').toBe(
      false,
    );
    expect(head.querySelector('.naif-diff__language')?.textContent).toBe('yaml');
    expect(head.querySelector('.naif-diff__stat--add')?.textContent).toBe('+2');
    expect(head.querySelector('.naif-diff__stat--del')?.textContent).toBe('−1');
    expect(head.querySelector('naif-copy button')?.getAttribute('aria-label')).toBe(
      'Copy new version',
    );
    expect(diff('split').querySelector('naif-copy')).toBeNull();
  });

  it('shows the change with its context and folds the rest', () => {
    const { diff } = setup();
    const u = diff('unified');
    expect(u.querySelectorAll('.naif-diff__row--add').length).toBe(2);
    expect(u.querySelectorAll('.naif-diff__row--del').length).toBe(1);
    const folds = u.querySelectorAll<HTMLButtonElement>('.naif-diff__skip');
    expect(folds.length).toBe(2);
    expect(folds[0].textContent?.trim()).toBe('· 7 unchanged lines ·');
    expect(folds[0].getAttribute('aria-expanded')).toBe('false');
  });

  it('opens a fold and closes it again', () => {
    const { fixture, diff } = setup();
    const u = diff('unified');
    const before = u.querySelectorAll('.naif-diff__row').length;
    u.querySelector<HTMLButtonElement>('.naif-diff__skip')!.click();
    fixture.detectChanges();
    expect(u.querySelectorAll('.naif-diff__row').length).toBe(before + 7);
    const fold = u.querySelector<HTMLButtonElement>('.naif-diff__skip')!;
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    fold.click();
    fixture.detectChanges();
    expect(u.querySelectorAll('.naif-diff__row').length).toBe(before);
  });

  it('folds nothing with no context asked for', () => {
    const { diff } = setup();
    expect(diff('open').querySelector('.naif-diff__skip')).toBeNull();
    expect(diff('open').querySelectorAll('.naif-diff__row').length).toBe(23);
  });

  it('draws numbers and signs, says the change in words, and reads left to right', () => {
    const { diff } = setup();
    const u = diff('unified');
    const added = u.querySelector('.naif-diff__row--add') as HTMLElement;
    expect(added.querySelector('.naif-diff__no')?.textContent).toBe('');
    expect(added.querySelectorAll('.naif-diff__no')[1].getAttribute('data-no')).toBe('11');
    expect(added.querySelector('.naif-diff__sr')?.textContent?.trim()).toBe('added');
    expect(added.querySelector('.naif-diff__text')?.textContent).toContain('memory: 24GB');
    const scroll = u.querySelector('.naif-diff__scroll') as HTMLElement;
    expect(scroll.getAttribute('dir')).toBe('ltr');
    expect(scroll.getAttribute('role')).toBe('region');
    expect(scroll.getAttribute('aria-label')).toBe('vm.yaml');
    expect(scroll.getAttribute('tabindex')).toBe('0');
    expect(scroll.style.maxHeight).toBe('200px');
  });

  it('pairs removed and added lines side by side, and names the sides', () => {
    const { diff } = setup();
    const s = diff('split');
    expect(s.querySelector('.naif-diff__sides')?.textContent).toContain('Running');
    // The names sit over their lines, which read left to right in any page.
    expect(s.querySelector('.naif-diff__sides')?.getAttribute('dir')).toBe('ltr');
    const rows = [...s.querySelectorAll<HTMLElement>('tr.naif-diff__row')];
    const changed = rows.find((r) => r.querySelector('.naif-diff__cell--del'))!;
    expect(changed.querySelector('.naif-diff__cell--add')).not.toBeNull();
    const lone = rows.find((r) => r.querySelector('.naif-diff__cell--empty'))!;
    expect(lone.querySelectorAll('.naif-diff__cell--add').length).toBeGreaterThan(0);
  });

  it('an empty beforeLabel or afterLabel names no side, as UIStruct drew (K-73)', () => {
    const fixture = TestBed.createComponent(NaifDiff);
    fixture.componentRef.setInput('before', 'a');
    fixture.componentRef.setInput('after', 'b');
    fixture.componentRef.setInput('mode', 'split');
    fixture.componentRef.setInput('beforeLabel', '');
    fixture.detectChanges();
    const sides = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('.naif-diff__sides span'),
    ].map((s) => s.textContent);
    expect(sides).toEqual(['', 'After']);
  });

  it('closes the folds when the texts change', () => {
    const { fixture, diff, host } = setup();
    const u = diff('unified');
    u.querySelector<HTMLButtonElement>('.naif-diff__skip')!.click();
    fixture.detectChanges();
    host.after.set(AFTER + '\nextra');
    fixture.detectChanges();
    expect(u.querySelector('.naif-diff__skip')?.getAttribute('aria-expanded')).toBe('false');
  });
});
