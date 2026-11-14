import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MesuresOrganisationStore } from '../application/mesures-organisation.store';

/** Couche présentation : choix de l'organisation et du mois, affichage, aucune règle de calcul. */
@Component({
  selector: 'app-mesures-organisation-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="carte">
      <h1>Mesures de mon organisation</h1>
      <p><a routerLink="/espace">Retour à mon espace</a></p>

      <label for="org">Organisation</label>
      <select id="org" (change)="choisirOrganisation($any($event.target).value)">
        <option value="">Choisir…</option>
        @for (o of store.organisations(); track o.id) {
          <option [value]="o.id">{{ o.name }}</option>
        }
      </select>

      <label for="mois">Mois</label>
      <input
        id="mois"
        type="month"
        [value]="mois"
        [max]="moisCourant"
        (change)="choisirMois($any($event.target).value)"
      />

      @if (store.erreur(); as erreur) {
        <p role="alert" class="alerte-erreur">{{ erreur }}</p>
      }

      @if (store.mesures(); as m) {
        <h2>{{ m.organisation.name }}</h2>
        <table class="tableau">
          <caption class="cache">Mesures du mois</caption>
          <tbody>
            <tr><th scope="row">Solde de la caisse</th><td class="num">{{ m.caisse.solde | number }} GNF</td></tr>
            <tr><th scope="row">Collecté ce mois-ci</th><td class="num">{{ m.caisse.collecte | number }} GNF</td></tr>
            <tr><th scope="row">Dépensé ce mois-ci</th><td class="num">{{ m.caisse.depense | number }} GNF</td></tr>
            <tr>
              <th scope="row">Cotisations réglées</th>
              <td class="num">
                @if (m.recouvrement.taux === null) {
                  Indisponible : aucune échéance ce mois-ci.
                } @else {
                  {{ m.recouvrement.reglees }} sur {{ m.recouvrement.attendues }} ({{ m.recouvrement.taux }} %)
                }
              </td>
            </tr>
            <tr><th scope="row">Membres à jour</th><td class="num">{{ m.membres.aJour }} sur {{ m.membres.total }}</td></tr>
            <tr><th scope="row">Membres en retard</th><td class="num">{{ m.membres.enRetard }}</td></tr>
            <tr><th scope="row">Membres suspendus</th><td class="num">{{ m.membres.suspendus }}</td></tr>
            <tr><th scope="row">Reste à devoir</th><td class="num">{{ m.membres.resteADevoir | number }} GNF</td></tr>
          </tbody>
        </table>
        @if (store.calculeLe(); as quand) {
          <p>Dernier calcul : {{ quand | date: 'dd/MM/yyyy HH:mm' }}</p>
        }
      }
    </main>
  `,
})
export class MesuresOrganisationPage implements OnInit {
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
