import { DatePipe, DecimalPipe, formatNumber } from '@angular/common';
import { Component, LOCALE_ID, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TontinesStore } from '../application/tontines.store';
import { annoncer, toasterRetours } from '../../../shared/retours';

@Component({
  selector: 'app-tontines-page',
  imports: [DatePipe, DecimalPipe, FormsModule, ButtonModule, InputTextModule, SelectModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mes tontines</h1>
        <p class="wl-page-sous">Cotisez avec votre groupe et créez de nouvelles tontines.</p>
      </header>
      @if (store.lignes().length === 0 && !store.occupe() && !store.erreur()) {
        <p class="wl-vide">Vous n'êtes dans aucune tontine.</p>
      }
      <div class="wl-grille">
        @for (t of store.lignes(); track t.id) {
          <section class="wl-carte wl-carte-survol wl-anim-z">
            <div class="wl-ligne">
              <h2 class="wl-carte-titre" style="margin: 0">{{ t.nom }}</h2>
              @if (t.due) { <p-tag value="À cotiser" severity="warn" /> } @else { <p-tag value="À jour" severity="success" /> }
            </div>
            <p class="wl-doux">{{ t.montant | number: '1.0-0' }} GNF, {{ t.frequence }}</p>
            @if (t.tour !== null) {
              <p class="wl-doux">
                Tour {{ t.tour }}{{ t.termine ? ' (versé)' : ' en cours' }}
                @if (t.beneficiaire) { — reçoit : {{ t.beneficiaire }} }
              </p>
            }
            @if (t.due; as d) {
              <p style="margin: 1rem 0 .5rem">
                <strong>À cotiser : {{ d.montant | number: '1.0-0' }} GNF</strong>
                @if (d.penalite > 0) { <span class="wl-doux"> dont {{ d.penalite | number: '1.0-0' }} GNF de pénalité de retard</span> }
                @if (d.echeance) { <span class="wl-doux"> avant le {{ d.echeance | date: 'dd/MM/yyyy' }}</span> }
              </p>
              <form class="wl-formulaire" (submit)="cotiser($event, t.id, pin)">
                <label class="wl-champ">
                  <span class="wl-label">Code PIN</span>
                  <input pInputText #pin type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" required />
                </label>
                <button pButton type="submit" [disabled]="store.cotisationEnCours() !== null"
                        [label]="store.cotisationEnCours() === t.id ? 'Paiement…' : 'Cotiser'"></button>
              </form>
            }
          </section>
        }
      </div>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Créer un groupe</h2>
        <form class="wl-formulaire" (submit)="creer($event, nom, montant, min, max)">
          <div class="wl-deux">
            <label class="wl-champ"><span class="wl-label">Nom</span><input pInputText #nom type="text" minlength="2" maxlength="80" required /></label>
            <label class="wl-champ"><span class="wl-label">Cotisation (GNF)</span><input pInputText #montant type="number" min="500" step="1" inputmode="numeric" required /></label>
            <div class="wl-champ">
              <span class="wl-label" id="lib-frequence">Fréquence</span>
              <p-select [options]="frequences" optionLabel="libelle" optionValue="valeur" [(ngModel)]="frequence" name="frequence" ariaLabelledBy="lib-frequence" />
            </div>
            <label class="wl-champ"><span class="wl-label">Membres minimum</span><input pInputText #min type="number" min="2" value="2" required /></label>
            <label class="wl-champ"><span class="wl-label">Membres maximum</span><input pInputText #max type="number" min="2" value="10" required /></label>
          </div>
          <div class="wl-actions"><button pButton type="submit" label="Créer le groupe" [disabled]="store.occupe()"></button></div>
        </form>
      </section>
    </div>
  `,
})
export class TontinesPage implements OnInit {
  protected readonly store = inject(TontinesStore);
  protected readonly frequences = [
    { valeur: 'mensuelle', libelle: 'Chaque mois' },
    { valeur: 'hebdomadaire', libelle: 'Chaque semaine' },
    { valeur: 'quotidienne', libelle: 'Chaque jour' },
  ];
  protected frequence = 'mensuelle';
  private readonly toast = inject(MessageService);
  private readonly locale = inject(LOCALE_ID);

  constructor() {
    toasterRetours(this.store.erreur);
  }

  protected cotiser(e: Event, groupId: string, pin: HTMLInputElement): void {
    e.preventDefault();
    const avant = this.store.recus()[groupId];
    void this.store.cotiser(groupId, pin.value).then(() => {
      pin.value = '';
      const r = this.store.recus()[groupId];
      if (!r || r === avant) return; // échec : l'erreur du store est déjà en toast
      const montant = formatNumber(r.amountDebited, this.locale, '1.0-0');
      annoncer(this.toast, 'success', `Cotisation réglée : ${montant} GNF débités (tour ${r.cycleNumber}).`);
    });
  }

  protected creer(
    e: Event,
    nom: HTMLInputElement,
    montant: HTMLInputElement,
    min: HTMLInputElement,
    max: HTMLInputElement,
  ): void {
    e.preventDefault();
    void this.store
      .creer({
        name: nom.value.trim(),
        amount: Number(montant.value),
        frequency: this.frequence,
        minMembers: Number(min.value),
        maxMembers: Number(max.value),
      })
      .then((ok) => {
        if (ok) {
          annoncer(this.toast, 'success', `Groupe « ${nom.value.trim()} » créé.`);
          nom.value = '';
          montant.value = '';
        }
      });
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}