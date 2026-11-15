import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TontinesStore } from '../application/tontines.store';

@Component({
  selector: 'app-tontines-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mes tontines</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.lignes().length === 0 && !store.occupe() && !store.erreur()) {
        <p>Vous n'êtes dans aucune tontine.</p>
      }
      @for (t of store.lignes(); track t.id) {
        <section>
          <h2>{{ t.nom }}</h2>
          <p>{{ t.montant | number: '1.0-0' }} GNF, {{ t.frequence }}</p>
          @if (t.tour !== null) {
            <p>
              Tour {{ t.tour }}{{ t.termine ? ' (versé)' : ' en cours' }}
              @if (t.beneficiaire) {
                — reçoit : {{ t.beneficiaire }}
              }
            </p>
          }
          @if (t.due; as d) {
            <p>
              <strong>À cotiser : {{ d.montant | number: '1.0-0' }} GNF</strong>
              @if (d.echeance) {
                avant le {{ d.echeance | date: 'dd/MM/yyyy' }}
              }
            </p>
          }
        </section>
      }
    </main>
  `,
})
export class TontinesPage implements OnInit {
  protected readonly store = inject(TontinesStore);

  ngOnInit(): void {
    void this.store.charger();
  }
}
