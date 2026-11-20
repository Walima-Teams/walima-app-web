import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ClientsStore } from '../application/clients.store';
import { toasterRetours } from '../../../shared/retours';

/** Fichier clients (35.9) : tout acheteur qui a payé, en ligne ou par QR, avec recherche. */
@Component({
  selector: 'app-clients-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, InputTextModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Fichier clients</h1>
        <p class="wl-page-sous">Tous ceux qui ont payé, en ligne ou par QR, du plus récent au plus ancien.</p>
      </header>

      <section class="wl-carte">
        <form class="wl-formulaire" role="search" (submit)="chercher($event, q.value)">
          <label class="wl-champ">
            <span class="wl-label">Rechercher un nom ou un numéro</span>
            <input pInputText #q type="search" maxlength="80" autocomplete="off" />
          </label>
          <p class="wl-doux">
            Le numéro est entier quand le client l'a donné pour une commande en ligne ; pour un paiement par QR,
            seuls les 2 derniers chiffres restent visibles.
          </p>
          <div class="wl-actions">
            <button pButton type="submit" label="Chercher" [disabled]="store.occupe()"></button>
          </div>
        </form>
      </section>

      @if (store.donnees(); as d) {
        <section class="wl-carte">
          @if (d.nombre === 0) {
            <p class="wl-vide">{{ recherche ? 'Aucun client ne correspond à cette recherche.' : 'Aucun client pour l’instant : ils apparaîtront ici après leur premier achat payé.' }}</p>
          } @else {
            <p class="wl-doux" role="status">{{ d.nombre }} client{{ d.nombre > 1 ? 's' : '' }}</p>
            <div style="overflow-x: auto">
              <table class="wl-tableau">
                <thead>
                  <tr>
                    <th scope="col">Nom</th>
                    <th scope="col">Téléphone</th>
                    <th scope="col" style="text-align: right">Achats</th>
                    <th scope="col" style="text-align: right">Total (GNF)</th>
                    <th scope="col">Dernier achat</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of d.clients; track $index) {
                    <tr>
                      <td>{{ c.nom }}</td>
                      <td style="white-space: nowrap">{{ c.telephone }}</td>
                      <td style="text-align: right">{{ c.nombre }}</td>
                      <td style="text-align: right">{{ c.total | number: '1.0-0' }}</td>
                      <td>{{ c.dernierAchat | date: 'dd/MM/yyyy' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (store.pages() > 1) {
              <div class="wl-actions" role="navigation" aria-label="Pagination">
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Précédent"
                        [disabled]="store.occupe() || d.page <= 1" (click)="store.aller(d.page - 1)"></button>
                <span class="wl-doux">Page {{ d.page }} sur {{ store.pages() }}</span>
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Suivant"
                        [disabled]="store.occupe() || d.page >= store.pages()" (click)="store.aller(d.page + 1)"></button>
              </div>
            }
          }
        </section>
      } @else if (store.occupe()) {
        <p class="wl-doux" role="status">Chargement…</p>
      }
    </div>
  `,
})
export class ClientsPage implements OnInit {
  protected readonly store = inject(ClientsStore);
  protected recherche = '';

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected chercher(e: Event, q: string): void {
    e.preventDefault();
    this.recherche = q.trim();
    void this.store.charger(q);
  }
}
