import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EpargneStore } from '../application/epargne.store';

@Component({
  selector: 'app-epargne-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mon épargne</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.objectifs().length === 0 && !store.occupe() && !store.erreur()) {
        <p>Vous n'avez encore aucun objectif d'épargne.</p>
      }
      @for (o of store.objectifs(); track o.id) {
        <section>
          <h2>{{ o.name }}</h2>
          @if (o.currentAmount !== null) {
            <p>
              {{ o.currentAmount | number: '1.0-0' }} GNF
              @if (o.targetAmount > 0) {
                sur {{ o.targetAmount | number: '1.0-0' }} GNF
              }
            </p>
          }
          @if (o.targetDate) {
            <p>À récupérer le {{ o.targetDate | date: 'dd/MM/yyyy' }}</p>
          }
          @if (o.status === 'active') {
            <form (submit)="deposer($event, o.id, montant)">
              <label>
                Montant à déposer (GNF)
                <input #montant type="number" min="500" step="1" inputmode="numeric" required />
              </label>
              <button type="submit" [disabled]="store.depotEnCours() !== null">
                {{ store.depotEnCours() === o.id ? 'Dépôt…' : 'Déposer' }}
              </button>
            </form>
          }
          @if (store.depots()[o.id]; as d) {
            <p role="status">Dépôt de {{ d | number: '1.0-0' }} GNF enregistré.</p>
          }
        </section>
      }

      <h2>Nouvel objectif</h2>
      <form (submit)="creer($event, nom, objectif, versement, date)">
        <label>Nom <input #nom type="text" minlength="2" maxlength="80" required /></label>
        <label>
          Objectif (GNF)
          <input #objectif type="number" min="0" step="1" inputmode="numeric" required />
        </label>
        <label>
          Versement par mois (GNF)
          <input #versement type="number" min="500" step="1" inputmode="numeric" required />
        </label>
        <label>Date de récupération <input #date type="date" required /></label>
        <button type="submit" [disabled]="store.occupe()">Créer l'objectif</button>
      </form>
    </main>
  `,
})
export class EpargnePage implements OnInit {
  protected readonly store = inject(EpargneStore);

  protected deposer(e: Event, planId: string, montant: HTMLInputElement): void {
    e.preventDefault();
    void this.store.deposer(planId, Number(montant.value)).then((ok) => ok && (montant.value = ''));
  }

  protected creer(
    e: Event,
    nom: HTMLInputElement,
    objectif: HTMLInputElement,
    versement: HTMLInputElement,
    date: HTMLInputElement,
  ): void {
    e.preventDefault();
    void this.store
      .creer({
        name: nom.value.trim(),
        targetAmount: Number(objectif.value),
        amountPerPeriod: Number(versement.value),
        targetDate: date.value,
      })
      .then((ok) => {
        if (ok) [nom, objectif, versement, date].forEach((i) => (i.value = ''));
      });
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}
