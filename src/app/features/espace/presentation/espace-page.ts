import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressBarModule } from 'primeng/progressbar';
import { TableModule } from 'primeng/table';
import { AuthService } from '../../../core/auth/auth.service';
import { CommerceStore } from '../../commerce/application/commerce.store';
import { EpargneStore } from '../../epargne/application/epargne.store';
import { PortefeuilleStore } from '../../portefeuille/application/portefeuille.store';
import { RetraitStore } from '../../retrait/application/retrait.store';
import { TontinesStore } from '../../tontines/application/tontines.store';

// Accueil du compte : l'essentiel d'un coup d'œil (solde, cotisations, épargne, dernières opérations).
@Component({
  selector: 'app-espace-page',
  imports: [RouterLink, DatePipe, DecimalPipe, ButtonModule, MessageModule, ProgressBarModule, TableModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Bonjour {{ auth.user()?.firstName }}</h1>
        <p class="wl-page-sous">Voici l'essentiel de votre argent et de vos groupes.</p>
      </header>

      @if (portefeuille.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }

      <div class="wl-grille">
        <section class="wl-carte wl-carte-bleue wl-carte-survol wl-anim-z">
          <p class="wl-etiquette">Solde disponible</p>
          @if (portefeuille.solde(); as s) {
            <p class="wl-chiffre">{{ s.availableBalance | number: '1.0-0' }} <small>{{ s.currency }}</small></p>
            @if (s.reservedAmount > 0) {
              <p class="wl-doux">Réservé : {{ s.reservedAmount | number: '1.0-0' }} {{ s.currency }}</p>
            }
          } @else {
            <p class="wl-chiffre">…</p>
          }
          <p class="wl-doux"><a class="wl-lien" style="color: #fff" routerLink="/espace/solde">Voir l'historique</a></p>
        </section>

        <section class="wl-carte wl-carte-survol wl-anim-z">
          <p class="wl-etiquette">Mes tontines</p>
          <p class="wl-chiffre">{{ tontines.lignes().length }}</p>
          @if (adeCotiser().length) {
            <p class="wl-doux">{{ adeCotiser().length }} cotisation{{ adeCotiser().length > 1 ? 's' : '' }} à régler : {{ totalDu() | number: '1.0-0' }} GNF</p>
          } @else {
            <p class="wl-doux">Aucune cotisation à régler.</p>
          }
          <p class="wl-doux"><a class="wl-lien" routerLink="/espace/tontines">Voir mes tontines</a></p>
        </section>

        <section class="wl-carte wl-carte-survol wl-anim-z">
          <p class="wl-etiquette">Mon épargne</p>
          <p class="wl-chiffre">{{ totalEpargne() | number: '1.0-0' }} <small>GNF</small></p>
          <p class="wl-doux">{{ epargne.objectifs().length }} objectif{{ epargne.objectifs().length > 1 ? 's' : '' }}</p>
          <p class="wl-doux"><a class="wl-lien" routerLink="/espace/epargne">Voir mon épargne</a></p>
        </section>
      </div>

      @if (adeCotiser().length) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">À cotiser</h2>
          <ul class="wl-liste">
            @for (t of adeCotiser(); track t.id) {
              <li>
                <span>
                  <strong>{{ t.nom }}</strong>
                  @if (t.due?.echeance; as e) { <span class="wl-doux"> · avant le {{ e | date: 'dd/MM/yyyy' }}</span> }
                </span>
                <span class="wl-actions">
                  <strong>{{ t.due?.montant | number: '1.0-0' }} GNF</strong>
                  <a pButton size="small" routerLink="/espace/tontines" label="Cotiser"></a>
                </span>
              </li>
            }
          </ul>
        </section>
      }

      <section class="wl-carte">
        <div class="wl-ligne">
          <h2 class="wl-carte-titre">Dernières opérations</h2>
          <a class="wl-lien" routerLink="/espace/solde">Tout voir</a>
        </div>
        @if (derniers().length) {
          <p-table [value]="derniers()" [tableStyle]="{ 'min-width': '24rem' }">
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
        } @else if (!portefeuille.occupe()) {
          <p class="wl-vide">Aucune opération pour le moment.</p>
        }
      </section>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Actions rapides</h2>
        <div class="wl-actions">
          <a pButton routerLink="/espace/tontines" label="Cotiser ou créer une tontine"></a>
          <a pButton routerLink="/espace/epargne" severity="secondary" [outlined]="true" label="Épargner"></a>
          @if (retrait.possibilites()?.ouvert) {
            <a pButton routerLink="/espace/retrait" severity="secondary" [outlined]="true" label="Retirer vers le mobile money"></a>
          }
          @if (commerce.actif()) {
            <a pButton routerLink="/espace/catalogue" severity="secondary" [outlined]="true" label="Mon catalogue"></a>
          }
        </div>
      </section>
    </div>
  `,
})
export class EspacePage implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly portefeuille = inject(PortefeuilleStore);
  protected readonly tontines = inject(TontinesStore);
  protected readonly epargne = inject(EpargneStore);
  protected readonly retrait = inject(RetraitStore);
  protected readonly commerce = inject(CommerceStore);

  protected readonly derniers = computed(() => this.portefeuille.mouvements().slice(0, 5));
  protected readonly adeCotiser = computed(() => this.tontines.lignes().filter((t) => t.due !== null));
  protected readonly totalDu = computed(() => this.adeCotiser().reduce((n, t) => n + (t.due?.montant ?? 0), 0));
  protected readonly totalEpargne = computed(() =>
    this.epargne.objectifs().reduce((n, o) => n + (o.currentAmount ?? 0), 0),
  );

  ngOnInit(): void {
    void this.portefeuille.charger();
    void this.tontines.charger();
    void this.epargne.charger();
  }
}
