import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The chapters are prerendered (main.server.ts); the browser takes over
    // the drawn page instead of drawing it again, and replays a click made
    // before it was ready.
    provideClientHydration(withEventReplay()),
    // A link to a bâb (/kontroller#segmented) opens at it, and back returns
    // to where the reader was.
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
  ],
};
