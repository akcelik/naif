import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NaifTask, NaifTasks } from '@akcelik/naif/shell';
import { NaifNotificationCenter } from './notification-center';

@Component({
  imports: [NaifNotificationCenter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-notification-center
      title="Results"
      [maxItems]="3"
      (activated)="opened.push($event)"
    />
    <button id="elsewhere">Elsewhere</button>`,
})
class Host {
  opened: NaifTask[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const tasks = TestBed.inject(NaifTasks);
  const settle = () => fixture.detectChanges();
  const bell = () => el.querySelector<HTMLButtonElement>('.naif-notification-center__bell')!;
  const panel = () => el.querySelector<HTMLElement>('[role="dialog"]')!;
  const items = () => [
    ...el.querySelectorAll<HTMLButtonElement>('.naif-notification-center__item'),
  ];
  return { fixture, host: fixture.componentInstance, el, tasks, settle, bell, panel, items };
}

const key = (k: string, target: Element | null = document.activeElement) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  target!.dispatchEvent(event);
  return event;
};

describe('NaifNotificationCenter', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a bell that opens a named, non-modal panel', async () => {
    const { bell, panel, el } = await setup();
    expect(el.querySelector('naif-notification-center')!.hasAttribute('title')).toBe(false);
    expect(bell().getAttribute('aria-label')).toBe('Results');
    expect(bell().getAttribute('aria-haspopup')).toBe('dialog');
    expect(bell().getAttribute('aria-expanded')).toBe('false');
    expect(bell().getAttribute('aria-controls')).toBe(panel().id);
    expect(panel().getAttribute('aria-modal')).toBeNull();
    const heading = el.querySelector(`#${panel().getAttribute('aria-labelledby')}`)!;
    expect(heading.textContent!.trim()).toBe('Results');
    expect(heading.getAttribute('lang')).toBe('en');
  });

  it('says whether it is open, read-only: toggle() and close() open and close it', async () => {
    const { fixture, bell, settle } = await setup();
    const center = fixture.debugElement
      .query(By.directive(NaifNotificationCenter))
      .injector.get(NaifNotificationCenter);
    expect('set' in center.open, 'not opened from outside, past its layer').toBe(false);
    center.toggle();
    settle();
    expect(center.open()).toBe(true);
    expect(bell().getAttribute('aria-expanded')).toBe('true');
    center.close();
    settle();
    expect(center.open()).toBe(false);
  });

  it('counts the ended work not yet seen, never the running', async () => {
    const { tasks, settle, bell } = await setup();
    const running = tasks.add({ name: 'Live migration', object: 'SQL-PRD-01 → HV-DC2-N01' });
    settle();
    expect(bell().querySelector('.naif-notification-center__count')).toBeNull();
    running.finish('2 m 14 s');
    tasks.add({ name: 'Storage rescan' }).finish();
    settle();
    const count = bell().querySelector('.naif-notification-center__count')!;
    expect(count.textContent!.trim()).toBe('2');
    expect(count.getAttribute('aria-hidden')).toBe('true');
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 2 unread');
    expect(count.classList).not.toContain('naif-notification-center__count--critical');
    tasks.add({ name: 'Remediation', object: 'HV-DC2-N05' }).fail('host did not answer');
    settle();
    expect(count.classList, 'a failure among them').toContain(
      'naif-notification-center__count--critical',
    );
  });

  it('lists the results newest first, at most maxItems, with what and when', async () => {
    const { tasks, settle, bell, items, panel } = await setup();
    for (const name of ['Checkpoint', 'Live migration', 'Storage rescan', 'Remediation'])
      tasks.add({ name, object: 'SQL-PRD-01' }).finish('done in 4 s');
    settle();
    bell().click();
    settle();
    expect(bell().getAttribute('aria-expanded')).toBe('true');
    expect(panel().hidden).toBe(false);
    expect(items().length).toBe(3);
    const first = items()[0];
    expect(first.textContent).toContain('Remediation');
    expect(first.querySelector('.naif-notification-center__object')!.textContent).toBe(
      'SQL-PRD-01',
    );
    expect(first.querySelector('.naif-badge')!.classList).toContain('naif-badge--success');
    const time = first.querySelector('time')!;
    expect(time.getAttribute('datetime')).toMatch(/Z$/);
    expect(first.classList).toContain('naif-notification-center__item--unread');
    expect(document.activeElement, 'focus on the first result').toBe(first);
  });

  it('marks a result read when pressed, says activated and closes to the bell', async () => {
    const { tasks, settle, bell, items, host } = await setup();
    const job = tasks.add({ name: 'Live migration' });
    job.finish();
    settle();
    bell().click();
    settle();
    items()[0].click();
    settle();
    expect(host.opened.map((t) => t.id)).toEqual([job.id]);
    expect(tasks.isRead(job.id)).toBe(true);
    expect(bell().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bell());
    expect(bell().querySelector('.naif-notification-center__count')).toBeNull();
  });

  it('marks all read and clears all, on the shared list', async () => {
    const { tasks, settle, bell, panel, items } = await setup();
    tasks.add({ name: 'Live migration' }).finish();
    tasks.add({ name: 'Storage rescan' }).fail();
    const running = tasks.add({ name: 'Checkpoint' });
    settle();
    bell().click();
    settle();
    const [markAll, clear] = [...panel().querySelectorAll<HTMLButtonElement>('.naif-button')];
    expect(markAll.textContent!.trim()).toBe('Mark all read');
    markAll.click();
    settle();
    expect(tasks.unread().length).toBe(0);
    expect(items()[0].classList).not.toContain('naif-notification-center__item--unread');
    expect(clear.textContent!.trim()).toBe('Clear all');
    clear.click();
    settle();
    expect(
      tasks.all().map((t) => t.id),
      'running work stays',
    ).toEqual([running.id]);
    expect(panel().querySelector('naif-empty-state')!.textContent).toContain('No notifications');
    expect(document.activeElement).toBe(panel());
  });

  it('an empty emptyText says nothing, as UIStruct drew (K-73)', async () => {
    const fixture = TestBed.createComponent(NaifNotificationCenter);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.toggle();
    fixture.detectChanges();
    const panel = (fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]')!;
    expect(panel.querySelector('naif-empty-state')?.textContent).toContain('No notifications');
    fixture.componentRef.setInput('emptyText', '');
    fixture.detectChanges();
    expect(panel.querySelector('naif-empty-state')).toBeNull();
  });

  it('closes on Esc back to the bell, and on a press outside', async () => {
    const { settle, bell, panel, el } = await setup();
    bell().click();
    settle();
    expect(document.activeElement, 'nothing yet: the panel itself').toBe(panel());
    const esc = key('Escape');
    settle();
    expect(esc.defaultPrevented).toBe(true);
    expect(bell().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bell());
    bell().click();
    settle();
    el.querySelector('#elsewhere')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    settle();
    expect(bell().getAttribute('aria-expanded')).toBe('false');
  });

  it('draws its panel open in the page with inline, leaving the focus alone', async () => {
    @Component({
      imports: [NaifNotificationCenter],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<naif-notification-center inline />`,
    })
    class Inline {}
    const fixture = TestBed.createComponent(Inline);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const panel = el.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(panel.hidden).toBe(false);
    expect(panel.classList).toContain('naif-layer--inline');
    expect(el.querySelector('.naif-notification-center__bell')!.getAttribute('aria-expanded')).toBe(
      'true',
    );
    expect(panel.contains(document.activeElement)).toBe(false);
  });
});
