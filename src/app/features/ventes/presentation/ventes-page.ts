import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { VentesStore, jourLocal } from '../application/ventes.store';
import { FormatExport } from '../data-access/ventes.api';

/** Ventes du marchand sur une période : tableau paginé, total de toute la période, exports CSV et PDF. */
@Component({
  selector: 'app-ventes-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, InputTextModule, MessageModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mes ventes</h1>
        <p class="wl-page-sous">Les paiements WalimaPay encaissés, par période.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }

      <section class="wl-carte">
        <form class="wl-formulaire" (submit)="afficher($event, du.value, au.value)">
          <div class="wl-deux">
            <label class="wl-champ">
              <span class="wl-label">Du</span>
              <input pInputText #du type="date" [value]="debut" required />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Au</span>
              <input pInputText #au type="date" [value]="fin" required />
            </label>
          </div>
          <div class="wl-actions">
            <button pButton type="submit" label="Afficher" [disabled]="store.occupe()"></button>
          </div>
        </form>
      </section>

      @if (store.donnees(); as d) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Total de la période</h2>
          <p class="wl-chiffre">{{ d.total | number: '1.0-0' }} GNF</p>
          <p class="wl-doux">{{ d.nombre }} vente{{ d.nombre > 1 ? 's' : '' }}</p>
          <div class="wl-actions">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Exporter en CSV"
                    [disabled]="store.occupe() || d.nombre === 0" (click)="telecharger('csv')"></button>
            <button pButton type="button" severity="secondary" [outlined]="true" label="Exporter en PDF"
                    [disabled]="store.occupe() || d.nombre === 0" (click)="telecharger('pdf')"></button>
          </div>
        </section>

        <section class="wl-carte">
          @if (d.nombre === 0) {
            <p class="wl-vide">{{ d.message }}</p>
          } @else {
            <div style="overflow-x: auto">
              <table class="wl-tableau">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Code</th>
                    <th scope="col">Client</th>
                    <th scope="col" style="text-align: right">Montant (GNF)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (v of d.ventes; track v.code) {
                    <tr>
                      <td>{{ v.date | date: 'dd/MM/yyyy HH:mm' }}</td>
                      <td>{{ v.code }}</td>
                      <td>{{ v.client }}</td>
                      <td style="text-align: right">{{ v.montant | number: '1.0-0' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="wl-actions" role="navigation" aria-label="Pagination">
              <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Précédent"
                      [disabled]="store.occupe() || d.page <= 1" (click)="store.aller(d.page - 1)"></button>
              <span class="wl-doux" role="status">Page {{ d.page }} sur {{ store.pages() }}</span>
              <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Suivant"
                      [disabled]="store.occupe() || d.page >= store.pages()" (click)="store.aller(d.page + 1)"></button>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class VentesPage implements OnInit {
  protected readonly store = inject(VentesStore);
  private readonly aujourdhui = new Date();
  protected readonly debut = jourLocal(new Date(this.aujourdhui.getFullYear(), this.aujourdhui.getMonth(), 1));
  protected readonly fin = jourLocal(this.aujourdhui);

  ngOnInit(): void {
    void this.store.charger(this.debut, this.fin);
  }

  protected afficher(e: Event, du: string, au: string): void {
    e.preventDefault();
    void this.store.charger(du, au);
  }

  protected async telecharger(format: FormatExport): Promise<void> {
    const fichier = await this.store.exporter(format);
    if (!fichier) return;
    const url = URL.createObjectURL(fichier);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = this.store.nomFichier(format);
    lien.click();
    URL.revokeObjectURL(url);
  }
}
