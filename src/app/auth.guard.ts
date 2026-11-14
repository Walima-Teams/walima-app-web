import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Sans session : connexion. Session sans le rôle SUPER_ADMIN : « Accès réservé ». */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user() ?? (await auth.chargerMoi());
  if (!user) return router.parseUrl('/connexion');
  return auth.estAdmin() ? true : router.parseUrl('/acces-reserve');
};
