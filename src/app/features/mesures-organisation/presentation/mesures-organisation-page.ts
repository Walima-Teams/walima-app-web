import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { MesuresOrganisationStore } from '../application/mesures-organisation.store';
import { AssociationStore } from '../../association/application/association.store';
import { DossierAssociationCarte } from '../../association/presentation/dossier-association';
import { toasterRetours } from '../../../shared/retours';

/** Couche présentation : choix de l'organisation et du mois, affichage, aucune règle de calcul. */
@Component({
  selector: 'app-mesures-organisation-page',
  imports: [DatePipe, DecimalPipe, DossierAssociationCarte, FormsModule, InputTextModule, SelectModule, TableModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon organisation</h1>
        <p class="wl-page-sous">Le dossier, la caisse, les cotisations et l'état des membres.</p>
      </header>

      <section class="wl-carte">
        <div class="wl-deux">
          <div class="wl-champ" style="grid-template-columns: minmax(0, 1fr)">
            <span class="wl-label" id="lib-org">Organisation</span>
            <p-select [options]="store.organisations()" [ngModel]="orgId()" optionLabel="name" optionValue="id" placeholder="Choisir…"
                      ariaLabelledBy="lib-org" (onChange)="choisirOrganisation($event.value)" />
            @if (verifiee()) { <span class="wl-badge" style="justify-self: start">✓ Association vérifiée</span> }
          </div>
          <label class="wl-champ">
            <span class="wl-label">Mois</span>
            <input pInputText id="mois" type="month" [value]="mois" [max]="moisCourant" (change)="choisirMois($any($event.target).value)" />
          </label>
        </div>
      </section>

      @if (orgId(); as id) { <app-dossier-association [orgId]="id" /> }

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
  protected readonly orgId = signal('');
  private readonly dossier = inject(AssociationStore).dossier;

  /** Le dossier relu (bureau) fait foi ; un simple membre voit le niveau de la liste. */
  protected readonly verifiee = computed(() => {
    const id = this.orgId();
    const niveau = this.dossier()?.niveau ?? this.store.organisations().find((o) => o.id === id)?.niveau;
    return !!id && !!niveau && niveau !== 'aucun';
  });

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.ouvrir();
  }

  /** Une seule organisation : elle s'ouvre d'elle-même. */
  private async ouvrir(): Promise<void> {
    await this.store.chargerOrganisations();
    const [seule, autre] = this.store.organisations();
    if (seule && !autre) this.choisirOrganisation(seule.id);
  }

  protected choisirOrganisation(id: string): void {
    this.orgId.set(id);
    if (id) void this.store.charger(id, this.mois);
  }

  protected choisirMois(mois: string): void {
    if (!/^\d{4}-\d{2}$/.test(mois)) return;
    this.mois = mois;
    if (this.orgId()) void this.store.charger(this.orgId(), mois);
  }
}
