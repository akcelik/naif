import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifKind } from '@akcelik/naif/glyph';
import { NaifBadge } from '@akcelik/naif/badge';
import { ɵnaifBreakable as naifBreakable } from '@akcelik/naif/core';
import {
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderCrumbs,
  NaifPageHeaderTitleMeta,
} from './page-header';

@Component({
  imports: [
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderCrumbs,
    NaifPageHeaderTitleMeta,
    NaifBadge,
  ],
  template: `
    <naif-page-header
      [kind]="kind()"
      [context]="context()"
      [label]="label()"
      [level]="level()"
      [size]="size()"
      [divider]="divider()"
      [description]="description()"
      subtitle="Four volumes, 214 VMs"
      title="DC2.TnD.VG.01"
    >
      <nav naifPageHeaderCrumbs id="crumbs">DC2</nav>
      <naif-badge naifPageHeaderTitleMeta status="success">Healthy</naif-badge>
      <button type="button" naifPageHeaderActions id="rescan">Rescan</button>
      <button type="button" naifPageHeaderActions id="add">Add CSV</button>
      <p id="below">Last scan 11:46</p>
    </naif-page-header>
    <naif-page-header id="bare" title="Untitled" />
  `,
})
class Host {
  kind = signal<NaifKind | null>('vg');
  context = signal('DC2');
  label = signal('');
  level = signal<1 | 2 | 3 | 4>(1);
  size = signal<'page' | 'pane'>('page');
  divider = signal(false);
  description = signal('');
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

  it('the title meta sits beside the name, the actions at the end of its row', () => {
    const { el } = setup();
    const name = el.querySelector('.naif-page-header__name')!;
    expect(name.querySelector('naif-badge'), 'status on the name’s line').toBeTruthy();
    const actions = el.querySelector('.naif-page-header__actions')!;
    expect(Array.from(actions.querySelectorAll('button')).map((b) => b.id)).toEqual([
      'rescan',
      'add',
    ]);
    expect(actions.querySelector('naif-badge'), 'the status is not an action').toBeNull();
  });

  it('the crumbs stand over it, anything else under its row', () => {
    const { el } = setup();
    expect(el.firstElementChild?.querySelector('#crumbs'), 'the crumbs come first').not.toBeNull();
    const body = el.querySelector('.naif-page-header__body')!;
    expect(body.querySelector('#below')).not.toBeNull();
    expect(el.lastElementChild, 'the body comes after the bar').toBe(body);
    expect(el.querySelector('.naif-page-header__actions #below')).toBeNull();
  });

  it('a sentence under the title: description, or UIStruct’s subtitle', () => {
    const { fixture, host, el } = setup();
    const said = () => el.querySelector('.naif-page-header__description')?.textContent;
    expect(said()).toBe('Four volumes, 214 VMs');
    host.description.set('Rescanned 11:46');
    fixture.detectChanges();
    expect(said(), 'the canonical name wins').toBe('Rescanned 11:46');
  });

  it('divider and pane mark the header; pane takes the smaller glyph', () => {
    const { fixture, host, el } = setup();
    expect(el.classList).not.toContain('naif-page-header--divider');
    host.divider.set(true);
    host.size.set('pane');
    fixture.detectChanges();
    expect(el.classList).toContain('naif-page-header--divider');
    expect(el.classList).toContain('naif-page-header--pane');
    expect(el.querySelector('naif-glyph')!.classList).not.toContain('naif-glyph--l');
  });

  it('leaves no native tooltip: the title is the header’s words (K-13)', () => {
    const { el } = setup();
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('a header with no kind, icon, label or actions draws only its name', () => {
    const { root } = setup();
    const bare = root.querySelector('#bare')!;
    expect(bare.querySelector('naif-glyph')).toBeNull();
    expect(bare.querySelector('.naif-page-header__label')).toBeNull();
    expect(bare.querySelector('.naif-page-header__actions')!.children.length).toBe(0);
    expect(bare.querySelector('.naif-page-header__description')).toBeNull();
    expect(bare.querySelector('.naif-page-header__body')!.children.length).toBe(0);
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
