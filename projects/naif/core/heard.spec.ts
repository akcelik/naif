import { Component, output, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { naifHeard } from './heard';

@Component({ selector: 'naif-heard-probe', template: '' })
class Probe {
  readonly retry = output<void>();
  readonly heard = naifHeard(this.retry);
}

@Component({
  imports: [Probe],
  template: `<naif-heard-probe (retry)="count = count + 1" />`,
})
class Bound {
  count = 0;
  readonly probe = viewChild.required(Probe);
}

@Component({ imports: [Probe], template: `<naif-heard-probe />` })
class Unbound {
  readonly probe = viewChild.required(Probe);
}

describe('naifHeard (K-73)', () => {
  it('hears a template binding, and emit still reaches it', () => {
    const fixture = TestBed.createComponent(Bound);
    fixture.detectChanges();
    const probe = fixture.componentInstance.probe();
    expect(probe.heard.observed).toBe(true);
    probe.retry.emit();
    expect(fixture.componentInstance.count).toBe(1);
  });

  it('hears nobody when nothing is bound', () => {
    const fixture = TestBed.createComponent(Unbound);
    fixture.detectChanges();
    expect(fixture.componentInstance.probe().heard.observed).toBe(false);
  });

  it('counts a subscriber in code until it leaves, once', () => {
    const fixture = TestBed.createComponent(Unbound);
    fixture.detectChanges();
    const probe = fixture.componentInstance.probe();
    const first = probe.retry.subscribe(() => undefined);
    const second = probe.retry.subscribe(() => undefined);
    expect(probe.heard.observed).toBe(true);
    first.unsubscribe();
    first.unsubscribe();
    expect(probe.heard.observed).toBe(true);
    second.unsubscribe();
    expect(probe.heard.observed).toBe(false);
  });
});
