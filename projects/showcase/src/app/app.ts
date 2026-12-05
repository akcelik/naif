import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  NaifDensity,
  NaifDensityMode,
  NaifSegmented,
  NaifSegmentedOption,
  NaifThemeService,
  NaifThemeMode,
} from '@akcelik/naif';
import { PHASES, TABS, Tab } from './catalog';
import { AppSearch } from './ui/search';
import { NAIF_NPM, NAIF_RELEASE, NAIF_REPO, NAIF_VERSION } from './release';

/**
 * The showcase is a book (decision K-12). One bar holds the mark, the
 * chapters that are written, and the reader's settings: the theme — Şems,
 * Kamer or the system's — and the density. Where you are is a nokta, the
 * status dot, before the word, never a box or an underline; a setting is a
 * Naif segmented control of glyph circles, so a place and a setting never
 * look alike (K-32, K-33).
 * The search opens from the far end too, before the settings: a word with
 * its glyph, neither a place nor a setting; / or Ctrl+K from anywhere.
 * Chapters still to come are not listed: the Yol page says where the path
 * stands. Every page closes with a ketebe, the scribe's colophon.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, NaifSegmented, AppSearch],
  template: `
    <a class="skip" href="#main">İçeriğe geç</a>
    <header class="bar">
      <div class="bar__in">
        <div class="brand">
          <a class="mark" routerLink="/">
            <svg class="mark__elif" viewBox="6.2 1 4.6 14" aria-hidden="true" focusable="false">
              <path
                d="M10.3 1.5C9.8 2.3 8.7 2.8 7.5 3L6.7 3.9C7.1 4.2 7.3 4.7 7.3 5.6C7.4 8.8 7.3 11.9 7.1 14.5L9.1 14.1C9.4 10.6 9.8 6.2 10.3 1.5Z"
              />
            </svg>
            <svg class="mark__word" viewBox="0 0 27.3 11.1" role="img" aria-label="Naif">
              <path d="M0 0H1.183L6.5 8.417V0H7.5V10H6.317L1 1.583V10H0Z" />
              <circle cx="19.5" cy="1.4" r="0.8" />
              <g fill="none" stroke="currentColor" stroke-width="1">
                <circle cx="12.95" cy="6.75" r="2.75" />
                <path
                  d="M15.7 3.5V10M19.5 3.5V10M24.4 10V2.8A2.3 2.3 0 0 1 26.7 0.5H27.3M22.8 4H26.6"
                />
              </g>
            </svg>
          </a>
          <!-- The edition and the press, as a book's imprint: neither a place
               nor a setting, so in the quiet ink of a note (K-49). -->
          <p class="imprint" lang="en">
            <a [href]="release" [attr.aria-label]="'Naif ' + version + ', release notes'">{{
              version
            }}</a>
            <a [href]="repo">GitHub</a>
          </p>
        </div>
        <div class="settings">
          <app-search />
          <naif-segmented
            ariaLabel="Tema"
            iconOnly
            round
            [options]="modes"
            [value]="theme.choice()"
            (valueChange)="$event && theme.setMode($event)"
          />
          <naif-segmented
            ariaLabel="Yoğunluk"
            iconOnly
            round
            [options]="densities"
            [value]="density.mode()"
            (valueChange)="$event && density.set($event)"
          />
        </div>
        <nav class="nav" aria-label="Bölümler">
          @for (tab of tabs; track tab.id) {
            <a
              class="nav__item"
              [class.is-here]="tab.id === activeTab()"
              [routerLink]="tab.id === 'giris' ? '/' : '/' + tab.id"
              [attr.aria-current]="tab.id === activeTab() ? 'page' : null"
              ><span class="nokta" aria-hidden="true"></span>{{ tab.label }}</a
            >
          }
        </nav>
      </div>
    </header>
    <main id="main" class="main" tabindex="-1">
      <router-outlet />
    </main>
    <footer class="ketebe">
      <span class="ketebe__nokta" aria-hidden="true"></span>
      <p class="nf-label">Ketebe</p>
      <p class="ketebe__text">Naif {{ version }}, çizgi dili · {{ path }} · MIT lisansı</p>
      <p class="ketebe__text">
        <a [href]="repo">GitHub</a> · <a [href]="npm">npm</a> ·
        <a [href]="release">{{ version }} sürüm notları</a>
      </p>
    </footer>
  `,
  styles: `
    :host {
      display: block;
    }
    .skip {
      position: absolute;
      left: 8px;
      top: -48px;
      z-index: 20;
      padding: 6px 10px;
      background: var(--nf-fill-plate);
      color: var(--nf-text-primary);
    }
    .skip:focus {
      top: 8px;
    }

    /* The bar: paper on paper, no rule under it. It stays at the top while
       the window has room for it; in a short one (400% zoom, a phone held
       sideways) or a narrow one, where the chapters take four lines, it
       scrolls away with the page rather than cover a third of it. */
    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--nf-surface-ground);
    }
    @media (max-height: 520px), (max-width: 600px) {
      .bar {
        position: static;
      }
    }
    /* Two lines, like a book's running head. Above: the mark, and at the
       far end the reader's settings. Under them: the chapters, which grow
       with every phase and never have to be cut. A place and a setting do
       not speak alike (K-32): a chapter is a word on the paper, the nokta
       before it says where you are; a setting is a control, felt as plates
       (K-8), its choice the plate's tint. */
    .bar__in {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 48px;
      max-width: 1280px;
      margin: 0 auto;
      padding: 16px clamp(24px, 6vw, 80px) 6px;
    }
    .brand {
      display: flex;
      align-items: flex-end;
      gap: 16px;
      margin-inline-end: auto;
    }
    .mark {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      color: var(--nf-text-primary);
      text-decoration: none;
    }
    /* The imprint: the version (to its release notes) and the press (the
       repository), on the mark's baseline in a note's ink. */
    .imprint {
      display: flex;
      gap: 12px;
      margin: 0;
      font: var(--nf-type-small);
      line-height: 1;
      color: var(--nf-text-tertiary);
    }
    .imprint a,
    .ketebe a {
      color: inherit;
      text-decoration: none;
    }
    .imprint a:first-child {
      font-family: var(--nf-font-mono);
    }
    .imprint a:hover,
    .ketebe a:hover {
      color: var(--nf-text-primary);
    }
    /* The mark is the letter elif, as the naskh pen writes it: the head the
       pen turns at the top, the stem thinning as it comes down (K-31). Drawn
       in the text's own colour, so the theme and forced colours carry it. */
    .mark__elif {
      display: block;
      height: 20px;
      width: auto;
      fill: currentColor;
    }
    /* The name is drawn too, with the same care and a lighter hand (K-34):
       thin single-weight letters, the capital 10 px — the chapters' own —
       with a short lowercase, on the elif's baseline,
       as if written on one line with it; the i's dot is the nokta. Its
       viewBox keeps a unit under the baseline, where the elif's cut ends. */
    .mark__word {
      display: block;
      height: 11px;
      width: auto;
      fill: currentColor;
      overflow: visible;
    }
    /* The reader's tools at the far end of the first line: the search, then
       the settings — theme and density, two rows of circles (K-33), their
       words in the tooltips. In a narrow bar the search shows its glyph
       alone, and the tools take one line under the mark. */
    .settings {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px 16px;
      margin-inline-start: auto;
    }
    .nav {
      display: flex;
      flex-wrap: wrap;
      order: 3;
      flex-basis: 100%;
      gap: 0 28px;
      min-width: 0;
      margin-top: 2px;
    }
    .nav__item {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
      color: var(--nf-text-tertiary);
      font: var(--nf-type-control);
      font-weight: 400;
      text-decoration: none;
      white-space: nowrap;
    }
    .nav__item:hover,
    .nav__item.is-here {
      color: var(--nf-text-primary);
    }
    /* Where you are: a nokta before the word. The place is kept for it on
       every item, so nothing moves when it comes. */
    .nokta {
      flex: none;
      width: var(--nf-dot);
      height: var(--nf-dot);
      border-radius: 50%;
    }
    .is-here .nokta {
      background: var(--nf-text-primary);
    }
    .nav__item:focus-visible {
      outline: 1px solid transparent;
      box-shadow: var(--nf-focus-halo);
    }

    .main {
      display: block;
    }
    .main:focus {
      outline: none;
    }

    /* Ketebe: the colophon, where a scribe set down the work's end. */
    .ketebe {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      padding: 128px 24px 96px;
      text-align: center;
    }
    .ketebe__nokta {
      width: var(--nf-dot);
      height: var(--nf-dot);
      border-radius: 50%;
      background: var(--nf-text-primary);
    }
    .ketebe__text {
      margin: 0;
      font: var(--nf-type-small);
      color: var(--nf-text-tertiary);
    }

    @media (max-width: 600px) {
      .bar__in {
        gap: 0 24px;
      }
    }
    @media (forced-colors: active) {
      .bar {
        border-bottom: 1px solid CanvasText;
      }
      .is-here .nokta,
      .ketebe__nokta {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class App {
  protected readonly theme = inject(NaifThemeService);
  protected readonly density = inject(NaifDensity);
  private readonly router = inject(Router);
  /** Written chapters, then the path itself. */
  protected readonly tabs: Tab[] = [
    ...TABS.filter((t) => t.id !== 'durum' && t.progress !== 'pending'),
    ...TABS.filter((t) => t.id === 'durum'),
  ];
  /** The themes by their old names: the sun and the moon (K-32). */
  protected readonly modes: NaifSegmentedOption<NaifThemeMode>[] = [
    { value: 'light', label: 'Şems', icon: 'sun' },
    { value: 'dark', label: 'Kamer', icon: 'moon' },
    { value: 'system', label: 'Sistem', icon: 'monitor' },
  ];
  protected readonly densities: NaifSegmentedOption<NaifDensityMode>[] = [
    { value: 'comfortable', label: 'Rahat', icon: 'density-comfortable' },
    { value: 'compact', label: 'Sık', icon: 'density-compact' },
  ];
  protected readonly version = NAIF_VERSION;
  protected readonly release = NAIF_RELEASE;
  protected readonly repo = NAIF_REPO;
  protected readonly npm = NAIF_NPM;
  protected readonly path = (() => {
    const done = PHASES.filter((p) => p.progress === 'done').length;
    const active = PHASES.find((p) => p.progress === 'active');
    return `${done} faz tamam${active ? `, Faz ${active.id} sürüyor` : ''}`;
  })();

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly activeTab = computed(() => {
    const segment = this.url().split(/[/#?]/)[1] ?? '';
    return segment || 'giris';
  });
}
