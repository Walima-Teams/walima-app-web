import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { PortefeuilleStore } from '../application/portefeuille.store';

@Component({
  selector: 'app-portefeuille-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, MessageModule, TableModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon solde</h1>
        <p class="wl-page-sous">Votre argent disponible et l'historique de vos opérations.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }
      @if (store.solde(); as s) {
        <div class="wl-grille">
          <section class="wl-carte wl-carte-bleue wl-anim-z">
            <p class="wl-etiquette">Solde total</p>
            <p class="wl-chiffre">{{ s.balance | number: '1.0-0' }} <small>{{ s.currency }}</small></p>
          </section>
          <section class="wl-carte wl-anim-z">
            <p class="wl-etiquette">Disponible</p>
            <p class="wl-chiffre">{{ s.availableBalance | number: '1.0-0' }} <small>{{ s.currency }}</small></p>
          </section>
          @if (s.reservedAmount > 0) {
            <section class="wl-carte wl-anim-z">
              <p class="wl-etiquette">Réservé</p>
              <p class="wl-chiffre">{{ s.reservedAmount | number: '1.0-0' }} <small>{{ s.currency }}</small></p>
            </section>
          }
        </div>
      }
      <section class="wl-carte">
        <h2 class="wl-carte-titre">Historique</h2>
        @if (store.mouvements().length === 0 && !store.occupe() && !store.erreur()) {
          <p class="wl-vide">Aucun mouvement.</p>
        } @else {
          <p-table [value]="store.mouvements()" [tableStyle]="{ 'min-width': '28rem' }">
            <ng-template #header>
              <tr><th>Date</th><th>Opération</th><th style="text-align: right">Montant</th></tr>
            </ng-template>
            <ng-template #body let-m>
              <tr>
                <td>{{ m.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ m.description ?? m.type }}@if (m.counterpart) { <span class="wl-doux"> ({{ m.counterpart }})</span> }</td>
                <td style="text-align: right"><strong>{{ m.amount | number: '1.0-0' }} GNF</strong></td>
              </tr>
            </ng-template>
          </p-table>
        }
        @if (store.encore()) {
          <div class="wl-actions" style="margin-top: 1rem">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Voir plus" (click)="store.plus()" [disabled]="store.occupe()"></button>
          </div>
        }
      </section>
    </div>
  `,
})
export class PortefeuillePage implements OnInit {
  protected readonly store = inject(PortefeuilleStore);

  ngOnInit(): void {
    void this.store.charger();
  }
}