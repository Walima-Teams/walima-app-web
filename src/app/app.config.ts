import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { providePrimeNG } from 'primeng/config';
import { MessageService } from 'primeng/api';
import { authInterceptor } from './core/auth/auth.interceptor';
import { WalimaPreset } from './core/theme/walima-theme';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'fr' },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([authInterceptor])),
    // Thème PrimeNG aux couleurs de la charte ; le mode sombre suit data-theme='sombre'.
    providePrimeNG({ theme: { preset: WalimaPreset, options: { darkModeSelector: "[data-theme='sombre']" } } }),
    // Retours (erreurs, réussites) en toasts : un seul <p-toast> dans app.html.
    MessageService,
  ],
};
