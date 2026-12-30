import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Sans session : connexion. */
export const utilisateurGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user() ?? (await auth.chargerMoi());
  return user ? true : router.parseUrl('/connexion');
};

/** Sans session : connexion. Session sans le rôle super_admin : son espace. */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user() ?? (await auth.chargerMoi());
  if (!user) return router.parseUrl('/connexion');
  return auth.estAdmin() ? true : router.parseUrl('/espace');
};

/** Pages ouvertes aussi aux agents de vérification. */
export const agentGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user() ?? (await auth.chargerMoi());
  if (!user) return router.parseUrl('/connexion');
  return auth.estAgent() ? true : router.parseUrl('/espace');
};
