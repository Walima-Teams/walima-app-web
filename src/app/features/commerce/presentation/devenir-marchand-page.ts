import { Component, inject } from '@angular/core';
import { CommerceStore } from '../application/commerce.store';
import { toasterRetours } from '../../../shared/retours';

/** Compte sans commerce actif : explique comment le devenir (la candidature se fait dans l'app). */
@Component({
  selector: 'app-devenir-marchand-page',
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon commerce</h1>
        <p class="wl-page-sous">Encaissez vos clients par QR et suivez vos ventes.</p>
      </header>
      @if (store.erreur()) {
        <p class="wl-doux">Ton commerce n'a pas pu être chargé.</p>
      } @else if (store.profil(); as p) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">« {{ p.businessName }} » n'est pas actif</h2>
          <p class="wl-doux">
            Ton commerce n'est pas actif pour le moment (état : {{ p.status }}). Tu retrouveras ici ton espace
            marchand dès qu'il sera validé ou réactivé.
          </p>
        </section>
      } @else {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Tu n'as pas encore de commerce sur WalimaPay</h2>
          <p class="wl-doux">
            Pour en ouvrir un : dans l'application WalimaPay, ouvre « Plus », puis « Devenir marchand », remplis ta
            candidature et prends les photos de ton commerce. Un agent la vérifie ; une fois validée, ton espace
            marchand apparaît ici.
          </p>
        </section>
      }
    </div>
  `,
})
export class DevenirMarchandPage {
  protected readonly store = inject(CommerceStore);

  constructor() {
    toasterRetours(this.store.erreur);
  }
}
