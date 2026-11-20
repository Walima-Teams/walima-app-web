import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { libelleActivite } from '../../commerce/data-access/activites';
import { MarcheStore, OngletMarche } from '../application/marche.store';
import { CarteBoutiqueMarche } from './carte-boutique-marche';
import { CarteProduitMarche } from './carte-produit-marche';
import { PanierMarche } from './panier-marche';

/**
 * Le marché (28.19, refait en 35.6) : un héros (recherche, rayons, boutiques
 * mises en avant), puis les onglets Produits et Boutiques. Sans compte.
 */
@Component({
  selector: 'app-marche-page',
  imports: [RouterLink, PanierMarche, CarteProduitMarche, CarteBoutiqueMarche],
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .haut { background: var(--wl-surface); border-bottom: 1px solid var(--wl-bordure); }
    .haut > div, .mh-in, main { width: min(100% - 2rem, 64rem); margin: 0 auto; }
    .haut > div { padding: .9rem 0; }
    .haut img { height: 2rem; display: block; }
    .mh-heros { position: relative; overflow: hidden; color: #fff; background: radial-gradient(60% 80% at 85% 10%, rgb(27 68 188 / .6), transparent 70%), radial-gradient(40% 60% at 5% 100%, rgb(240 160 48 / .18), transparent 70%), #16306B; }
    .mh-in { padding: 3.5rem 0 3rem; }
    h1 { margin: 0 0 .6rem; font-size: clamp(2.1rem, 4.3vw, 3.9rem); font-weight: 700; line-height: 1.1; text-transform: uppercase; color: #fff; }
    .mh-sous { max-width: 44rem; margin: 0 0 1.75rem; line-height: 1.65; color: var(--wl-bleu-pale); }
    .mh-recherche { display: flex; gap: .75rem; align-items: flex-end; max-width: 44rem; }
    .mh-recherche .wl-champ { flex: 1; margin: 0; }
    .mh-recherche .wl-label { color: #fff; }
    .mh-recherche .wl-btn { flex: none; }
    .mh-rayons { list-style: none; display: flex; flex-wrap: wrap; gap: .5rem; margin: 1.5rem 0 0; padding: 0; }
    .mh-rayons button { display: inline-flex; align-items: center; gap: .45rem; padding: .45rem .9rem; font: inherit; font-size: .875rem; font-weight: 600; color: #fff; background: rgb(255 255 255 / .08); border: 1px solid rgb(255 255 255 / .35); border-radius: 999px; cursor: pointer; transition: background .2s, color .2s; }
    .mh-rayons button:hover { background: rgb(255 255 255 / .18); }
    .mh-rayons button[aria-pressed='true'] { color: var(--wl-nuit); background: #fff; border-color: #fff; }
    .mh-rayons button:focus-visible { outline: 3px solid var(--wl-or); outline-offset: 2px; }
    .mh-rayons .n { font-size: .75rem; font-weight: 500; opacity: .8; }
    .mh-avant-titre { margin: 2.25rem 0 .9rem; font-size: 1.0625rem; font-weight: 700; color: #fff; }
    .mh-avant { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(4, minmax(0, 1fr)); }
    main { padding: 2rem 0 3rem; }
    .mh-entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: 1rem; }
    .mh-entete h2 { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .mh-onglets { display: flex; gap: .25rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--wl-bordure); }
    .mh-onglets button { padding: .75rem 1.1rem; font: inherit; font-weight: 600; color: var(--wl-texte-doux); background: none; border: 0; border-bottom: 3px solid transparent; margin-bottom: -1px; cursor: pointer; }
    .mh-onglets button:hover { color: var(--wl-bleu); }
    .mh-onglets button[aria-selected='true'] { color: var(--wl-nuit); border-bottom-color: var(--wl-bleu); }
    .mh-onglets button:focus-visible { outline: none; box-shadow: var(--wl-focus, 0 0 0 3px rgb(27 68 188 / .16)); border-radius: .5rem .5rem 0 0; }
    .grille { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .plus { display: flex; justify-content: center; margin-top: 1.5rem; }
    .etat { color: var(--wl-texte-doux); }
    .vide { display: flex; flex-direction: column; align-items: flex-start; gap: .9rem; }
    .vide p { margin: 0; font-weight: 600; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (max-width: 62rem) {
      .grille { grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); }
      .mh-avant { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(13.5rem, 15rem); overflow-x: auto; padding-bottom: .5rem; }
    }
    @media (max-width: 40rem) {
      .mh-in { padding: 2.25rem 0 2rem; }
      .mh-recherche { flex-direction: column; align-items: stretch; }
      .mh-onglets button { flex: 1; padding: .75rem .5rem; }
    }
    @media (prefers-reduced-motion: reduce) { .mh-rayons button { transition: none; } }
  `,
  template: `
    <header class="haut">
      <div><a routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal.svg" alt="Walima" /></a></div>
    </header>
    <section class="mh-heros" lang="fr">
      <div class="mh-in">
        <h1>Le marché Walima</h1>
        <p class="mh-sous">Cherchez un produit chez tous les commerces vérifiés par Walima. Un seul panier, un seul paiement, même si vous achetez dans plusieurs boutiques.</p>
        <form class="mh-recherche" role="search" (submit)="chercher($event)">
          <label class="wl-champ">
            <span class="wl-label">Que cherchez-vous ?</span>
            <input class="wl-saisie" name="q" type="search" minlength="2" maxlength="60" placeholder="Robe, riz, téléphone…" [value]="store.criteres().q ?? ''" />
          </label>
          <button type="submit" class="wl-btn wl-btn-or" [disabled]="store.chargement()">Chercher</button>
        </form>
        @if (store.accueil(); as a) {
          @if (a.rayons.length) {
            <ul class="mh-rayons" aria-label="Rayons">
              @for (r of a.rayons; track r.code) {
                <li>
                  <button type="button" [attr.aria-pressed]="store.criteres().rayon === r.code" (click)="choisirRayon(r.code)">
                    {{ nomRayon(r.code) }} <span class="n">{{ r.produits }}<span class="sr"> produits</span></span>
                  </button>
                </li>
              }
            </ul>
          }
          @if (a.misesEnAvant.length) {
            <h2 class="mh-avant-titre">Boutiques à découvrir</h2>
            <ul class="mh-avant">
              @for (b of a.misesEnAvant; track b.id) {
                <li><app-carte-boutique-marche [boutique]="b" /></li>
              }
            </ul>
          }
        }
      </div>
    </section>
    <main lang="fr" id="mh-resultats">
      @if (store.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      <div class="mh-entete">
        <h2>{{ titre() }}</h2>
        @if (store.filtre() && !vide()) {
          <button type="button" class="wl-btn wl-btn-vide" (click)="store.effacer()">Effacer les filtres</button>
        }
      </div>
      <div class="mh-onglets" role="tablist" aria-label="Résultats du marché">
        @for (o of onglets; track o.id) {
          <button type="button" role="tab" [id]="'mh-og-' + o.id" aria-controls="mh-panneau"
            [attr.aria-selected]="store.onglet() === o.id" [attr.tabindex]="store.onglet() === o.id ? 0 : -1"
            (click)="store.changerOnglet(o.id)" (keydown)="fleches($event)">{{ o.nom }}{{ compte(o.id) }}</button>
        }
      </div>
      <p class="sr" aria-live="polite">{{ annonce() }}</p>
      <div id="mh-panneau" role="tabpanel" [attr.aria-labelledby]="'mh-og-' + store.onglet()">
        @if (store.onglet() === 'produits') {
          @if (store.resultats().length) {
            <ul class="grille">
              @for (p of store.resultats(); track p.id) {
                <li><app-carte-produit-marche [produit]="p" /></li>
              }
            </ul>
            @if (store.suivante()) {
              <div class="plus">
                <button type="button" class="wl-btn wl-btn-vide" (click)="store.suite()" [disabled]="store.chargement()">{{ store.chargement() ? 'Chargement…' : 'Voir plus de produits' }}</button>
              </div>
            }
          }
        } @else if (store.boutiques().length) {
          <ul class="grille">
            @for (b of store.boutiques(); track b.id) {
              <li><app-carte-boutique-marche [boutique]="b" /></li>
            }
          </ul>
          @if (store.suivanteBoutiques()) {
            <div class="plus">
              <button type="button" class="wl-btn wl-btn-vide" (click)="store.suite()" [disabled]="store.chargement()">{{ store.chargement() ? 'Chargement…' : 'Voir plus de boutiques' }}</button>
            </div>
          }
        }
        @if (vide()) {
          @if (store.chargement()) {
            <p class="etat">Recherche en cours…</p>
          } @else if (!store.erreur()) {
            <div class="vide">
              <p>{{ texteVide() }}</p>
              @if (store.filtre()) {
                <button type="button" class="wl-btn wl-btn-vide" (click)="store.effacer()">Effacer les filtres</button>
              }
            </div>
          }
        }
      </div>
      <app-panier-marche />
    </main>
  `,
})
export class MarchePage {
  protected readonly store = inject(MarcheStore);
  protected readonly onglets: { id: OngletMarche; nom: string }[] = [
    { id: 'produits', nom: 'Produits' },
    { id: 'boutiques', nom: 'Boutiques' },
  ];

  /** L'onglet ouvert n'a rien à montrer (pas encore lu, ou rien trouvé). */
  protected readonly vide = computed(() =>
    this.store.onglet() === 'produits' ? !this.store.resultats().length : !this.store.boutiques().length,
  );

  protected readonly titre = computed(() => {
    const { q, rayon } = this.store.criteres();
    const dans = rayon ? ` dans le rayon ${this.nomRayon(rayon)}` : '';
    if (q) return `Résultats pour « ${q} »${dans}`;
    return rayon ? `Rayon ${this.nomRayon(rayon)}` : 'Nouveautés du marché';
  });

  protected readonly texteVide = computed(() => {
    const { q, rayon } = this.store.criteres();
    const quoi = this.store.onglet() === 'produits' ? 'Aucun produit' : 'Aucune boutique';
    if (q) return `${quoi} pour « ${q} ».`;
    return rayon ? `${quoi} dans ce rayon.` : `${quoi} en vente pour le moment.`;
  });

  protected readonly annonce = computed(() => {
    const t = this.store.totaux();
    return t ? `${t.produits} produits et ${t.boutiques} boutiques trouvés.` : '';
  });

  constructor() {
    void this.store.ouvrir();
  }

  protected compte(o: OngletMarche): string {
    const t = this.store.totaux();
    return t ? ` (${o === 'produits' ? t.produits : t.boutiques})` : '';
  }

  protected nomRayon(code: string): string {
    return libelleActivite(code) ?? code;
  }

  protected chercher(e: Event): void {
    e.preventDefault();
    void this.store.rechercher(String(new FormData(e.target as HTMLFormElement).get('q') ?? ''));
    this.versResultats();
  }

  protected choisirRayon(code: string): void {
    void this.store.choisirRayon(code);
    this.versResultats();
  }

  /** Le héros est haut : sans ce défilement, les résultats restent hors de l'écran. */
  private versResultats(): void {
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('mh-resultats')?.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'start' });
  }

  /** Onglets au clavier : les flèches passent à l'autre onglet (modèle ARIA). */
  protected fleches(e: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const autre: OngletMarche = this.store.onglet() === 'produits' ? 'boutiques' : 'produits';
    const cible = e.key === 'Home' ? 'produits' : e.key === 'End' ? 'boutiques' : autre;
    void this.store.changerOnglet(cible);
    document.getElementById(`mh-og-${cible}`)?.focus();
  }
}
