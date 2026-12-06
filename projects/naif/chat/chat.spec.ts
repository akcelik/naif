import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifChatAttachment,
  NaifChatComposer,
  NaifChatMessage,
  NaifChatMessageActions,
  NaifChatThread,
} from './chat';

@Component({
  imports: [NaifChatThread, NaifChatMessage, NaifChatAttachment, NaifChatMessageActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-chat-thread [loading]="busy()" [autoScroll]="auto()">
    <naif-chat-message author="user" [time]="at">Why is HV-DC2-N05 critical?</naif-chat-message>
    <naif-chat-message author="assistant" avatarIcon="ai" [streaming]="streaming()">
      {{ words() }}
      <div naifChatAttachment class="card">Restart the host agent</div>
      <span naifChatMessageActions class="copy">Copy</span>
    </naif-chat-message>
    <naif-chat-message author="system">Conversation started</naif-chat-message>
    <naif-chat-message author="user" name="Ayşe Demir">Thanks</naif-chat-message>
  </naif-chat-thread>`,
})
class Thread {
  busy = signal(false);
  streaming = signal(false);
  auto = signal(true);
  words = signal('Checking the host…');
  at = new Date(Date.UTC(2026, 11, 4, 9, 30));
}

@Component({
  imports: [NaifChatComposer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<naif-chat-composer
    [(value)]="draft"
    placeholder="Ask about this cluster"
    [disabled]="off()"
    [sendDisabled]="hold()"
    [loading]="busy()"
    (send)="sent.push($event)"
    (stop)="stops = stops + 1"
  />`,
})
class Composer {
  draft = signal('');
  off = signal(false);
  hold = signal(false);
  busy = signal(false);
  sent: string[] = [];
  stops = 0;
}

const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};

describe('NaifChatThread and NaifChatMessage', () => {
  afterEach(() => document.body.replaceChildren());

  function thread() {
    const fixture = TestBed.createComponent(Thread);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const messages = () => [...el.querySelectorAll<HTMLElement>('naif-chat-message')];
    return { fixture, host: fixture.componentInstance, el, messages };
  }

  it('is a named, polite log; busy, it says the assistant is typing', () => {
    const { el, fixture, host } = thread();
    const log = el.querySelector('naif-chat-thread')!;
    expect(log.getAttribute('role')).toBe('log');
    expect(log.getAttribute('aria-live')).toBe('polite');
    expect(log.getAttribute('aria-relevant')).toBe('additions');
    expect(log.getAttribute('aria-label')).toBe('Conversation');
    expect(log.querySelector('.naif-chat__typing')).toBeNull();
    host.busy.set(true);
    fixture.detectChanges();
    const typing = log.querySelector('.naif-chat__typing')!;
    expect(typing.getAttribute('role')).toBe('status');
    expect(typing.textContent).toContain('Assistant is typing');
    expect(typing.querySelector('naif-loading-line'), 'the line, not bouncing dots').toBeTruthy();
    expect(log.getAttribute('aria-busy')).toBe('true');
  });

  it('makes each message an article named by its author', () => {
    const { messages } = thread();
    const [user, assistant, system, named] = messages();
    expect(user.getAttribute('role')).toBe('article');
    expect(user.getAttribute('data-author')).toBe('user');
    expect(user.getAttribute('aria-label')).toBe('You');
    expect(assistant.getAttribute('aria-label')).toBe('Assistant');
    expect(system.getAttribute('aria-label')).toBe('System');
    expect(named.getAttribute('aria-label')).toBe('Ayşe Demir');
    expect(named.querySelector('.naif-chat-message__avatar')!.textContent!.trim()).toBe('AD');
    expect(user.querySelector('.naif-chat-message__avatar')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(assistant.querySelector('.naif-chat-message__avatar naif-icon')).toBeTruthy();
    expect(
      system.querySelector('.naif-chat-message__avatar'),
      'a system line has no mark',
    ).toBeNull();
  });

  it('writes the time in the user’s zone, its UTC instant in the tooltip', () => {
    const { messages } = thread();
    const time = messages()[0].querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe('2026-12-04T09:30:00Z');
  });

  it('marks a streaming reply busy and draws the loading line under it', () => {
    const { messages, fixture, host } = thread();
    const assistant = messages()[1];
    expect(assistant.getAttribute('aria-busy')).toBeNull();
    host.streaming.set(true);
    fixture.detectChanges();
    expect(assistant.getAttribute('aria-busy')).toBe('true');
    const line = assistant.querySelector('naif-loading-line')!;
    expect(line.previousElementSibling!.classList).toContain('naif-chat-message__bubble');
  });

  it('puts the card and the actions under the bubble, not in it', () => {
    const { messages } = thread();
    const assistant = messages()[1];
    const bubble = assistant.querySelector('.naif-chat-message__bubble')!;
    expect(bubble.textContent).toContain('Checking the host');
    expect(bubble.querySelector('.card')).toBeNull();
    expect(assistant.querySelector('.naif-chat__attachment.card')).toBeTruthy();
    expect(assistant.querySelector('.naif-chat-message__actions .copy')).toBeTruthy();
    expect(
      assistant.querySelector('.naif-msg__actions .copy'),
      'UIStruct’s class (K-69)',
    ).toBeTruthy();
  });

  describe('following the newest message', () => {
    async function grow() {
      let fire = () => {};
      let disconnected = false;
      class FakeObserver {
        constructor(cb: () => void) {
          fire = cb;
        }
        observe(): void {
          // jsdom lays nothing out; the test fires the change itself.
        }
        disconnect() {
          disconnected = true;
        }
      }
      const previous = (globalThis as Record<string, unknown>)['ResizeObserver'];
      (globalThis as Record<string, unknown>)['ResizeObserver'] = FakeObserver;
      const t = thread();
      await t.fixture.whenStable();
      const log = t.el.querySelector<HTMLElement>('naif-chat-thread')!;
      Object.defineProperty(log, 'scrollHeight', { value: 900, configurable: true });
      Object.defineProperty(log, 'clientHeight', { value: 300, configurable: true });
      return {
        ...t,
        log,
        fire: () => fire(),
        disconnected: () => disconnected,
        restore: () => ((globalThis as Record<string, unknown>)['ResizeObserver'] = previous),
      };
    }

    it('keeps the end in view, unless the reader scrolled up', async () => {
      const t = await grow();
      try {
        t.log.scrollTop = 0;
        t.fire();
        expect(t.log.scrollTop).toBe(900);
        t.log.scrollTop = 100;
        t.log.dispatchEvent(new Event('scroll'));
        t.fire();
        expect(t.log.scrollTop, 'the reader is reading').toBe(100);
        t.log.scrollTop = 600;
        t.log.dispatchEvent(new Event('scroll'));
        t.fire();
        expect(t.log.scrollTop).toBe(900);
        t.fixture.destroy();
        expect(t.disconnected()).toBe(true);
      } finally {
        t.restore();
      }
    });

    it('leaves the scroll alone with autoScroll off', async () => {
      const t = await grow();
      try {
        t.host.auto.set(false);
        t.fixture.detectChanges();
        t.log.scrollTop = 0;
        t.fire();
        expect(t.log.scrollTop).toBe(0);
      } finally {
        t.restore();
      }
    });
  });
});

describe('NaifChatComposer', () => {
  afterEach(() => document.body.replaceChildren());

  function composer() {
    const fixture = TestBed.createComponent(Composer);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const field = () => el.querySelector<HTMLTextAreaElement>('textarea')!;
    const button = () => el.querySelector<HTMLButtonElement>('.naif-chat-composer__send')!;
    const type = (words: string) => {
      field().value = words;
      field().dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, el, field, button, type };
  }

  it('names its field and button, and holds the draft two-way', () => {
    const { el, field, button, type, host } = composer();
    const label = el.querySelector('label')!;
    expect(label.getAttribute('for')).toBe(field().id);
    expect(label.textContent!.trim()).toBe('Message');
    expect(field().getAttribute('placeholder')).toBe('Ask about this cluster');
    expect(button().getAttribute('aria-label')).toBe('Send');
    expect(button().hasAttribute('title')).toBe(false);
    type('Show the hosts in DC2');
    expect(host.draft()).toBe('Show the hosts in DC2');
  });

  it('sends on Enter, clears the draft and keeps the focus', () => {
    const { field, type, host, fixture } = composer();
    type('  List volumes over 80%  ');
    field().focus();
    const enter = key(field(), 'Enter');
    fixture.detectChanges();
    expect(enter.defaultPrevented).toBe(true);
    expect(host.sent).toEqual(['List volumes over 80%']);
    expect(host.draft()).toBe('');
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
  });

  it('breaks a line on Shift+Enter, and never sends mid-composition', () => {
    const { field, type, host } = composer();
    type('First line');
    expect(key(field(), 'Enter', { shiftKey: true }).defaultPrevented).toBe(false);
    field().dispatchEvent(new CompositionEvent('compositionstart'));
    key(field(), 'Enter');
    expect(host.sent).toEqual([]);
    field().dispatchEvent(new CompositionEvent('compositionend'));
    key(field(), 'Enter');
    expect(host.sent).toEqual(['First line']);
  });

  it('will not send an empty draft', () => {
    const { button, type, host, fixture } = composer();
    expect(button().disabled).toBe(true);
    type('   ');
    expect(button().disabled).toBe(true);
    button().click();
    expect(host.sent).toEqual([]);
    type('Go');
    fixture.detectChanges();
    expect(button().disabled).toBe(false);
  });

  it('holds sending with sendDisabled while the field stays open; disabled holds both', () => {
    const { button, field, type, host, fixture } = composer();
    host.hold.set(true);
    type('Next question');
    expect(field().disabled).toBe(false);
    expect(button().disabled).toBe(true);
    key(field(), 'Enter');
    expect(host.sent).toEqual([]);
    host.off.set(true);
    fixture.detectChanges();
    expect(field().disabled).toBe(true);
  });

  it('turns its button to Stop while a reply streams; Enter never sends then', () => {
    const { button, field, type, host, fixture } = composer();
    type('Draft');
    host.busy.set(true);
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('Stop');
    expect(button().disabled).toBe(false);
    expect(button().classList, 'UIStruct’s classes (K-69)').toContain('naif-composer__send--stop');
    expect(button().classList).toContain('naif-composer__send');
    key(field(), 'Enter');
    expect(host.sent).toEqual([]);
    button().click();
    expect(host.stops).toBe(1);
    expect(host.draft(), 'the draft stays').toBe('Draft');
  });
});

describe("UIStruct's busy", () => {
  it('stands in for loading on the thread and the composer; loading wins', () => {
    const thread = TestBed.createComponent(NaifChatThread);
    thread.componentRef.setInput('busy', true);
    thread.detectChanges();
    const log = thread.nativeElement as HTMLElement;
    expect(log.getAttribute('aria-busy')).toBe('true');
    thread.componentRef.setInput('loading', false);
    thread.detectChanges();
    expect(log.getAttribute('aria-busy')).toBeNull();

    const composer = TestBed.createComponent(NaifChatComposer);
    composer.componentRef.setInput('busy', true);
    composer.detectChanges();
    const button = (composer.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Stop');
  });
});
