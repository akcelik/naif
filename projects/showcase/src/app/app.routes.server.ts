import { RenderMode, ServerRoute } from '@angular/ssr';

/** Every chapter is a page of its own, written at build time. */
export const serverRoutes: ServerRoute[] = [{ path: '**', renderMode: RenderMode.Prerender }];
