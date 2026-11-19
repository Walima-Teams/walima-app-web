import { DecimalPipe, formatNumber } from '@angular/common';
import { Component, LOCALE_ID, OnInit, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { RetraitStore } from '../application/retrait.store';
import { Etat, annoncer, annoncerEtat, toasterRetours } from '../../../shared/retours';

@Component({
  selector: 'app-retrait-page',
  imports: [DecimalPipe, FormsModule, ButtonModule, InputTextModule, SelectModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Retirer vers le mobile money</h1>
        <p class="wl-page-sous">Envoyez de l'argent de votre solde vers votre numéro mobile money.</p>
      </header>
      @if (store.possibilites(); as p) {
        @if (!p.ouvert) {
          <p class="wl-attention" role="status">{{ fermeture()?.texte }}</p>
        } @else {
          <div class="wl-grille">
            @if (store.disponible() !== null) {
              <section class="wl-carte wl-carte-bleue">
                <p class="wl-etiquette">Solde retirable</p>
                <p class="wl-chiffre">{{ store.disponible() | number: '1.0-0' }} <small>GNF</small></p>
              </section>
            }
            @if (p.resteDuMois?.reste != null) {
              <section class="wl-carte">
                <p class="wl-etiquette">Plafond restant ce mois-ci</p>
                <p class="wl-chiffre">{{ p.resteDuMois?.reste | number: '1.0-0' }} <small>GNF</small></p>
              </section>
            }
          </div>
          <section class="wl-carte">
            @if (store.verification(); as v) {
              <h2 class="wl-carte-titre">Confirmer le retrait</h2>
              <p><strong>{{ v.titulaire ?? 'Titulaire inconnu' }}</strong> · {{ v.nomCanal }} · {{ v.numero }}</p>
              <p class="wl-doux">
                Vous recevrez {{ v.montant | number: '1.0-0' }} GNF ; frais {{ v.frais | number: '1.0-0' }} GNF ;
                débité {{ v.debite | number: '1.0-0' }} GNF.
              </p>
              <form class="wl-formulaire" style="margin-top: 1rem" (submit)="confirmer($event, pin)">
                <label class="wl-champ">
                  <span class="wl-label">Code PIN</span>
                  <input pInputText #pin type="password" inputmode="numeric" maxlength="4" autocomplete="off" required />
                </label>
                <div class="wl-actions">
                  <button pButton type="submit" label="Confirmer le retrait" [disabled]="store.occupe()"></button>
                  <button pButton type="button" label="Annuler" severity="secondary" [outlined]="true" (click)="store.annuler()"></button>
                </div>
              </form>
            } @else {
              <h2 class="wl-carte-titre">Nouveau retrait</h2>
              <form class="wl-formulaire" (submit)="verifier($event, p.canaux[0]?.code ?? '', numero, montant)">
                <div class="wl-deux">
                  <div class="wl-champ">
                    <span class="wl-label" id="lib-reseau">Réseau</span>
                    <p-select [options]="p.canaux" optionLabel="nom" optionValue="code" name="canal"
                              [ngModel]="canal || p.canaux[0]?.code" (ngModelChange)="canal = $event" ariaLabelledBy="lib-reseau" />
                  </div>
                  <label class="wl-champ">
                    <span class="wl-label">Numéro</span>
                    <input pInputText #numero type="tel" inputmode="numeric" maxlength="20" [value]="p.numeroParDefaut ?? ''" required />
                  </label>
                  <label class="wl-champ">
                    <span class="wl-label">Montant (GNF, {{ p.montantMinimal | number: '1.0-0' }} au minimum)</span>
                    <input pInputText #montant type="number" [min]="p.montantMinimal" step="1" inputmode="numeric" required />
                  </label>
                </div>
                <div class="wl-actions"><button pButton type="submit" label="Vérifier" [disabled]="store.occupe()"></button></div>
              </form>
            }
          </section>
        }
      }
    </div>
  `,
})
export class RetraitPage implements OnInit {
  protected readonly store = inject(RetraitStore);
  private readonly toast = inject(MessageService);
  private readonly locale = inject(LOCALE_ID);
  protected canal = '';

  /** Retrait fermé : encart à la place du formulaire, et toast à l'arrivée. */
  protected readonly fermeture = computed<Etat | null>(() => {
    const p = this.store.possibilites();
    return p && !p.ouvert ? { gravite: 'warn', texte: p.raisonFermeture ?? 'Le retrait est fermé pour le moment.' } : null;
  });

  constructor() {
    toasterRetours(this.store.erreur);
    annoncerEtat(this.fermeture);
  }

  protected verifier(e: Event, canalParDefaut: string, numero: HTMLInputElement, montant: HTMLInputElement): void {
    e.preventDefault();
    void this.store.verifier({
      canal: this.canal || canalParDefaut,
      numero: numero.value.trim(),
      montant: Number(montant.value),
    });
  }

  protected confirmer(e: Event, pin: HTMLInputElement): void {
    e.preventDefault();
    void this.store.confirmer(pin.value).then((ok) => {
      pin.value = '';
      const f = this.store.fait();
      if (ok && f !== null) annoncer(this.toast, 'success', `Retrait de ${formatNumber(f, this.locale, '1.0-0')} GNF lancé.`);
    });
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}