import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommerceStore } from '../application/commerce.store';

/** Compte sans commerce actif : explique comment le devenir (la candidature se fait dans l'app). */
@Component({
  selector: 'app-devenir-marchand-page',
  imports: [RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mon commerce</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      } @else if (store.profil(); as p) {
        <p>
          Ton commerce « {{ p.businessName }} » n'est pas actif pour le moment (état : {{ p.status }}).
          Tu retrouveras ici ton espace marchand dès qu'il sera validé ou réactivé.
        </p>
      } @else {
        <p>Tu n'as pas encore de commerce sur WalimaPay.</p>
        <p>
          Pour en ouvrir un : dans l'application WalimaPay, ouvre « Plus », puis « Devenir marchand »,
          remplis ta candidature et prends les photos de ton commerce. Un agent la vérifie ; une fois
          validée, ton espace marchand apparaît ici.
        </p>
      }
    </main>
  `,
})
export class DevenirMarchandPage {
  protected readonly store = inject(CommerceStore);
}
