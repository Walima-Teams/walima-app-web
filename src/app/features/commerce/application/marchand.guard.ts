import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { CommerceStore } from './commerce.store';

/** Sans session : connexion. Sans commerce actif : la page qui explique comment le devenir. */
export const marchandGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const commerce = inject(CommerceStore);
  const user = auth.user() ?? (await auth.chargerMoi());
  if (!user) return router.parseUrl('/connexion');
  await commerce.charger();
  return commerce.actif() ? true : router.parseUrl('/espace/devenir-marchand');
};
