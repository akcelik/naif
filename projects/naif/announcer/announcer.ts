import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, OnDestroy, PLATFORM_ID, inject } from '@angular/core';

type Politeness = 'polite' | 'assertive';

/** A moment after the region is emptied: the same words twice are said twice. */
const DELAY = 50;
/** Said words do not wait in the region for the next screen reader user to find. */
const LIFETIME = 10_000;

/** Seen by no one, heard by a screen reader: the usual visually hidden box. */
const HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;' +
  'overflow:hidden;clip-path:inset(50%);white-space:nowrap;';

/**
 * Says a change that has no words on screen to a screen reader: "12 rows
 * loaded", "Snapshot created" (UIStruct `StrctAnnouncer`).
 *
 *   private readonly announcer = inject(NaifAnnouncer);
 *   this.announcer.announce('12 rows loaded');
 *   this.announcer.announce('Disk failure on HV-N02', 'assertive');
 *
 * One hidden live region a politeness, made with the service: a screen
 * reader only hears a region it already knows. Each message empties its
 * region first, so the same words twice are said twice; ten seconds later
 * they are taken away. While a modal dialog is open the regions stand in it,
 * as everything outside a modal dialog is inert. In the server's render it
 * says nothing.
 *
 * A component with words of its own keeps its own polite line in its own
 * place (a grid's count, a chart's summary); this is for what has none. A
 * list being reordered speaks through it.
 */
@Injectable({ providedIn: 'root' })
export class NaifAnnouncer implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly regions = new Map<Politeness, HTMLElement>();
  private readonly clearTimers = new Map<Politeness, ReturnType<typeof setTimeout>>();
  private readonly sayTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    if (!this.browser) return;
    this.region('polite');
    this.region('assertive');
  }

  /** Say `message`: `polite` waits for a pause in what is being read, `assertive` interrupts it. */
  announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
    if (!this.browser) return;
    const region = this.region(politeness);
    const home = this.home();
    if (region.parentNode !== home) home.appendChild(region);
    region.textContent = '';
    const say = setTimeout(() => {
      this.sayTimers.delete(say);
      region.textContent = message;
    }, DELAY);
    this.sayTimers.add(say);
    // Each region keeps its own clock: a later assertive message does not
    // leave a polite one standing.
    clearTimeout(this.clearTimers.get(politeness));
    this.clearTimers.set(
      politeness,
      setTimeout(() => (region.textContent = ''), DELAY + LIFETIME),
    );
  }

  ngOnDestroy(): void {
    for (const timer of this.sayTimers) clearTimeout(timer);
    for (const timer of this.clearTimers.values()) clearTimeout(timer);
    this.sayTimers.clear();
    this.clearTimers.clear();
    for (const region of this.regions.values()) region.remove();
    this.regions.clear();
  }

  private region(politeness: Politeness): HTMLElement {
    let region = this.regions.get(politeness);
    if (!region) {
      region = this.doc.createElement('div');
      region.className = 'naif-announcer';
      region.setAttribute('aria-live', politeness);
      region.setAttribute('aria-atomic', 'true');
      region.style.cssText = HIDDEN;
      this.doc.body.appendChild(region);
      this.regions.set(politeness, region);
    }
    return region;
  }

  /** The open modal dialog on top, whose outside is inert; else the body. */
  private home(): HTMLElement {
    const open = [...this.doc.querySelectorAll<HTMLDialogElement>('dialog[open]')];
    for (let i = open.length - 1; i >= 0; i--) if (isModal(open[i])) return open[i];
    return this.doc.body;
  }
}

function isModal(dialog: HTMLDialogElement): boolean {
  try {
    return dialog.matches(':modal');
  } catch {
    return false;
  }
}
