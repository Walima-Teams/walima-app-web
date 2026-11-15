import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { CommerceStore } from './commerce.store';

/** Sans session : connexion. Sans commerce (actif, ou seulement existant si `existant`) : la page qui explique comment le devenir. */
const garde =
  (existant: boolean): CanActivateFn =>
  async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const commerce = inject(CommerceStore);
    const user = auth.user() ?? (await auth.chargerMoi());
    if (!user) return router.parseUrl('/connexion');
    await commerce.charger();
    const ouvert = existant ? commerce.profil() !== null : commerce.actif();
    return ouvert ? true : router.parseUrl('/espace/devenir-marchand');
  };

export const marchandGuard: CanActivateFn = garde(false);

/** Le dossier reste ouvert à un commerce suspendu (pour contester) ou en revue (pour ses pièces). */
export const dossierGuard: CanActivateFn = garde(true);
