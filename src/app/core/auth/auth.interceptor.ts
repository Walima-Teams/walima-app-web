import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { API, AuthService } from './auth.service';

// Hors de l'API (ex. dépôt d'un fichier par URL signée) : ni jeton, ni renouvellement.
const sansJeton = (url: string) =>
  !url.startsWith(`${API}/`) || (url.startsWith(`${API}/auth/`) && !url.endsWith('/auth/me'));

const avec = (req: HttpRequest<unknown>, jeton: string | null) =>
  jeton ? req.clone({ setHeaders: { Authorization: `Bearer ${jeton}` } }) : req;

/** Ajoute le jeton ; sur 401, le renouvelle une fois puis rejoue l'appel. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  if (sansJeton(req.url)) return next(req);
  return next(avec(req, auth.accessToken)).pipe(
    catchError((e: unknown) => {
      if (!(e instanceof HttpErrorResponse) || e.status !== 401 || !auth.accessToken) {
        return throwError(() => e);
      }
      return from(auth.renouveler()).pipe(switchMap((jeton) => next(avec(req, jeton))));
    }),
  );
};
