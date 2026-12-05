import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifStack, NaifStackItem } from './stack';

@Component({
  imports: [NaifStack, NaifStackItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-stack>
    <div naif-stack-item label="Cluster">DC2.TnD.CL.01</div>
    <div naif-stack-item label="Uptime"><span>201</span> <span>days</span></div>
  </naif-stack>`,
})
class Host {}

@Component({
  imports: [NaifStack, NaifStackItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-stack>
    <div naifStackItem label="Cluster">DC2.TnD.CL.01</div>
    <naif-stack-item label="Uptime">201 days</naif-stack-item>
  </naif-stack>`,
})
class Spelled {}

describe('NaifStack', () => {
  it('is a real description list framed on its own', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-stack')!.classList).toContain('naif-stack');
    expect(el.querySelector('naif-stack > dl.naif-stack__list')).toBeTruthy();
  });

  it('keeps the list’s content model: a div round each dt and dd', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const dl = (fixture.nativeElement as HTMLElement).querySelector('dl')!;
    const rows = [...dl.children];
    expect(rows.length).toBe(2);
    for (const row of rows) {
      expect(row.tagName).toBe('DIV');
      expect(row.classList).toContain('naif-stack__item');
      expect([...row.children].map((c) => c.tagName)).toEqual(['DT', 'DD']);
    }
    expect(rows[0].querySelector('dt.naif-stack__label')!.textContent).toBe('Cluster');
    expect(rows[0].querySelector('dd.naif-stack__value')!.textContent!.trim()).toBe(
      'DC2.TnD.CL.01',
    );
    expect(rows[1].querySelectorAll('dd span').length, 'the value is content').toBe(2);
  });

  it('takes UIStruct’s spellings, and tells in development that the element breaks the list', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Spelled);
    fixture.detectChanges();
    const rows = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.naif-stack__item'),
    ];
    expect(rows.map((r) => r.localName)).toEqual(['div', 'naif-stack-item']);
    expect(rows.map((r) => r.querySelector('dt')!.textContent)).toEqual(['Cluster', 'Uptime']);
    const said = warn.mock.calls.map((c) => String(c[0]));
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('[naif-stack]');
    expect(said[0]).toContain('<div naif-stack-item');
    warn.mockRestore();
    naifForgetWarnings();
  });
});
