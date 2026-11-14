import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AdminShell } from '../../../shared/layout/admin-shell';
import { LigneGrille, UniteTarif } from '../data-access/tarif.model';
import { TarifsStore } from '../application/tarifs.store';

/** Couche présentation : affiche, relaie les actions, ne contient aucune règle de tarif. */
@Component({
  selector: 'app-tarifs-page',
  imports: [AdminShell, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .intro { margin: 0; color: var(--discret); font-size: 0.9rem; }
    .panneau { padding: 0; overflow: hidden; }
    .panneau > h2 { margin: 0; padding: 1.1rem 1.5rem; border-bottom: 1px solid var(--bordure); }
    .defile { overflow-x: auto; }
    .valeur { font-weight: 700; color: var(--texte); font-variant-numeric: tabular-nums; }
    .saisie { display: flex; gap: 0.5rem; align-items: center; }
    .saisie input { width: 7.5rem; }
    .hausse { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
    .rien { color: var(--discret); }
    .vide { text-align: center; color: var(--discret); padding: 1.5rem; }
  `,
  template: `
    <app-admin-shell titre="Tarifs">
      <p class="intro">
        Une baisse s'applique tout de suite. Une hausse est annoncée aux clients et ne s'applique
        qu'après le préavis.
      </p>

      @if (store.erreur(); as erreur) {
        <p role="alert" class="alerte-erreur">{{ erreur }}</p>
      }

      <section class="panneau" aria-labelledby="titre-grille">
        <h2 id="titre-grille">Grille en vigueur</h2>
        <div class="defile">
          <table class="tableau">
            <thead>
              <tr>
                <th scope="col">Tarif</th>
                <th scope="col" class="num">En vigueur</th>
                <th scope="col">Hausse annoncée</th>
                <th scope="col">Nouvelle valeur</th>
              </tr>
            </thead>
            <tbody>
              @for (ligne of store.grille(); track ligne.cle) {
                <tr>
                  <th scope="row">{{ ligne.libelle }}</th>
                  <td class="num">
                    <span class="valeur">{{ ligne.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}</span>
                  </td>
                  <td>
                    @if (ligne.aVenir; as hausse) {
                      <div class="hausse">
                        <span class="pastille attention">
                          {{ hausse.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }} le
                          {{ hausse.effectifLe | date: 'dd/MM/yyyy' }}
                        </span>
                        <button
                          type="button"
                          class="btn"
                          [disabled]="store.occupe()"
                          (click)="annuler(hausse.id)"
                        >
                          Annuler
                        </button>
                      </div>
                    } @else {
                      <span class="rien">Aucune</span>
                    }
                  </td>
                  <td>
                    <div class="saisie">
                      <label class="cache" [attr.for]="'val-' + ligne.cle">
                        Nouvelle valeur pour {{ ligne.libelle }}
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        [id]="'val-' + ligne.cle"
                        [placeholder]="symbole(ligne.unite)"
                        #saisie
                        (keydown.enter)="enregistrer(ligne, saisie.value)"
                      />
                      <button
                        type="button"
                        class="btn btn-primaire"
                        [disabled]="store.occupe() || saisie.value === ''"
                        (click)="enregistrer(ligne, saisie.value)"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="panneau" aria-labelledby="titre-historique">
        <h2 id="titre-historique">Historique des changements</h2>
        <div class="defile">
          <table class="tableau">
            <thead>
              <tr>
                <th scope="col">Saisi le</th>
                <th scope="col">Tarif</th>
                <th scope="col" class="num">Valeur</th>
                <th scope="col">Effectif le</th>
                <th scope="col">Auteur</th>
                <th scope="col">État</th>
              </tr>
            </thead>
            <tbody>
              @for (l of store.historique(); track l.id) {
                <tr>
                  <td>{{ l.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>{{ libelle(l.cle) }}</td>
                  <td class="num">
                    <span class="valeur">{{ l.valeur | number: '1.0-4' }}</span>
                  </td>
                  <td>{{ l.effectifLe | date: 'dd/MM/yyyy' }}</td>
                  <td>{{ l.auteurNom ?? 'Système' }}</td>
                  <td>
                    @if (l.annuleLe) {
                      <span class="pastille danger">Annulé</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="vide">Aucun changement enregistré.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </app-admin-shell>
  `,
})
export class TarifsPage implements OnInit {
  protected readonly store = inject(TarifsStore);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected symbole(unite: UniteTarif): string {
    return unite === 'pourcent' ? '%' : 'GNF';
  }

  protected libelle(cle: string): string {
    return this.store.grille().find((l) => l.cle === cle)?.libelle ?? cle;
  }

  protected enregistrer(ligne: LigneGrille, texte: string): void {
    const valeur = Number(texte);
    if (texte.trim() === '' || Number.isNaN(valeur)) return;
    void this.store.modifier(ligne.cle, valeur);
  }

  protected annuler(id: string): void {
    void this.store.annuler(id);
  }
}
