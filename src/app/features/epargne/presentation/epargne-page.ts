import { DatePipe, DecimalPipe, formatNumber } from '@angular/common';
import { Component, LOCALE_ID, OnInit, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { EpargneStore } from '../application/epargne.store';
import { annoncer, toasterRetours } from '../../../shared/retours';

@Component({
  selector: 'app-epargne-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, InputTextModule, ProgressBarModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon épargne</h1>
        <p class="wl-page-sous">Vos objectifs d'épargne et vos dépôts.</p>
      </header>
      @if (store.objectifs().length === 0 && !store.occupe() && !store.erreur()) {
        <p class="wl-vide">Vous n'avez encore aucun objectif d'épargne.</p>
      }
      <div class="wl-grille">
        @for (o of store.objectifs(); track o.id) {
          <section class="wl-carte wl-carte-survol wl-anim-z">
            <div class="wl-ligne">
              <h2 class="wl-carte-titre" style="margin: 0">{{ o.name }}</h2>
              @if (o.status === 'active') { <p-tag value="En cours" severity="info" /> } @else { <p-tag [value]="o.status" severity="secondary" /> }
            </div>
            @if (o.currentAmount !== null) {
              <p class="wl-chiffre">{{ o.currentAmount | number: '1.0-0' }} <small>GNF</small></p>
              @if (o.targetAmount > 0) {
                <p-progressbar [value]="pourcentage(o.currentAmount, o.targetAmount)" [showValue]="false" styleClass="wl-barre" />
                <p class="wl-doux">sur {{ o.targetAmount | number: '1.0-0' }} GNF ({{ pourcentage(o.currentAmount, o.targetAmount) }} %)</p>
              }
            }
            @if (o.targetDate) {
              <p class="wl-doux">À récupérer le {{ o.targetDate | date: 'dd/MM/yyyy' }}</p>
            }
            @if (o.status === 'active') {
              <form class="wl-formulaire" style="margin-top: 1rem" (submit)="deposer($event, o.id, montant)">
                <label class="wl-champ">
                  <span class="wl-label">Montant à déposer (GNF)</span>
                  <input pInputText #montant type="number" min="500" step="1" inputmode="numeric" required />
                </label>
                <button pButton type="submit" [disabled]="store.depotEnCours() !== null"
                        [label]="store.depotEnCours() === o.id ? 'Dépôt…' : 'Déposer'"></button>
              </form>
            }
          </section>
        }
      </div>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Nouvel objectif</h2>
        <form class="wl-formulaire" (submit)="creer($event, nom, objectif, versement, date)">
          <div class="wl-deux">
            <label class="wl-champ"><span class="wl-label">Nom</span><input pInputText #nom type="text" minlength="2" maxlength="80" required /></label>
            <label class="wl-champ"><span class="wl-label">Objectif (GNF)</span><input pInputText #objectif type="number" min="0" step="1" inputmode="numeric" required /></label>
            <label class="wl-champ"><span class="wl-label">Versement par mois (GNF)</span><input pInputText #versement type="number" min="500" step="1" inputmode="numeric" required /></label>
            <label class="wl-champ"><span class="wl-label">Date de récupération</span><input pInputText #date type="date" required /></label>
          </div>
          <div class="wl-actions"><button pButton type="submit" label="Créer l'objectif" [disabled]="store.occupe()"></button></div>
        </form>
      </section>
    </div>
  `,
})
export class EpargnePage implements OnInit {
  protected readonly store = inject(EpargneStore);
  private readonly toast = inject(MessageService);
  private readonly locale = inject(LOCALE_ID);

  constructor() {
    toasterRetours(this.store.erreur);
  }

  protected pourcentage(actuel: number, cible: number): number {
    return cible > 0 ? Math.min(100, Math.round((actuel / cible) * 100)) : 0;
  }

  protected deposer(e: Event, planId: string, montant: HTMLInputElement): void {
    e.preventDefault();
    void this.store.deposer(planId, Number(montant.value)).then((ok) => {
      if (!ok) return;
      montant.value = '';
      const d = this.store.depots()[planId] ?? 0;
      annoncer(this.toast, 'success', `Dépôt de ${formatNumber(d, this.locale, '1.0-0')} GNF enregistré.`);
    });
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
        if (!ok) return;
        annoncer(this.toast, 'success', `Objectif « ${nom.value.trim()} » créé.`);
        [nom, objectif, versement, date].forEach((i) => (i.value = ''));
      });
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}