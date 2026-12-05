import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifWatermark } from './watermark';

@Component({
  imports: [NaifWatermark],
  template: `<naif-watermark text="CONFIDENTIAL"><p>content</p></naif-watermark>`,
})
class Host {}

describe('NaifWatermark', () => {
  it('lays a hidden, pointer-transparent layer of the words over its content', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('p')?.textContent).toBe('content');
    const layer = el.querySelector('svg.naif-watermark__layer')!;
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    const pattern = layer.querySelector('pattern')!;
    expect(pattern.getAttribute('width')).toBe('220');
    expect(layer.querySelector('text')?.textContent?.trim()).toBe('CONFIDENTIAL');
    // The rect is filled with this layer's own pattern.
    expect(layer.querySelector('rect')?.getAttribute('fill')).toBe(`url(#${pattern.id})`);
  });

  it('keeps markup in the words as text (no SVG injection)', () => {
    const fixture = TestBed.createComponent(NaifWatermark);
    fixture.componentRef.setInput('text', '<script>x</script>');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('text')?.textContent?.trim()).toBe('<script>x</script>');
  });

  it('takes its slant, spacing and strength', () => {
    const fixture = TestBed.createComponent(NaifWatermark);
    fixture.componentRef.setInput('text', 'INTERNAL');
    fixture.componentRef.setInput('angle', -30);
    fixture.componentRef.setInput('gap', 160);
    fixture.componentRef.setInput('opacity', 0.1);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).querySelector('text')!;
    expect(text.getAttribute('transform')).toBe('rotate(-30 80 80)');
    expect(text.getAttribute('fill-opacity')).toBe('0.1');
  });

  it('takes UIStruct’s fontSize and sets the words in the nearest type role', () => {
    const fixture = TestBed.createComponent(NaifWatermark);
    fixture.componentRef.setInput('text', 'INTERNAL');
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).querySelector('text')!;
    expect(text.hasAttribute('data-naif-type'), '15, a name’s: the default').toBe(false);
    const roles: [number, string | null][] = [
      [10, 'small'],
      [12, 'small'],
      [14, 'body'],
      [15, null],
      [17, 'heading'],
      [24, 'value'],
      [33, 'title'],
      [64, 'kpi'],
    ];
    for (const [px, role] of roles) {
      fixture.componentRef.setInput('fontSize', px);
      fixture.detectChanges();
      expect(text.getAttribute('data-naif-type'), `${px} px`).toBe(role);
    }
    expect(text.hasAttribute('font-size')).toBe(false);
  });
});
