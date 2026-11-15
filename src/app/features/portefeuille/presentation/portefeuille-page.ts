import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortefeuilleStore } from '../application/portefeuille.store';

@Component({
  selector: 'app-portefeuille-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mon solde</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.solde(); as s) {
        <p>
          <strong>{{ s.balance | number: '1.0-0' }} {{ s.currency }}</strong>
        </p>
        <p>Disponible : {{ s.availableBalance | number: '1.0-0' }} {{ s.currency }}</p>
        @if (s.reservedAmount > 0) {
          <p>Réservé : {{ s.reservedAmount | number: '1.0-0' }} {{ s.currency }}</p>
        }
      }
      <h2>Historique</h2>
      @if (store.mouvements().length === 0 && !store.occupe() && !store.erreur()) {
        <p>Aucun mouvement.</p>
      }
      <ul>
        @for (m of store.mouvements(); track m.id) {
          <li>
            {{ m.createdAt | date: 'dd/MM/yyyy HH:mm' }} — {{ m.description ?? m.type }}
            @if (m.counterpart) {
              ({{ m.counterpart }})
            }
            : {{ m.amount | number: '1.0-0' }} GNF
          </li>
        }
      </ul>
      @if (store.encore()) {
        <button (click)="store.plus()" [disabled]="store.occupe()">Voir plus</button>
      }
    </main>
  `,
})
export class PortefeuillePage implements OnInit {
  protected readonly store = inject(PortefeuilleStore);

  ngOnInit(): void {
    void this.store.charger();
  }
}
