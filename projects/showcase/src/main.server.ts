import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { config } from './app/app.config.server';

/**
 * The showcase drawn on the server: every chapter is prerendered at build
 * time, then hydrated in the browser. The showcase draws every component in
 * every state, so this is also the library's check that it renders without a
 * window and hydrates without a mismatch (1.0 path, step 5).
 */
const bootstrap = (context: BootstrapContext) => bootstrapApplication(App, config, context);

export default bootstrap;
