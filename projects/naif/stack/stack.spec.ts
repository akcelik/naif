import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
});
