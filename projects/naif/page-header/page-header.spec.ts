import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifKind } from '@akcelik/naif/glyph';
import { NaifStatus } from '@akcelik/naif/status';
import { ɵnaifBreakable as naifBreakable } from '@akcelik/naif/core';
import { NaifPageHeader } from './page-header';

@Component({
  imports: [NaifPageHeader, NaifStatus],
  template: `
    <naif-page-header
      [kind]="kind()"
      [context]="context()"
      [label]="label()"
      [level]="level()"
      heading="DC2.TnD.VG.01"
    >
      <naif-status state="ok">Healthy</naif-status>
      <button type="button" id="rescan">Rescan</button>
      <button type="button" id="add">Add CSV</button>
    </naif-page-header>
    <naif-page-header id="bare" heading="Untitled" />
  `,
})
class Host {
  kind = signal<NaifKind | null>('vg');
  context = signal('DC2');
  label = signal('');
  level = signal<1 | 2 | 3 | 4>(1);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const el = root.querySelector('naif-page-header') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, root };
}

describe('NaifPageHeader', () => {
  it('opens with the kind’s glyph in the 48px tile', () => {
    const { el } = setup();
    const glyph = el.querySelector('naif-glyph')!;
    expect(glyph.classList, 'the large tile').toContain('naif-glyph--l');
    expect(glyph.getAttribute('aria-hidden'), 'the words name the object').toBe('true');
  });

  it('labels KIND · CONTEXT from NAIF_KINDS, in English for its capitals', () => {
    const { el } = setup();
    const label = el.querySelector('.naif-page-header__label')!;
    expect(label.textContent!.trim()).toBe('Volume group · DC2');
    expect(label.querySelector('[lang]')!.textContent, 'the kind word is English').toBe(
      'Volume group',
    );
    expect(label.querySelector('[lang]')!.getAttribute('lang')).toBe('en');
  });

  it('the context is a name and keeps its own case', () => {
    const { fixture, host, el } = setup();
    host.context.set('DC2.TnD.CL.01');
    fixture.detectChanges();
    const context = el.querySelector('.naif-page-header__context')!;
    expect(context.textContent).toBe(' · DC2.TnD.CL.01');
    expect(context.hasAttribute('lang'), 'data, not English words').toBe(false);
  });

  it('a long name may break after its dots, never inside a part', () => {
    const { el } = setup();
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent!.trim(), 'the name reads whole').toBe('DC2.TnD.VG.01');
    expect(Array.from(h1.querySelectorAll('span')).map((s) => s.textContent)).toEqual([
      'DC2.',
      'TnD.',
      'VG.',
      '01',
    ]);
    expect(h1.querySelectorAll('wbr').length).toBe(4);
    expect(naifBreakable('HV-DC2-N03')).toEqual(['HV-', 'DC2-', 'N03']);
    expect(naifBreakable('C:\\ClusterStorage\\Volume1')).toEqual([
      'C:',
      '\\',
      'ClusterStorage\\',
      'Volume1',
    ]);
  });

  it('a label of its own replaces the kind and context, in the page’s language', () => {
    const { fixture, host, el } = setup();
    host.label.set('Birim grubu · DC2');
    fixture.detectChanges();
    const label = el.querySelector('.naif-page-header__label')!;
    expect(label.textContent!.trim()).toBe('Birim grubu · DC2');
    expect(label.hasAttribute('lang'), 'inherits the page’s lang').toBe(false);
  });

  it('the name is the page’s h1; level lowers it', () => {
    const { fixture, host, el } = setup();
    expect(el.querySelector('h1')!.textContent!.trim()).toBe('DC2.TnD.VG.01');
    host.level.set(2);
    fixture.detectChanges();
    expect(el.querySelector('h1')).toBeNull();
    expect(el.querySelector('h2')!.textContent!.trim()).toBe('DC2.TnD.VG.01');
  });

  it('the status sits beside the name, the rest are actions on the right', () => {
    const { el } = setup();
    const name = el.querySelector('.naif-page-header__name')!;
    expect(name.querySelector('naif-status'), 'status on the name’s line').toBeTruthy();
    const actions = el.querySelector('.naif-page-header__actions')!;
    expect(Array.from(actions.querySelectorAll('button')).map((b) => b.id)).toEqual([
      'rescan',
      'add',
    ]);
    expect(actions.querySelector('naif-status'), 'the status is not an action').toBeNull();
  });

  it('a header with no kind, icon, label or actions draws only its name', () => {
    const { root } = setup();
    const bare = root.querySelector('#bare')!;
    expect(bare.querySelector('naif-glyph')).toBeNull();
    expect(bare.querySelector('.naif-page-header__label')).toBeNull();
    expect(bare.querySelector('.naif-page-header__actions')!.children.length).toBe(0);
    expect(bare.querySelector('h1')!.textContent!.trim()).toBe('Untitled');
  });

  it('a context alone is the whole label', () => {
    const { fixture, host, el } = setup();
    host.kind.set(null);
    fixture.detectChanges();
    expect(el.querySelector('.naif-page-header__label')!.textContent!.trim()).toBe('DC2');
    expect(el.querySelector('naif-glyph'), 'no kind, no glyph').toBeNull();
  });
});
