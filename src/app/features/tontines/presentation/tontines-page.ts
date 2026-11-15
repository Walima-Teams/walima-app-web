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
            <form (submit)="cotiser($event, t.id, pin)">
              <label>
                Code PIN
                <input #pin type="password" inputmode="numeric" maxlength="4"
                       autocomplete="current-password" required />
              </label>
              <button type="submit" [disabled]="store.cotisationEnCours() !== null">
                {{ store.cotisationEnCours() === t.id ? 'Paiement…' : 'Cotiser' }}
              </button>
            </form>
          }
          @if (store.recus()[t.id]; as r) {
            <p role="status">
              Cotisation réglée : {{ r.amountDebited | number: '1.0-0' }} GNF débités (tour
              {{ r.cycleNumber }}).
            </p>
          }
        </section>
      }
    </main>
  `,
})
export class TontinesPage implements OnInit {
  protected readonly store = inject(TontinesStore);

  protected cotiser(e: Event, groupId: string, pin: HTMLInputElement): void {
    e.preventDefault();
    void this.store.cotiser(groupId, pin.value).then(() => (pin.value = ''));
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}
