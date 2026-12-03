import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NaifDensity, NaifDensityMode, NaifTheme, NaifThemeMode } from '@akcelik/naif';
import { PHASES, TABS, Tab } from './catalog';

/**
 * The showcase is a book (decision K-12). One bar holds the mark, the
 * chapters that are written, the theme and the density; where you are is a nokta — the
 * status dot — before the word, never a box or an underline. Chapters still
 * to come are not listed: the Yol page says where the path stands. Every
 * page closes with a ketebe, the scribe's colophon.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink],
  template: `
    <a class="skip" href="#main">İçeriğe geç</a>
    <header class="bar">
      <div class="bar__in">
        <a class="mark" routerLink="/">
          <svg class="mark__elif" viewBox="6.2 1 4.6 14" aria-hidden="true" focusable="false">
            <path
              d="M10.3 1.5C9.8 2.3 8.7 2.8 7.5 3L6.7 3.9C7.1 4.2 7.3 4.7 7.3 5.6C7.4 8.8 7.3 11.9 7.1 14.5L9.1 14.1C9.4 10.6 9.8 6.2 10.3 1.5Z"
            />
          </svg>
          <span>Naif</span>
        </a>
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
        <div class="mode" role="group" aria-label="Tema">
          @for (m of modes; track m.id) {
            <button
              type="button"
              class="mode__opt"
              [class.is-on]="theme.mode() === m.id"
              [attr.aria-pressed]="theme.mode() === m.id"
              (click)="setMode(m.id)"
            >
              <span class="nokta" aria-hidden="true"></span>{{ m.label }}
            </button>
          }
        </div>
        <div class="mode" role="group" aria-label="Yoğunluk">
          @for (d of densities; track d.id) {
            <button
              type="button"
              class="mode__opt"
              [class.is-on]="density.mode() === d.id"
              [attr.aria-pressed]="density.mode() === d.id"
              (click)="density.set(d.id)"
            >
              <span class="nokta" aria-hidden="true"></span>{{ d.label }}
            </button>
          }
        </div>
      </div>
    </header>
    <main id="main" class="main" tabindex="-1">
      <router-outlet />
    </main>
    <footer class="ketebe">
      <span class="ketebe__nokta" aria-hidden="true"></span>
      <p class="nf-label">Ketebe</p>
      <p class="ketebe__text">Naif, çizgi dili · {{ path }} · MIT lisansı</p>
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
       sideways) it scrolls away with the page rather than cover half of it. */
    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--nf-surface-ground);
    }
    @media (max-height: 520px) {
      .bar {
        position: static;
      }
    }
    /* Two lines, like a book's running head: the mark and the settings,
       then the chapters under them — the chapters grow with every phase
       and never have to be cut. */
    .bar__in {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 48px;
      max-width: 1280px;
      margin: 0 auto;
      padding: 16px clamp(24px, 6vw, 80px) 6px;
    }
    .mark {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--nf-text-primary);
      font: var(--nf-type-name);
      text-decoration: none;
      white-space: nowrap;
      margin-inline-end: auto;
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
    .nav {
      display: flex;
      flex-wrap: wrap;
      order: 3;
      flex-basis: 100%;
      gap: 0 28px;
      min-width: 0;
      margin-top: 6px;
    }
    .nav__item,
    .mode__opt {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
      border: 0;
      background: none;
      color: var(--nf-text-tertiary);
      font: var(--nf-type-control);
      font-weight: 400;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
    }
    .nav__item:hover,
    .mode__opt:hover,
    .nav__item.is-here,
    .mode__opt.is-on {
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
    .is-here .nokta,
    .is-on .nokta {
      background: var(--nf-text-primary);
    }
    .nav__item:focus-visible,
    .mode__opt:focus-visible {
      outline: 1px solid transparent;
      box-shadow: var(--nf-focus-halo);
    }
    .mode {
      display: flex;
      gap: 20px;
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
      .is-on .nokta,
      .ketebe__nokta {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class App {
  protected readonly theme = inject(NaifTheme);
  protected readonly density = inject(NaifDensity);
  private readonly router = inject(Router);
  /** Written chapters, then the path itself. */
  protected readonly tabs: Tab[] = [
    ...TABS.filter((t) => t.id !== 'durum' && t.progress !== 'pending'),
    ...TABS.filter((t) => t.id === 'durum'),
  ];
  protected readonly modes: { id: NaifThemeMode; label: string }[] = [
    { id: 'light', label: 'Açık' },
    { id: 'dark', label: 'Koyu' },
    { id: 'system', label: 'Sistem' },
  ];
  protected readonly densities: { id: NaifDensityMode; label: string }[] = [
    { id: 'comfortable', label: 'Rahat' },
    { id: 'compact', label: 'Sık' },
  ];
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

  protected setMode(mode: NaifThemeMode): void {
    this.theme.set(mode);
  }
}
