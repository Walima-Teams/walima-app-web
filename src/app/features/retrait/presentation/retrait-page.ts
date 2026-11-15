import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RetraitStore } from '../application/retrait.store';

@Component({
  selector: 'app-retrait-page',
  imports: [DecimalPipe, RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Retirer vers le mobile money</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.fait(); as f) {
        <p role="status">Retrait de {{ f | number: '1.0-0' }} GNF lancé.</p>
      }
      @if (store.possibilites(); as p) {
        @if (!p.ouvert) {
          <p>{{ p.raisonFermeture }}</p>
        } @else {
          @if (store.disponible() !== null) {
            <p>Solde retirable : {{ store.disponible() | number: '1.0-0' }} GNF</p>
          }
          @if (p.resteDuMois?.reste != null) {
            <p>Plafond restant ce mois-ci : {{ p.resteDuMois?.reste | number: '1.0-0' }} GNF</p>
          }
          @if (store.verification(); as v) {
            <section>
              <p>
                {{ v.titulaire ?? 'Titulaire inconnu' }} · {{ v.nomCanal }} · {{ v.numero }}
              </p>
              <p>
                Vous recevrez {{ v.montant | number: '1.0-0' }} GNF ; frais
                {{ v.frais | number: '1.0-0' }} GNF ; débité {{ v.debite | number: '1.0-0' }} GNF.
              </p>
              <form (submit)="confirmer($event, pin)">
                <label>
                  Code PIN
                  <input #pin type="password" inputmode="numeric" maxlength="4"
                         autocomplete="off" required />
                </label>
                <button type="submit" [disabled]="store.occupe()">Confirmer le retrait</button>
                <button type="button" (click)="store.annuler()">Annuler</button>
              </form>
            </section>
          } @else {
            <form (submit)="verifier($event, canal, numero, montant)">
              <label>
                Réseau
                <select #canal required>
                  @for (c of p.canaux; track c.code) {
                    <option [value]="c.code">{{ c.nom }}</option>
                  }
                </select>
              </label>
              <label>
                Numéro
                <input #numero type="tel" inputmode="numeric" maxlength="20"
                       [value]="p.numeroParDefaut ?? ''" required />
              </label>
              <label>
                Montant (GNF, {{ p.montantMinimal | number: '1.0-0' }} au minimum)
                <input #montant type="number" [min]="p.montantMinimal" step="1"
                       inputmode="numeric" required />
              </label>
              <button type="submit" [disabled]="store.occupe()">Vérifier</button>
            </form>
          }
        }
      }
    </main>
  `,
})
export class RetraitPage implements OnInit {
  protected readonly store = inject(RetraitStore);

  protected verifier(
    e: Event,
    canal: HTMLSelectElement,
    numero: HTMLInputElement,
    montant: HTMLInputElement,
  ): void {
    e.preventDefault();
    void this.store.verifier({
      canal: canal.value,
      numero: numero.value.trim(),
      montant: Number(montant.value),
    });
  }

  protected confirmer(e: Event, pin: HTMLInputElement): void {
    e.preventDefault();
    void this.store.confirmer(pin.value).then(() => (pin.value = ''));
  }

  ngOnInit(): void {
    void this.store.charger();
  }
}
