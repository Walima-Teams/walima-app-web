import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { COMMUNES_CONAKRY } from '../../commandes/application/commandes.store';
import { BoutiquesStore } from '../application/boutiques.store';
import { adresseDe, criteresDeAdresse } from '../data-access/marche.api';
import { CarteBoutiqueMarche } from './carte-boutique-marche';

/**
 * « Toutes les boutiques » (35.7, US-27) : les boutiques du marché, Pro
 * d'abord, filtrées par lieu. Les filtres vivent dans l'adresse. Sans compte.
 */
@Component({
  selector: 'app-boutiques-page',
  imports: [RouterLink, CarteBoutiqueMarche],
  providers: [BoutiquesStore],
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .haut { background: var(--wl-surface); border-bottom: 1px solid var(--wl-bordure); }
    .haut > div, main { width: min(100% - 2rem, 64rem); margin: 0 auto; }
    .haut > div { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .9rem 0; }
    .haut img { height: 2rem; display: block; }
    .haut a.retour { font-weight: 600; color: var(--wl-bleu); }
    main { padding: 2rem 0 3rem; }
    h1 { margin: 0 0 .4rem; font-size: clamp(1.75rem, 3.4vw, 2.5rem); font-weight: 700; line-height: 1.15; color: var(--wl-nuit); }
    .sous { margin: 0 0 1.5rem; line-height: 1.65; color: var(--wl-texte-doux); }
    .bf { display: grid; gap: 1rem; margin-bottom: 1.5rem; padding: 1.25rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: 1.25rem; }
    .bf-champs { display: grid; gap: .9rem; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); align-items: end; }
    .bf-case { display: inline-flex; align-items: center; gap: .5rem; font-size: .9375rem; font-weight: 500; color: var(--wl-texte); cursor: pointer; }
    .bf-case input { width: 1.15rem; height: 1.15rem; margin: 0; padding: 0; accent-color: var(--wl-bleu); }
    .bf-actions { display: flex; flex-wrap: wrap; gap: .75rem; }
    .compte { margin: 0 0 1rem; font-weight: 600; color: var(--wl-nuit); }
    .grille { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .plus { display: flex; justify-content: center; margin-top: 1.5rem; }
    .etat { color: var(--wl-texte-doux); }
    .vide { display: flex; flex-direction: column; align-items: flex-start; gap: .9rem; }
    .vide p { margin: 0; font-weight: 600; color: var(--wl-nuit); }
    @media (max-width: 62rem) { .grille { grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); } }
  `,
  template: `
    <header class="haut">
      <div>
        <a routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal.svg" alt="Walima" /></a>
        <a class="retour" routerLink="/marche">Retour au marché</a>
      </div>
    </header>
    <main lang="fr">
      <h1>Toutes les boutiques</h1>
      <p class="sous">Les commerces vérifiés par Walima. Choisissez une commune ou un marché pour trouver une boutique près de chez vous.</p>
      @let c = store.criteres();
      <form class="bf" (submit)="filtrer($event)">
        <div class="bf-champs">
          <label class="wl-champ">
            <span class="wl-label">Commune</span>
            <input class="wl-saisie" name="commune" list="bf-communes" maxlength="100" autocomplete="off" [value]="c.commune ?? ''" />
          </label>
          <datalist id="bf-communes">
            @for (x of communes; track x) {
              <option [value]="x"></option>
            }
          </datalist>
          <label class="wl-champ">
            <span class="wl-label">Marché</span>
            <input class="wl-saisie" name="marche" maxlength="100" placeholder="Madina, Niger…" [value]="c.marche ?? ''" />
          </label>
        </div>
        <label class="bf-case"><input type="checkbox" name="livre" value="1" [checked]="!!c.livre" (change)="filtrer($event)" />Livre chez moi</label>
        <div class="bf-actions">
          <button type="submit" class="wl-btn" [disabled]="store.chargement()">Appliquer</button>
          @if (filtre()) {
            <button type="button" class="wl-btn wl-btn-vide" (click)="aller({})">Effacer les filtres</button>
          }
        </div>
      </form>
      @if (store.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      <p class="compte" aria-live="polite">
        @if (store.total() !== null) {
          {{ store.total() }} {{ store.total() === 1 ? 'boutique' : 'boutiques' }}
        }
      </p>
      @if (store.boutiques().length) {
        <ul class="grille">
          @for (b of store.boutiques(); track b.id) {
            <li><app-carte-boutique-marche [boutique]="b" /></li>
          }
        </ul>
        @if (store.suivante()) {
          <div class="plus">
            <button type="button" class="wl-btn wl-btn-vide" (click)="store.suite()" [disabled]="store.chargement()">{{ store.chargement() ? 'Chargement…' : 'Voir plus de boutiques' }}</button>
          </div>
        }
      } @else if (store.chargement()) {
        <p class="etat">Recherche en cours…</p>
      } @else if (store.total() === 0) {
        <div class="vide">
          <p>{{ filtre() ? 'Aucune boutique avec ces filtres.' : 'Aucune boutique pour le moment.' }}</p>
          @if (filtre()) {
            <button type="button" class="wl-btn wl-btn-vide" (click)="aller({})">Effacer les filtres</button>
          }
        </div>
      }
    </main>
  `,
})
export class BoutiquesPage {
  protected readonly store = inject(BoutiquesStore);
  protected readonly communes = COMMUNES_CONAKRY;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    // Seuls le lieu et la livraison comptent ici : le reste de l'adresse est ignoré.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      const { commune, marche, livre } = criteresDeAdresse(p, []);
      void this.store.ouvrir({ commune, marche, livre });
    });
  }

  protected filtre(): boolean {
    return Object.keys(adresseDe(this.store.criteres())).length > 0;
  }

  protected aller(c: { commune?: string; marche?: string; livre?: boolean }): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: adresseDe(c) });
  }

  protected filtrer(e: Event): void {
    e.preventDefault();
    const form = e.target instanceof HTMLFormElement ? e.target : (e.target as HTMLInputElement).form;
    if (!form) return;
    const d = new FormData(form);
    const texte = (k: string) => String(d.get(k) ?? '').trim().replace(/\s+/g, ' ') || undefined;
    this.aller({ commune: texte('commune'), marche: texte('marche'), livre: d.get('livre') === '1' || undefined });
  }
}
