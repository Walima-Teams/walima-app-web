import { Routes } from '@angular/router';
import { adminGuard } from './auth.guard';
import { AccesReserve } from './pages/acces-reserve';
import { Connexion } from './pages/connexion';

export const routes: Routes = [
  { path: 'connexion', component: Connexion },
  { path: 'acces-reserve', component: AccesReserve },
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
  { path: '**', redirectTo: '' },
];
