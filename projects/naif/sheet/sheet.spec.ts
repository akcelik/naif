import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifSheet, NaifSheetActions, NaifSheetFooter, NaifSheetRow } from './sheet';

@Component({
  imports: [NaifSheet, NaifSheetActions, NaifSheetFooter, NaifSheetRow],
  template: `
    <naif-sheet class="full" title="Recent activity" [description]="note()">
      <button type="button" naifSheetActions>View all</button>
      <ul>
        <li naifSheetRow>11:40 · Reconciled</li>
        <li naifSheetRow>11:32 · Rescanned</li>
      </ul>
      <naif-sheet-footer>2 of 128</naif-sheet-footer>
    </naif-sheet>
    <naif-sheet class="h2" title="Volumes" [level]="2"><p>rows</p></naif-sheet>
    <naif-sheet class="ctx" title="Hosts" context="DC2.TnD.CL.01"><p>rows</p></naif-sheet>
    <naif-sheet class="bare"><p>just rows</p></naif-sheet>
  `,
})
class Host {
  note = signal('');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const sheet = (name: string) => el.querySelector(`naif-sheet.${name}`) as HTMLElement;
  return { fixture, sheet };
}

describe('NaifSheet', () => {
  it('has no line round it: a transparent edge, lifted by the sheet shadow (K-80)', () => {
    const { sheet } = setup();
    const style = getComputedStyle(sheet('full'));
    expect(style.borderTopColor).toBe('rgba(0, 0, 0, 0)');
    expect(style.getPropertyValue('box-shadow')).toBe('var(--nf-sheet-shadow)');
  });
  it('is the data surface: the sheet class on its host', () => {
    const { sheet } = setup();
    expect(sheet('full').classList).toContain('naif-sheet');
  });

  it('names its group with a real heading in the band head, h3 by default', () => {
    const { sheet } = setup();
    const band = sheet('full').querySelector('.naif-sheet__band') as HTMLElement;
    expect(band, 'a band head').not.toBeNull();
    const heading = band.querySelector('h3');
    expect(heading?.textContent?.trim()).toBe('Recent activity');
    expect(heading?.classList).toContain('naif-sheet__heading');
  });

  it('leaves no native tooltip: the title is the band heading (K-13)', () => {
    const { sheet } = setup();
    expect(sheet('full').hasAttribute('title')).toBe(false);
  });

  it('keeps an identifier after the name in its own case (K-16)', () => {
    const { sheet } = setup();
    const h = sheet('ctx').querySelector('h3')!;
    expect(h.textContent!.replace(/\s+/g, ' ').trim()).toBe('Hosts · DC2.TnD.CL.01');
    expect(h.querySelector('.naif-sheet__context')!.textContent).toBe(' · DC2.TnD.CL.01');
  });

  it('takes the heading level it is given', () => {
    const { sheet } = setup();
    expect(sheet('h2').querySelector('h2')?.textContent?.trim()).toBe('Volumes');
    expect(sheet('h2').querySelector('h3'), 'not also an h3').toBeNull();
  });

  it('puts the actions at the right end of the band, after the description', () => {
    const { sheet } = setup();
    const aside = sheet('full').querySelector('.naif-sheet__band .naif-sheet__aside')!;
    const button = aside.querySelector('button') as HTMLElement;
    expect(button?.textContent?.trim()).toBe('View all');
    expect(button.classList).toContain('naif-sheet__actions');
    expect(aside.firstElementChild?.classList, 'the description comes first').toContain(
      'naif-sheet__description',
    );
  });

  it('says a description politely in the band', () => {
    const { fixture, sheet } = setup();
    const note = sheet('full').querySelector('.naif-sheet__description') as HTMLElement;
    expect(note.getAttribute('aria-live')).toBe('polite');
    expect(note.textContent?.trim()).toBe('');
    fixture.componentInstance.note.set('Refreshing…');
    fixture.detectChanges();
    expect(note.textContent?.trim()).toBe('Refreshing…');
  });

  it('closes with a band footer after the rows', () => {
    const { sheet } = setup();
    const full = sheet('full');
    const footer = full.querySelector('naif-sheet-footer') as HTMLElement;
    expect(footer.classList).toContain('naif-sheet-footer');
    expect(footer.textContent?.trim()).toBe('2 of 128');
    expect(full.lastElementChild, 'the footer is last').toBe(footer);
  });

  it('rows carry the row class: edge to edge on line-row', () => {
    const { sheet } = setup();
    const rows = sheet('full').querySelectorAll('li');
    expect(rows.length).toBe(2);
    for (const row of Array.from(rows)) expect(row.classList).toContain('naif-sheet-row');
  });

  it('without a title, a description or actions there is no band head', () => {
    const { sheet } = setup();
    expect(sheet('bare').querySelector('.naif-sheet__band')).toBeNull();
    expect(sheet('bare').textContent?.trim()).toBe('just rows');
  });
});
