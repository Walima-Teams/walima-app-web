import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { libelleRemise, prixAffiche } from '../../catalogue/application/vitrine-boutique';
import { MarcheStore } from '../application/marche.store';
import { PanierMarche } from './panier-marche';

/** Le marché (28.19) : chercher un produit dans tous les commerces vérifiés, sans compte. */
@Component({
  selector: 'app-marche-page',
  imports: [DecimalPipe, RouterLink, PanierMarche],
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .haut { background: var(--wl-surface); border-bottom: 1px solid var(--wl-bordure); }
    .haut > div { width: min(100% - 2rem, 64rem); margin: 0 auto; padding: .9rem 0; }
    .haut img { height: 2rem; display: block; }
    main { width: min(100% - 2rem, 64rem); margin: 0 auto; padding: 2rem 0 3rem; }
    h1 { margin: 0 0 .35rem; font-size: clamp(1.75rem, 3.4vw, 2.5rem); font-weight: 700; line-height: 1.15; color: var(--wl-nuit); }
    .sous { margin: 0 0 1.5rem; color: var(--wl-texte-doux); line-height: 1.6; }
    .recherche { display: flex; gap: .75rem; align-items: flex-end; margin-bottom: 1.5rem; }
    .recherche .wl-champ { flex: 1; margin: 0; }
    .recherche .wl-btn { flex: none; }
    .grille { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .mch-carte { display: flex; flex-direction: column; height: 100%; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; transition: transform .3s ease, box-shadow .3s ease; }
    .mch-carte:hover { transform: translateY(-8px); box-shadow: var(--wl-ombre-survol, 0 18px 36px rgb(22 48 107 / .18)); }
    .photo { position: relative; aspect-ratio: 1; background: #fff; }
    .photo img { width: 100%; height: 100%; object-fit: contain; padding: .75rem; box-sizing: border-box; }
    .sans { display: grid; place-items: center; width: 100%; height: 100%; color: var(--wl-bleu-pale); background: var(--wl-fond); }
    .pastille { position: absolute; top: .6rem; right: .6rem; padding: .2rem .55rem; font-size: .6875rem; font-weight: 700; letter-spacing: .04em; color: var(--wl-nuit); background: var(--wl-or); border-radius: .3rem; }
    .pastille.epuise { color: #fff; background: var(--wl-danger); }
    .corps { display: flex; flex-direction: column; flex: 1; gap: .3rem; padding: .9rem 1rem 1rem; min-width: 0; }
    h2 { margin: 0; font-size: .875rem; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; line-height: 1.3; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .prix { margin: 0; font-weight: 700; color: var(--wl-bleu); }
    .avant { margin-left: .35rem; font-size: .8125rem; font-weight: 400; color: var(--wl-discret); }
    .depuis { font-size: .8125rem; font-weight: 400; color: var(--wl-texte-doux); }
    .action a.wl-btn { text-decoration: none; text-align: center; }
    .lettres { margin: 0; font-size: .75rem; color: var(--wl-discret); overflow-wrap: anywhere; }
    .chez { margin: .2rem 0 0; font-size: .8125rem; color: var(--wl-texte-doux); overflow-wrap: anywhere; }
    .chez strong { color: var(--wl-nuit); }
    .action { display: flex; align-items: center; gap: .5rem; margin-top: auto; padding-top: .6rem; }
    .action .wl-btn { flex: 1; padding: .7rem .8rem; font-size: .8125rem; }
    .dans { font-size: .75rem; font-weight: 600; color: var(--wl-ok); white-space: nowrap; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .plus { display: flex; justify-content: center; margin-top: 1.5rem; }
    .etat { color: var(--wl-texte-doux); }
    @media (max-width: 62rem) { .grille { grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); } }
    @media (max-width: 40rem) { .recherche { flex-direction: column; align-items: stretch; } }
    @media (prefers-reduced-motion: reduce) { .mch-carte, .mch-carte:hover { transition: none; transform: none; } }
  `,
  template: `
    <header class="haut">
      <div><a routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal.svg" alt="Walima" /></a></div>
    </header>
    <main lang="fr">
      <h1>Le marché</h1>
      <p class="sous">Cherchez un produit chez tous les commerces vérifiés par Walima. Un seul panier, un seul paiement, même si vous achetez dans plusieurs commerces.</p>
      <form class="recherche" role="search" (submit)="chercher($event)">
        <label class="wl-champ">
          <span class="wl-label">Que cherchez-vous ?</span>
          <input class="wl-saisie" name="q" type="search" required minlength="2" maxlength="60" placeholder="Riz, huile, savon…" [value]="store.cherche() ?? ''" />
        </label>
        <button type="submit" class="wl-btn" [disabled]="store.chargement()">Chercher</button>
      </form>
      @if (store.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      @if (store.cherche(); as q) {
        @if (store.resultats().length) {
          <p class="etat" aria-live="polite">Résultats pour « {{ q }} »</p>
          <ul class="grille">
            @for (p of store.resultats(); track p.id) {
              <li>
                <article class="mch-carte">
                  <div class="photo">
                    @if (p.photo) {
                      <img [src]="p.photo" [alt]="p.nom" loading="lazy" (error)="$any($event.target).hidden = true" />
                    } @else {
                      <span class="sans" aria-hidden="true">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                      </span>
                    }
                    @if (p.enRupture) {
                      <span class="pastille epuise">ÉPUISÉ</span>
                    } @else if (p.remise; as r) {
                      <span class="pastille">{{ libelleRemise(r) }}</span>
                    }
                  </div>
                  <div class="corps">
                    <h2>{{ p.nom }}</h2>
                    <p class="prix">
                      @if (p.aPartirDe != null) {
                        <span class="depuis">à partir de</span> {{ p.aPartirDe | number: '1.0-0' }} GNF
                      } @else {
                        {{ p.prixRemise | number: '1.0-0' }} GNF
                        @if (p.remise) {
                          <s class="avant"><span class="sr">au lieu de </span>{{ p.prix | number: '1.0-0' }} GNF</s>
                        }
                      }
                    </p>
                    <p class="lettres">{{ lettres(prixAffiche(p)) }}</p>
                    <p class="chez">Chez <strong>{{ p.commerce.nom }}</strong>@if (p.commerce.quartier || p.commerce.commune) {, {{ p.commerce.quartier || p.commerce.commune }}}</p>
                    <div class="action">
                      @if (p.enRupture) {
                        <button type="button" class="wl-btn" disabled>Épuisé</button>
                      } @else if (p.aPartirDe != null) {
                        <!-- 35.3 : un produit à variantes se choisit sur sa fiche, dans sa boutique. -->
                        <a class="wl-btn" [routerLink]="['/c', p.commerce.id, 'p', p.id]" [attr.aria-label]="'Choisir la taille ou la couleur de ' + p.nom + ' chez ' + p.commerce.nom">Choisir</a>
                      } @else {
                        <button type="button" class="wl-btn" (click)="store.ajouter(p)" [disabled]="store.quantite(p.id) >= max" [attr.aria-label]="'Ajouter ' + p.nom + ' de ' + p.commerce.nom + ' au panier'">Ajouter au panier</button>
                      }
                      @if (store.quantite(p.id); as n) {
                        <span class="dans" aria-live="polite">{{ n }} au panier</span>
                      }
                    </div>
                  </div>
                </article>
              </li>
            }
          </ul>
          @if (store.suivante()) {
            <div class="plus">
              <button type="button" class="wl-btn wl-btn-vide" (click)="store.suite()" [disabled]="store.chargement()">
                {{ store.chargement() ? 'Chargement…' : 'Voir plus de produits' }}
              </button>
            </div>
          }
        } @else if (store.chargement()) {
          <p class="etat" aria-live="polite">Recherche en cours…</p>
        } @else if (!store.erreur()) {
          <p class="etat" aria-live="polite">Aucun produit trouvé pour « {{ q }} ». Essayez un autre mot.</p>
        }
      }
      <app-panier-marche />
    </main>
  `,
})
export class MarchePage {
  protected readonly store = inject(MarcheStore);
  protected readonly max = QUANTITE_MAX;
  protected readonly libelleRemise = libelleRemise;
  protected readonly prixAffiche = prixAffiche;

  protected chercher(e: Event): void {
    e.preventDefault();
    void this.store.rechercher(String(new FormData(e.target as HTMLFormElement).get('q') ?? ''));
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
