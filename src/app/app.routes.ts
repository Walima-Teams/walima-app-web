import { Routes } from '@angular/router';
import { adminGuard, utilisateurGuard } from './core/auth/auth.guard';
import { Connexion } from './core/auth/connexion';

export const routes: Routes = [
  { path: 'connexion', component: Connexion },
  {
    path: 'espace',
    canActivate: [utilisateurGuard],
    loadComponent: () =>
      import('./features/espace/presentation/espace-page').then((m) => m.EspacePage),
  },
  {
    path: 'espace/mesures-organisation',
    canActivate: [utilisateurGuard],
    loadComponent: () =>
      import('./features/mesures-organisation/presentation/mesures-organisation-page').then(
        (m) => m.MesuresOrganisationPage,
      ),
  },
  {
    path: '',
    canActivate: [adminGuard],
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/tableau-de-bord/presentation/tableau-de-bord-page').then(
        (m) => m.TableauDeBordPage,
      ),
  },
  {
    path: 'tarifs',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/tarifs/presentation/tarifs-page').then((m) => m.TarifsPage),
  },
  {
    path: 'mesures-succes',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/mesures-succes/presentation/mesures-succes-page').then(
        (m) => m.MesuresSuccesPage,
      ),
  },
  { path: '**', redirectTo: '' },
];
