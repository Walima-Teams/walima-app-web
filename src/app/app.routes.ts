import { Routes } from '@angular/router';
import { adminGuard } from './auth.guard';
import { AccesReserve } from './pages/acces-reserve';
import { Accueil } from './pages/accueil';
import { Connexion } from './pages/connexion';

export const routes: Routes = [
  { path: 'connexion', component: Connexion },
  { path: 'acces-reserve', component: AccesReserve },
  { path: '', component: Accueil, canActivate: [adminGuard], pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
