import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { LigneGrille, UniteTarif } from '../../tarifs/data-access/tarif.model';
import { TarifsPublicsApi } from '../data-access/tarifs-publics.api';

// shortcut: adresse de téléchargement provisoire (page d'accueil du site), à remplacer par le lien de l'APK ou du store.
const LIEN_TELECHARGEMENT = 'https://walima-web.vercel.app/';

@Component({
  selector: 'app-vitrine-page',
  imports: [RouterLink, DecimalPipe, DatePipe],
  styles: `
    :host { display: block; }
    header, main, footer { max-width: 60rem; margin: 0 auto; padding: 1rem 1.25rem; }
    header { display: flex; align-items: center; justify-content: space-between; }
    header img { height: 2rem; }
    .heros { padding: 3rem 1.25rem; text-align: center; }
    .heros h1 { font-size: 2rem; margin: 0 0 .75rem; }
    .actions { display: flex; gap: .75rem; justify-content: center; flex-wrap: wrap; margin-top: 1.5rem; }
    .lien-btn { text-decoration: none; display: inline-block; }
    ul.points { list-style: none; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
    ul.points li { padding: 1rem; background: var(--surface); border: 1px solid var(--bordure); border-radius: var(--rayon); }
    .valeur { font-weight: 700; color: var(--texte); font-variant-numeric: tabular-nums; }
    .hausse { color: var(--attention); font-size: .85rem; }
  `,
  template: `
    <header>
      <img src="walima_logo_horizontal_sombre.svg" alt="Walima" />
      <a class="btn lien-btn" routerLink="/connexion">Se connecter</a>
    </header>
    <main>
      <section class="heros">
        <h1>L'argent de la communauté, simple et clair</h1>
        <p>
          Walima aide les familles, les tontines, les associations et les commerçants de Guinée à
          cotiser, épargner et payer par QR, en francs guinéens, au-dessus du mobile money.
        </p>
        <div class="actions">
          <a class="btn btn-primaire lien-btn" routerLink="/connexion">Se connecter</a>
          <a class="btn lien-btn" [href]="telechargement">Télécharger l'application</a>
        </div>
      </section>

      <section aria-labelledby="titre-points">
        <h2 id="titre-points" class="cache">Ce que fait Walima</h2>
        <ul class="points">
          <li><strong>Tontines et épargne</strong><br />Cotisez ensemble, chaque versement est suivi.</li>
          <li><strong>Associations</strong><br />Une caisse commune et des comptes que tous peuvent lire.</li>
          <li><strong>Paiement QR</strong><br />Payez et encaissez sans espèces.</li>
        </ul>
      </section>

      <section class="panneau" aria-labelledby="titre-tarifs">
        <h2 id="titre-tarifs">Nos tarifs</h2>
        @if (erreur()) {
          <p class="alerte-erreur" role="alert">{{ erreur() }}</p>
        } @else if (grille() === null) {
          <p>Chargement des tarifs…</p>
        } @else {
          <table class="tableau">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col" class="num">Tarif</th>
              </tr>
            </thead>
            <tbody>
              @for (ligne of grille(); track ligne.cle) {
                <tr>
                  <td>{{ ligne.libelle }}</td>
                  <td class="num">
                    <span class="valeur">{{ ligne.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}</span>
                    @if (ligne.aVenir; as hausse) {
                      <div class="hausse">
                        {{ hausse.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }} à partir du
                        {{ hausse.effectifLe | date: 'dd/MM/yyyy' }}
                      </div>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>
    </main>
    <footer><small>Walima, finance communautaire pour la Guinée.</small></footer>
  `,
})
export class VitrinePage implements OnInit {
  private readonly api = inject(TarifsPublicsApi);
  protected readonly grille = signal<LigneGrille[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly telechargement = LIEN_TELECHARGEMENT;

  async ngOnInit(): Promise<void> {
    try {
      this.grille.set(await firstValueFrom(this.api.lire()));
    } catch (e) {
      this.erreur.set(messageDErreur(e));
    }
  }

  protected symbole(unite: UniteTarif): string {
    return unite === 'pourcent' ? '%' : 'GNF';
  }
}
