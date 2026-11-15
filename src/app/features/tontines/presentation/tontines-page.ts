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

      <h2>Créer un groupe</h2>
      <form (submit)="creer($event, nom, montant, frequence, min, max)">
        <label>Nom <input #nom type="text" minlength="2" maxlength="80" required /></label>
        <label>
          Cotisation (GNF)
          <input #montant type="number" min="500" step="1" inputmode="numeric" required />
        </label>
        <label>
          Fréquence
          <select #frequence>
            <option value="mensuelle">Chaque mois</option>
            <option value="hebdomadaire">Chaque semaine</option>
            <option value="quotidienne">Chaque jour</option>
          </select>
        </label>
        <label>Membres minimum <input #min type="number" min="2" value="2" required /></label>
        <label>Membres maximum <input #max type="number" min="2" value="10" required /></label>
        <button type="submit" [disabled]="store.occupe()">Créer le groupe</button>
      </form>
    </main>
  `,
})
export class TontinesPage implements OnInit {
  protected readonly store = inject(TontinesStore);

  protected cotiser(e: Event, groupId: string, pin: HTMLInputElement): void {
    e.preventDefault();
    void this.store.cotiser(groupId, pin.value).then(() => (pin.value = ''));
  }

  protected creer(
    e: Event,
    nom: HTMLInputElement,
    montant: HTMLInputElement,
    frequence: HTMLSelectElement,
    min: HTMLInputElement,
    max: HTMLInputElement,
  ): void {
    e.preventDefault();
    void this.store
      .creer({
        name: nom.value.trim(),
        amount: Number(montant.value),
        frequency: frequence.value,
        minMembers: Number(min.value),
        maxMembers: Number(max.value),
      })
      .then((ok) => {
        if (ok) {
          nom.value = '';
          montant.value = '';
        }
      });
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}
