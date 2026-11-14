import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AdminShell } from '../../../shared/layout/admin-shell';
import { MesuresSuccesStore } from '../application/mesures-succes.store';

/** Couche présentation : affiche les mesures, relaie le choix du mois, aucune règle de calcul. */
@Component({
  selector: 'app-mesures-succes-page',
  imports: [AdminShell, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .intro { margin: 0; color: var(--discret); font-size: 0.9rem; }
    .choix { display: flex; align-items: center; gap: 0.6rem; }
    .panneau { padding: 0; overflow: hidden; }
    .defile { overflow-x: auto; }
    .valeur { font-weight: 700; color: var(--texte); font-variant-numeric: tabular-nums; }
    .detail { display: block; color: var(--discret); font-size: 0.85rem; }
    .indispo { color: var(--discret); }
    .calcul { margin: 0; padding: 0.8rem 1.5rem; color: var(--discret); font-size: 0.85rem; }
  `,
  template: `
    <app-admin-shell titre="Mesures de succès">
      <p class="intro">
        Deux mesures du mois, comparées à leur cible. Une mesure sans base de calcul est dite
        indisponible : aucun chiffre n'est inventé.
      </p>

      <div class="choix">
        <label for="mois">Mois</label>
        <input
          id="mois"
          type="month"
          [value]="moisChoisi"
          [max]="moisCourant"
          (change)="choisir($any($event.target).value)"
        />
      </div>

      @if (store.erreur(); as erreur) {
        <p role="alert" class="alerte-erreur">{{ erreur }}</p>
      }

      <section class="panneau" aria-labelledby="titre-mesures">
        <div class="defile">
          <table class="tableau">
            <caption class="cache" id="titre-mesures">Mesures de succès du mois</caption>
            <thead>
              <tr>
                <th scope="col">Mesure</th>
                <th scope="col" class="num">Valeur</th>
                <th scope="col" class="num">Cible</th>
                <th scope="col">Indicateur</th>
              </tr>
            </thead>
            <tbody>
              @for (m of store.mesures(); track m.cle) {
                <tr>
                  <th scope="row">
                    {{ m.libelle }}
                    <span class="detail">{{ m.detail }}</span>
                  </th>
                  @if (m.pourcent === null) {
                    <td colspan="3" class="indispo">{{ m.motifIndisponible }}</td>
                  } @else {
                    <td class="num">
                      <span class="valeur">{{ m.pourcent }} %</span>
                    </td>
                    <td class="num">{{ m.cible }} %</td>
                    <td>
                      @if (m.atteinte) {
                        <span class="pastille ok">Atteint</span>
                      } @else {
                        <span class="pastille attention">Non atteint</span>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (store.calculeLe(); as quand) {
          <p class="calcul">Dernier calcul : {{ quand | date: 'dd/MM/yyyy HH:mm' }}</p>
        }
      </section>
    </app-admin-shell>
  `,
})
export class MesuresSuccesPage implements OnInit {
  protected readonly store = inject(MesuresSuccesStore);
  protected readonly moisCourant = new Date().toISOString().slice(0, 7);
  protected moisChoisi = this.moisCourant;

  ngOnInit(): void {
    void this.store.charger(this.moisChoisi);
  }

  protected choisir(mois: string): void {
    if (!/^\d{4}-\d{2}$/.test(mois)) return;
    this.moisChoisi = mois;
    void this.store.charger(mois);
  }
}
