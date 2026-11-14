import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';
import { LigneGrille, UniteTarif } from '../data-access/tarif.model';
import { TarifsStore } from '../application/tarifs.store';

/** Couche présentation : affiche, relaie les actions, ne contient aucune règle de tarif. */
@Component({
  selector: 'app-tarifs-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barre">
      <strong>Walima — Administration</strong>
      <nav aria-label="Menu principal">
        <a routerLink="/">Accueil</a>
        <a routerLink="/tarifs" aria-current="page">Tarifs</a>
      </nav>
      <span class="espace"></span>
      <button type="button" (click)="quitter()">Se déconnecter</button>
    </header>
    <main class="contenu">
      <h1>Tarifs</h1>

      @if (store.erreur(); as erreur) {
        <p role="alert" class="erreur">{{ erreur }}</p>
      }

      <table>
        <caption>
          Grille en vigueur
        </caption>
        <thead>
          <tr>
            <th scope="col">Tarif</th>
            <th scope="col">Valeur</th>
            <th scope="col">Hausse annoncée</th>
            <th scope="col">Nouvelle valeur</th>
          </tr>
        </thead>
        <tbody>
          @for (ligne of store.grille(); track ligne.cle) {
            <tr>
              <th scope="row">{{ ligne.libelle }}</th>
              <td>{{ ligne.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}</td>
              <td>
                @if (ligne.aVenir; as hausse) {
                  {{ hausse.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}, effective le
                  {{ hausse.effectifLe | date: 'dd/MM/yyyy' }}
                  <button
                    type="button"
                    [disabled]="store.occupe()"
                    (click)="annuler(hausse.id)"
                  >
                    Annuler la hausse
                  </button>
                } @else {
                  —
                }
              </td>
              <td>
                <label class="cache" [attr.for]="'val-' + ligne.cle">
                  Nouvelle valeur pour {{ ligne.libelle }}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  [id]="'val-' + ligne.cle"
                  #saisie
                  (keydown.enter)="enregistrer(ligne, saisie.value)"
                />
                <button
                  type="button"
                  [disabled]="store.occupe() || saisie.value === ''"
                  (click)="enregistrer(ligne, saisie.value)"
                >
                  Enregistrer
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>

      <table>
        <caption>
          Historique
        </caption>
        <thead>
          <tr>
            <th scope="col">Tarif</th>
            <th scope="col">Valeur</th>
            <th scope="col">Saisi le</th>
            <th scope="col">Effectif le</th>
            <th scope="col">Auteur</th>
            <th scope="col">État</th>
          </tr>
        </thead>
        <tbody>
          @for (l of store.historique(); track l.id) {
            <tr>
              <td>{{ libelle(l.cle) }}</td>
              <td>{{ l.valeur | number: '1.0-4' }}</td>
              <td>{{ l.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ l.effectifLe | date: 'dd/MM/yyyy' }}</td>
              <td>{{ l.auteurNom ?? 'Système' }}</td>
              <td>{{ l.annuleLe ? 'Annulé' : '' }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6">Aucun changement enregistré.</td>
            </tr>
          }
        </tbody>
      </table>
    </main>
  `,
})
export class TarifsPage implements OnInit {
  protected readonly store = inject(TarifsStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
