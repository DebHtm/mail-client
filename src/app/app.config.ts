import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import uk from '@angular/common/locales/uk';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';
import { LocalizedTitle } from './shared/i18n/localized-title';

registerLocaleData(uk);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    { provide: TitleStrategy, useClass: LocalizedTitle },
  ],
};
