import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { MesuresOrganisationStore } from '../application/mesures-organisation.store';

/** Couche présentation : choix de l'organisation et du mois, affichage, aucune règle de calcul. */
@Component({
  selector: 'app-mesures-organisation-page',
  imports: [DatePipe, DecimalPipe, InputTextModule, MessageModule, SelectModule, TableModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mesures de mon organisation</h1>
        <p class="wl-page-sous">La caisse, les cotisations et l'état des membres, mois par mois.</p>
      </header>

      <section class="wl-carte">
        <div class="wl-deux">
          <div class="wl-champ">
            <span class="wl-label" id="lib-org">Organisation</span>
            <p-select [options]="store.organisations()" optionLabel="name" optionValue="id" placeholder="Choisir…"
                      ariaLabelledBy="lib-org" (onChange)="choisirOrganisation($event.value)" />
          </div>
          <label class="wl-champ">
            <span class="wl-label">Mois</span>
            <input pInputText id="mois" type="month" [value]="mois" [max]="moisCourant" (change)="choisirMois($any($event.target).value)" />
          </label>
        </div>
      </section>

      @if (store.erreur(); as erreur) {
        <p-message severity="error" [text]="erreur" role="alert" />
      }

      @if (store.mesures(); as m) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">{{ m.organisation.name }}</h2>
          <p-table [value]="[m]" styleClass="wl-tableau-lignes" [tableStyle]="{ 'min-width': '24rem' }">
            <ng-template #body let-m>
              <tr><th scope="row">Solde de la caisse</th><td style="text-align: right"><strong>{{ m.caisse.solde | number }} GNF</strong></td></tr>
              <tr><th scope="row">Collecté ce mois-ci</th><td style="text-align: right"><strong>{{ m.caisse.collecte | number }} GNF</strong></td></tr>
              <tr><th scope="row">Dépensé ce mois-ci</th><td style="text-align: right"><strong>{{ m.caisse.depense | number }} GNF</strong></td></tr>
              <tr>
                <th scope="row">Cotisations réglées</th>
                <td style="text-align: right">
                  @if (m.recouvrement.taux === null) {
                    Indisponible : aucune échéance ce mois-ci.
                  } @else {
                    <strong>{{ m.recouvrement.reglees }} sur {{ m.recouvrement.attendues }} ({{ m.recouvrement.taux }} %)</strong>
                  }
                </td>
              </tr>
              <tr><th scope="row">Membres à jour</th><td style="text-align: right"><strong>{{ m.membres.aJour }} sur {{ m.membres.total }}</strong></td></tr>
              <tr><th scope="row">Membres en retard</th><td style="text-align: right"><strong>{{ m.membres.enRetard }}</strong></td></tr>
              <tr><th scope="row">Membres suspendus</th><td style="text-align: right"><strong>{{ m.membres.suspendus }}</strong></td></tr>
              <tr><th scope="row">Reste à devoir</th><td style="text-align: right"><strong>{{ m.membres.resteADevoir | number }} GNF</strong></td></tr>
            </ng-template>
          </p-table>
          @if (store.calculeLe(); as quand) {
            <p class="wl-doux">Dernier calcul : {{ quand | date: 'dd/MM/yyyy HH:mm' }}</p>
          }
        </section>
      }
    </div>
  `,
})export class MesuresOrganisationPage implements OnInit {
  protected readonly store = inject(MesuresOrganisationStore);
  protected readonly moisCourant = new Date().toISOString().slice(0, 7);
  protected mois = this.moisCourant;
  private orgId = '';

  ngOnInit(): void {
    void this.store.chargerOrganisations();
  }

  protected choisirOrganisation(id: string): void {
    this.orgId = id;
    if (id) void this.store.charger(id, this.mois);
  }

  protected choisirMois(mois: string): void {
    if (!/^\d{4}-\d{2}$/.test(mois)) return;
    this.mois = mois;
    if (this.orgId) void this.store.charger(this.orgId, mois);
  }
}
