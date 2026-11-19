import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CommandeStore } from '../../commande-publique/application/commande.store';
import { CatalogueStore } from '../application/catalogue.store';
import {
  Filtres,
  PAR_PAGE,
  TRIS,
  Tri,
  filtrer,
  lirePrix,
  meilleuresVentes,
  paginer,
  trier,
} from '../application/vitrine-boutique';
import { CarteProduitPublic } from './carte-produit-public';
import { Etape, HerosBoutique } from './heros-boutique';
import { PanierPublic } from './panier-public';

/**
 * Lien partagé du marchand (28.21c) : héros de la boutique, filtres à gauche (bouton « Filtres » sous 62 rem),
 * barre de tri, grille ou liste paginée, meilleures ventes, panier et commande de 28.15.
 */
@Component({
  selector: 'app-catalogue-public-page',
  imports: [DecimalPipe, RouterLink, CarteProduitPublic, HerosBoutique, PanierPublic],
  host: { '(document:keydown.escape)': 'fermerFiltres()' },
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .cadre { width: min(100% - 2rem, 72rem); margin: 2rem auto 3rem; display: grid; gap: 1.5rem; grid-template-columns: 16rem minmax(0, 1fr); grid-template-areas: 'filtres principal' 'ventes principal' 'panier panier'; grid-template-rows: auto 1fr auto; align-items: start; }
    .filtres { grid-area: filtres; }
    .ventes { grid-area: ventes; }
    .principal { grid-area: principal; display: grid; gap: 1.25rem; min-width: 0; }
    app-panier-public { grid-area: panier; }
    .bloc { background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; }
    .bloc h2 { margin: 0; padding: .85rem 1.1rem; font-size: .9375rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #fff; background: var(--wl-nuit); }
    .bloc section { padding: 1rem 1.1rem; border-top: 1px solid var(--wl-bordure); }
    .bloc h3 { margin: 0 0 .6rem; font-size: .8125rem; font-weight: 700; text-transform: uppercase; color: var(--wl-nuit); }
    .cats { list-style: none; margin: 0; padding: 0; display: grid; gap: .15rem; }
    .cats button { display: flex; width: 100%; justify-content: space-between; gap: .5rem; padding: .45rem .55rem; font: inherit; font-size: .875rem; color: var(--wl-texte-doux); text-align: left; background: none; border: 0; border-radius: .4rem; cursor: pointer; }
    .cats button:hover { background: var(--wl-fond); }
    .cats button[aria-pressed='true'] { color: var(--wl-bleu); font-weight: 700; background: rgb(27 68 188 / .08); }
    .cats button:focus-visible, .outils button:focus-visible, .pages button:focus-visible, .fermer:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .prix { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
    .prix .wl-saisie { padding: .6rem .7rem; }
    .prix .wl-btn { grid-column: 1 / -1; padding: .65rem; font-size: .8125rem; }
    .vente { display: flex; gap: .75rem; align-items: center; padding: .75rem 1.1rem; border-top: 1px solid var(--wl-bordure); text-decoration: none; color: inherit; }
    .vente:hover strong { color: var(--wl-bleu); }
    .vente img, .vente .pas-photo { flex: none; width: 3.75rem; height: 3.75rem; object-fit: contain; background: #fff; border: 1px solid var(--wl-bordure); border-radius: .5rem; }
    .vente strong { display: block; font-size: .8125rem; text-transform: uppercase; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .vente span { font-size: .875rem; font-weight: 700; color: var(--wl-bleu); }
    .outils { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem 1.25rem; padding: .7rem 1rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; font-size: .8125rem; color: var(--wl-texte-doux); }
    .outils label { display: inline-flex; align-items: center; gap: .45rem; }
    .outils select { padding: .45rem .6rem; font: inherit; color: var(--wl-texte); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .4rem; }
    .vue { display: inline-flex; gap: .3rem; margin-left: auto; }
    .vue button, .ouvrir-filtres { display: inline-grid; place-items: center; min-width: 2.5rem; min-height: 2.5rem; padding: 0 .6rem; color: var(--wl-texte-doux); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .4rem; cursor: pointer; font: inherit; }
    .vue button[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); border-color: var(--wl-bleu); }
    .ouvrir-filtres { display: none; gap: .4rem; grid-auto-flow: column; font-weight: 600; color: var(--wl-nuit); }
    .compte { margin: 0; font-size: .8125rem; color: var(--wl-discret); }
    .grille { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .grille.liste { grid-template-columns: 1fr; }
    .grille > li { display: grid; }
    .vide { padding: 2rem 1rem; text-align: center; color: var(--wl-texte-doux); background: var(--wl-surface); border: 1px dashed var(--wl-bordure); border-radius: .75rem; }
    .pages { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .35rem; }
    .pages button { min-width: 2.5rem; min-height: 2.5rem; font: inherit; font-size: .875rem; color: var(--wl-texte); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .4rem; cursor: pointer; }
    .pages button[aria-current='page'] { color: var(--wl-nuit); font-weight: 700; background: var(--wl-or); border-color: var(--wl-or); }
    .pages button:disabled { opacity: .45; cursor: default; }
    .tete-filtres { display: none; }
    .fermer { display: inline-grid; place-items: center; width: 2.5rem; height: 2.5rem; color: #fff; background: none; border: 0; border-radius: .4rem; cursor: pointer; }
    .voile { display: none; }
    .aller-panier { position: fixed; right: 1rem; bottom: 1rem; z-index: 5; box-shadow: 0 10px 30px rgb(22 48 107 / .25); }
    .chargement, .erreur { width: min(100% - 2rem, 40rem); margin: 3rem auto; }
    @media (max-width: 62rem) {
      .cadre { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'principal' 'ventes' 'panier'; grid-template-rows: none; }
      .grille { grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); }
      .ouvrir-filtres { display: inline-grid; }
      .filtres { display: none; }
      .filtres.ouvert { display: block; position: fixed; inset: 0 auto 0 0; z-index: 20; width: min(20rem, 88vw); overflow-y: auto; border-radius: 0 .75rem .75rem 0; }
      .filtres.ouvert .tete-filtres { display: flex; align-items: center; justify-content: space-between; padding-right: .4rem; background: var(--wl-nuit); }
      .filtres.ouvert > h2 { display: none; }
      .voile.ouvert { display: block; position: fixed; inset: 0; z-index: 19; background: rgb(22 48 107 / .45); }
    }
  `,
  template: `
    @if (catalogue.catalogue(); as c) {
      <main lang="fr">
        <app-heros-boutique [commerce]="c.commerce" [etapes]="etapes()" />
        <div class="cadre">
          <div class="voile" [class.ouvert]="filtresOuverts()" (click)="fermerFiltres()"></div>
          <aside class="bloc filtres" id="filtres" [class.ouvert]="filtresOuverts()" aria-labelledby="titre-filtres"
            [attr.role]="filtresOuverts() ? 'dialog' : null" [attr.aria-modal]="filtresOuverts() ? 'true' : null">
            <div class="tete-filtres">
              <h2>Trier par</h2>
              <button type="button" class="fermer" (click)="fermerFiltres()" aria-label="Fermer les filtres">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <h2 id="titre-filtres">Trier par</h2>
            <section aria-labelledby="titre-cats">
              <h3 id="titre-cats">Catégories</h3>
              <ul class="cats">
                <li><button type="button" [attr.aria-pressed]="filtres().categorieId === null" (click)="choisirCategorie(null)">Toutes <span>{{ c.produits.length }}</span></button></li>
                @for (k of c.categories; track k.id) {
                  <li><button type="button" [attr.aria-pressed]="filtres().categorieId === k.id" (click)="choisirCategorie(k.id)">{{ k.nom }} <span>{{ compte(k.id) }}</span></button></li>
                }
              </ul>
            </section>
            <section aria-labelledby="titre-prix">
              <h3 id="titre-prix">Prix (GNF)</h3>
              <form class="prix" (submit)="appliquerPrix($event, min.value, max.value)">
                <input #min class="wl-saisie" name="min" inputmode="numeric" placeholder="Min" [value]="filtres().prixMin ?? ''" aria-label="Prix minimum en GNF" />
                <input #max class="wl-saisie" name="max" inputmode="numeric" placeholder="Max" [value]="filtres().prixMax ?? ''" aria-label="Prix maximum en GNF" />
                <button type="submit" class="wl-btn">Appliquer</button>
              </form>
            </section>
          </aside>

          @if (ventes().length) {
            <aside class="bloc ventes" aria-labelledby="titre-ventes">
              <h2 id="titre-ventes">Meilleures ventes</h2>
              @for (p of ventes(); track p.id) {
                <a class="vente" [routerLink]="['/c', c.commerce.id, 'p', p.id]">
                  @if (p.photos[0]; as photo) {
                    <img [src]="photo" alt="" loading="lazy" />
                  } @else {
                    <span class="pas-photo" aria-hidden="true"></span>
                  }
                  <div><strong>{{ p.nom }}</strong><span>{{ p.prixRemise | number: '1.0-0' }} GNF</span></div>
                </a>
              }
            </aside>
          }

          <div class="principal">
            <div class="outils">
              <button type="button" class="ouvrir-filtres" aria-controls="filtres" [attr.aria-expanded]="filtresOuverts()" (click)="ouvrirFiltres()">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
                Filtres
              </button>
              <label>Trier par
                <select (change)="choisirTri($any($event.target).value)">
                  @for (t of tris; track t.valeur) {
                    <option [value]="t.valeur" [selected]="tri() === t.valeur">{{ t.nom }}</option>
                  }
                </select>
              </label>
              <label>Afficher
                <select (change)="choisirParPage(+$any($event.target).value)">
                  @for (n of parPages; track n) {
                    <option [value]="n" [selected]="parPage() === n">{{ n }}</option>
                  }
                </select>
              </label>
              <div class="vue" role="group" aria-label="Affichage">
                <button type="button" [attr.aria-pressed]="mode() === 'grille'" (click)="mode.set('grille')" aria-label="En grille">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                </button>
                <button type="button" [attr.aria-pressed]="mode() === 'liste'" (click)="mode.set('liste')" aria-label="En liste">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
                </button>
              </div>
            </div>
            <p class="compte" aria-live="polite">{{ resultat().total }} produit{{ resultat().total > 1 ? 's' : '' }}</p>

            @if (resultat().elements.length) {
              <ul class="grille" [class.liste]="mode() === 'liste'">
                @for (p of resultat().elements; track p.id) {
                  <li><app-carte-produit-public [produit]="p" [merchantId]="c.commerce.id" [mode]="mode()" /></li>
                }
              </ul>
            } @else {
              <p class="vide">{{ c.produits.length ? 'Aucun produit ne correspond à ces filtres.' : "Aucun produit pour l'instant." }}</p>
            }

            @if (resultat().pages > 1) {
              <nav class="pages" aria-label="Pages">
                <button type="button" (click)="page.set(resultat().page - 1)" [disabled]="resultat().page === 1" aria-label="Page précédente">‹</button>
                @for (n of numeros(); track n) {
                  <button type="button" (click)="page.set(n)" [attr.aria-current]="n === resultat().page ? 'page' : null" [attr.aria-label]="'Page ' + n">{{ n }}</button>
                }
                <button type="button" (click)="page.set(resultat().page + 1)" [disabled]="resultat().page === resultat().pages" aria-label="Page suivante">›</button>
              </nav>
            }
          </div>

          <app-panier-public [merchantId]="c.commerce.id" [livraison]="c.commerce.livraison" />
        </div>
        @if (panier.nombre()) {
          <a class="wl-btn aller-panier" href="#panier" (click)="allerAuPanier($event)">Panier ({{ panier.nombre() }}) · {{ panier.total() | number: '1.0-0' }} GNF</a>
        }
      </main>
    } @else if (catalogue.erreur(); as e) {
      <p class="wl-erreur erreur" role="alert" lang="fr">{{ e }}</p>
    } @else {
      <p class="chargement" lang="fr" aria-live="polite">Chargement de la boutique…</p>
    }
  `,
})
export class CataloguePublicPage implements OnInit {
  protected readonly catalogue = inject(CatalogueStore);
  protected readonly panier = inject(CommandeStore);
  private readonly route = inject(ActivatedRoute);
  protected readonly tris = TRIS;
  protected readonly parPages = PAR_PAGE;

  private readonly router = inject(Router);
  /** La catégorie vit dans l'adresse (`?categorie=`) : fil d'Ariane, retour du navigateur et lien partageable. */
  private readonly categorie = toSignal(this.route.queryParamMap.pipe(map((q) => q.get('categorie'))), {
    initialValue: null,
  });
  private readonly prix = signal<{ prixMin: number | null; prixMax: number | null }>({ prixMin: null, prixMax: null });
  protected readonly filtres = computed<Filtres>(() => ({ categorieId: this.categorie() ?? null, ...this.prix() }));
  protected readonly tri = signal<Tri>('recents');
  protected readonly parPage = signal(PAR_PAGE[0]);
  protected readonly page = signal(1);
  protected readonly mode = signal<'grille' | 'liste'>('grille');
  protected readonly filtresOuverts = signal(false);

  protected readonly resultat = computed(() => {
    const c = this.catalogue.catalogue();
    const liste = c ? trier(filtrer(c.produits, this.filtres()), this.tri()) : [];
    return { ...paginer(liste, this.parPage(), this.page()), total: liste.length };
  });
  protected readonly numeros = computed(() => Array.from({ length: this.resultat().pages }, (_, i) => i + 1));
  protected readonly ventes = computed(() => {
    const c = this.catalogue.catalogue();
    return c ? meilleuresVentes(c) : [];
  });
  protected readonly etapes = computed<Etape[]>(() => {
    const c = this.catalogue.catalogue();
    const k = c?.categories.find((x) => x.id === this.filtres().categorieId);
    const accueil = { nom: 'Accueil', lien: ['/c', c?.commerce.id] };
    return k ? [accueil, { nom: 'Catalogue', lien: ['/c', c!.commerce.id] }, { nom: k.nom }] : [accueil, { nom: 'Catalogue' }];
  });

  constructor() {
    // Le panneau de filtres ouvert sur téléphone : la page derrière ne défile plus.
    effect(() => (document.body.style.overflow = this.filtresOuverts() ? 'hidden' : ''));
    // Une autre catégorie (lien, retour du navigateur) : retour à la première page.
    effect(() => {
      this.categorie();
      untracked(() => this.page.set(1));
    });
    inject(DestroyRef).onDestroy(() => (document.body.style.overflow = ''));
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.panier.ouvrir(id);
    void this.catalogue.chargerPublic(id);
  }

  /** Téléphone : le focus entre dans le panneau, puis revient sur « Filtres » à la fermeture. */
  protected ouvrirFiltres(): void {
    this.filtresOuverts.set(true);
    setTimeout(() => document.querySelector<HTMLElement>('.filtres .fermer')?.focus());
  }

  protected fermerFiltres(): void {
    if (!this.filtresOuverts()) return;
    this.filtresOuverts.set(false);
    setTimeout(() => document.querySelector<HTMLElement>('.ouvrir-filtres')?.focus());
  }

  protected compte(categorieId: string): number {
    return this.catalogue.catalogue()?.produits.filter((p) => p.categorieId === categorieId).length ?? 0;
  }

  protected choisirCategorie(id: string | null): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { categorie: id }, queryParamsHandling: 'merge' });
    this.fermerFiltres();
  }

  protected appliquerPrix(e: Event, min: string, max: string): void {
    e.preventDefault();
    let [a, b] = [lirePrix(min), lirePrix(max)];
    if (a !== null && b !== null && a > b) [a, b] = [b, a];
    this.prix.set({ prixMin: a, prixMax: b });
    this.page.set(1);
    this.fermerFiltres();
  }

  protected choisirTri(t: Tri): void {
    this.tri.set(t);
    this.page.set(1);
  }

  protected choisirParPage(n: number): void {
    this.parPage.set(n);
    this.page.set(1);
  }

  protected allerAuPanier(e: Event): void {
    e.preventDefault();
    document.getElementById('panier')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
