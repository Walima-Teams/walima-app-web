import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Etape, HerosBoutique, HerosLibre } from '../../catalogue/presentation/heros-boutique';
import { COMMUNES_CONAKRY } from '../../commerce/application/livraison.store';
import { ACTIVITES, libelleActivite } from '../../commerce/data-access/activites';
import { MarcheStore } from '../application/marche.store';
import {
  CriteresMarche,
  PAGES_MAX,
  PAR_PAGES,
  PAR_PAGE_DEFAUT,
  ParPage,
  TriMarche,
  adresseDe,
  criteresDeAdresse,
  lieuDe,
} from '../data-access/marche.api';
import { CarteProduitMarche } from './carte-produit-marche';
import { PanierMarche } from './panier-marche';

/**
 * Le marché (28.19, refait en 35.6, au modèle du catalogue d'une boutique en 35.6e) : héros de boutique,
 * recherche façon FAQ, filtres à gauche figés (tiroir sous 62 rem), barre de tri, grille ou liste paginée.
 * Hors du gabarit de la vitrine. Sans compte. L'adresse fait foi (35.7).
 */
@Component({
  selector: 'app-marche-page',
  imports: [RouterLink, HerosBoutique, PanierMarche, CarteProduitMarche],
  host: { '(document:keydown.escape)': 'fermerFiltres()' },
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .mh-corps { width: min(100% - 2rem, 72rem); margin: 0 auto; }
    /* Recherche au modèle exact de la FAQ (vitrine-faq.ts, .aide et .recherche) */
    .mh-aide { position: relative; margin: 3rem 0 0; padding: 3.5rem 1.5rem 3rem; text-align: center; color: var(--wl-nuit); background: #e9edf7; border-radius: 1.5rem; }
    .mh-logo { position: absolute; top: -1.5rem; left: 50%; transform: translateX(-50%); padding: .5rem 1.4rem; background: #fff; border-radius: 999px; }
    .mh-logo img { display: block; height: 2rem; }
    .mh-aide h2 { margin: 0 0 1.5rem; font-size: clamp(1.6rem, 3.2vw, 2rem); font-weight: 700; color: var(--wl-nuit); }
    .mh-recherche { max-width: 26rem; margin-inline: auto; }
    .mh-recherche label { display: block; position: relative; }
    .mh-recherche svg { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: #6b7a9e; }
    .mh-recherche input { width: 100%; height: auto; box-sizing: border-box; margin: 0; padding: .9rem 1rem .9rem 2.7rem; font: inherit; font-size: .875rem; color: var(--wl-nuit); background: #fff; border: 1px solid transparent; border-radius: .6rem; box-shadow: 0 4px 16px rgb(22 48 107 / .08); }
    .mh-recherche input:focus { outline: 0; border-color: var(--wl-bleu); box-shadow: 0 0 0 3px rgb(27 68 188 / .18); }
    /* Mise en page du catalogue d'une boutique (catalogue-public-page.ts) */
    .cadre { width: min(100% - 2rem, 72rem); margin: 2rem auto 3rem; display: grid; gap: 1.5rem; grid-template-columns: 16rem minmax(0, 1fr); align-items: start; scroll-margin-top: 1rem; }
    .gauche { position: sticky; top: 1rem; display: grid; gap: 1.5rem; max-height: calc(100vh - 2rem); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; border-radius: .75rem; }
    .principal { display: grid; gap: 1.25rem; min-width: 0; }
    .bloc { background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; }
    .bloc h2 { margin: 0; padding: .85rem 1.1rem; font-size: .9375rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #fff; background: var(--wl-nuit); }
    .bloc section { padding: 1rem 1.1rem; border-top: 1px solid var(--wl-bordure); }
    .bloc h3 { margin: 0 0 .6rem; font-size: .8125rem; font-weight: 700; text-transform: uppercase; color: var(--wl-nuit); }
    .cats { list-style: none; margin: 0; padding: 0; display: grid; gap: .15rem; }
    .cats button { display: flex; width: 100%; justify-content: space-between; gap: .5rem; padding: .45rem .55rem; font: inherit; font-size: .875rem; color: var(--wl-texte-doux); text-align: left; background: none; border: 0; border-radius: .4rem; cursor: pointer; }
    .cats button:hover { background: var(--wl-fond); }
    .cats button[aria-pressed='true'] { color: var(--wl-bleu); font-weight: 700; background: rgb(27 68 188 / .08); }
    .cats button:focus-visible, .outils button:focus-visible, .pages button:focus-visible, .fermer:focus-visible, .vente:focus-visible, .tout:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .duo { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
    .pile { display: grid; gap: .5rem; }
    .filtres .wl-saisie { padding: .6rem .7rem; }
    .case { display: flex; align-items: center; gap: .5rem; padding: .2rem 0; font-size: .875rem; color: var(--wl-texte); cursor: pointer; }
    .case input { width: 1.15rem; height: 1.15rem; margin: 0; padding: 0; accent-color: var(--wl-bleu); }
    .actions .wl-btn { width: 100%; padding: .65rem; font-size: .8125rem; }
    .actions .wl-btn + .wl-btn { margin-top: .5rem; }
    .vente { display: flex; gap: .75rem; align-items: center; padding: .75rem 1.1rem; border-top: 1px solid var(--wl-bordure); color: inherit; text-decoration: none; }
    .vente:hover strong { color: var(--wl-bleu); }
    .vente img, .vente .pas-photo { flex: none; width: 3.75rem; height: 3.75rem; object-fit: cover; background: var(--wl-fond); border: 1px solid var(--wl-bordure); border-radius: .5rem; }
    .vente strong { display: block; font-size: .8125rem; text-transform: uppercase; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .vente span { font-size: .8125rem; color: var(--wl-texte-doux); }
    .tout { display: block; padding: .8rem 1.1rem; font-size: .875rem; font-weight: 600; color: var(--wl-bleu); text-decoration: underline; text-underline-offset: 3px; border-top: 1px solid var(--wl-bordure); }
    .titre { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--wl-nuit); overflow-wrap: anywhere; }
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
    .vide { display: grid; justify-items: center; gap: .9rem; padding: 2rem 1rem; text-align: center; color: var(--wl-texte-doux); background: var(--wl-surface); border: 1px dashed var(--wl-bordure); border-radius: .75rem; }
    .vide p { margin: 0; overflow-wrap: anywhere; }
    .pages { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .35rem; }
    .pages button, .pages span { min-width: 2.5rem; min-height: 2.5rem; font: inherit; font-size: .875rem; }
    .pages button { color: var(--wl-texte); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .4rem; cursor: pointer; }
    .pages span { display: inline-grid; place-items: center; color: var(--wl-discret); }
    .pages button[aria-current='page'] { color: var(--wl-nuit); font-weight: 700; background: var(--wl-or); border-color: var(--wl-or); }
    .pages button:disabled { opacity: .45; cursor: default; }
    .tete-filtres { display: none; }
    .fermer { display: inline-grid; place-items: center; width: 2.5rem; height: 2.5rem; color: #fff; background: none; border: 0; border-radius: .4rem; cursor: pointer; }
    .voile { display: none; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (max-width: 62rem) {
      .cadre { grid-template-columns: minmax(0, 1fr); }
      .gauche { display: contents; }
      .ventes { order: 1; }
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
    <main lang="fr">
      <app-heros-boutique [libre]="heros()" [etapes]="etapes()" />
      <div class="mh-corps">
        <!-- Bloc de recherche au modèle exact de la FAQ (vitrine-faq.ts, .aide) ; Entrée envoie (pas de bouton). -->
        <section class="mh-aide" aria-labelledby="mh-aide-titre">
          <div class="mh-logo"><img src="walima_logo_horizontal.svg" alt="Walima" /></div>
          <h2 id="mh-aide-titre">Que cherchez-vous ?</h2>
          <form class="mh-recherche" role="search" (submit)="chercher($event)">
            <label>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input name="q" type="search" enterkeyhint="search" minlength="2" maxlength="60" placeholder="Rechercher un produit" aria-label="Rechercher un produit" [value]="store.criteres().q ?? ''" />
            </label>
          </form>
        </section>
      </div>

      @let c = store.criteres();
      <div class="cadre" id="mh-resultats">
        <div class="voile" [class.ouvert]="filtresOuverts()" (click)="fermerFiltres()"></div>
        <div class="gauche">
          <aside class="bloc filtres" id="filtres" [class.ouvert]="filtresOuverts()" aria-labelledby="titre-filtres"
            [attr.role]="filtresOuverts() ? 'dialog' : null" [attr.aria-modal]="filtresOuverts() ? 'true' : null">
            <div class="tete-filtres">
              <h2>Trier par</h2>
              <button type="button" class="fermer" (click)="fermerFiltres()" aria-label="Fermer les filtres">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <h2 id="titre-filtres">Trier par</h2>
            @if (store.accueil()?.rayons?.length) {
              <section aria-labelledby="titre-rayons">
                <h3 id="titre-rayons">Rayons</h3>
                <ul class="cats">
                  <li><button type="button" [attr.aria-pressed]="!c.rayon" (click)="choisirRayon(undefined)">Tous <span>{{ produitsDuMarche() }}</span></button></li>
                  @for (r of store.accueil()!.rayons; track r.code) {
                    <li><button type="button" [attr.aria-pressed]="c.rayon === r.code" (click)="choisirRayon(r.code)">{{ nomRayon(r.code) }} <span>{{ r.produits }}</span></button></li>
                  }
                </ul>
              </section>
            }
            <form (submit)="filtrer($event)">
              <section aria-labelledby="titre-prix">
                <h3 id="titre-prix">Prix (GNF)</h3>
                <div class="duo">
                  <input class="wl-saisie" name="prixMin" inputmode="numeric" maxlength="13" autocomplete="off" placeholder="Min" aria-label="Prix minimum en GNF" [value]="c.prixMin ?? ''" />
                  <input class="wl-saisie" name="prixMax" inputmode="numeric" maxlength="13" autocomplete="off" placeholder="Max" aria-label="Prix maximum en GNF" [value]="c.prixMax ?? ''" />
                </div>
              </section>
              <section aria-labelledby="titre-lieu">
                <h3 id="titre-lieu">Lieu</h3>
                <div class="pile">
                  <input class="wl-saisie" name="commune" list="mf-communes" maxlength="100" autocomplete="off" placeholder="Commune" aria-label="Commune" [value]="c.commune ?? ''" />
                  <datalist id="mf-communes">
                    @for (x of communes; track x) {
                      <option [value]="x"></option>
                    }
                  </datalist>
                  <input class="wl-saisie" name="marche" maxlength="100" placeholder="Marché : Madina, Niger…" aria-label="Marché" [value]="c.marche ?? ''" />
                </div>
              </section>
              <section aria-labelledby="titre-variante">
                <h3 id="titre-variante">Taille et couleur</h3>
                <div class="duo">
                  <input class="wl-saisie" name="taille" maxlength="30" placeholder="38, XL…" aria-label="Taille" [value]="c.taille ?? ''" />
                  <input class="wl-saisie" name="couleur" maxlength="30" placeholder="Rouge…" aria-label="Couleur" [value]="c.couleur ?? ''" />
                </div>
              </section>
              <section aria-label="Livraison et promotion">
                <label class="case"><input type="checkbox" name="livre" value="1" [checked]="!!c.livre" (change)="filtrer($event)" />Livre chez moi</label>
                <label class="case"><input type="checkbox" name="promo" value="1" [checked]="!!c.promo" (change)="filtrer($event)" />En promo</label>
              </section>
              <section class="actions">
                <button type="submit" class="wl-btn" [disabled]="store.chargement()">Appliquer</button>
                @if (store.filtre()) {
                  <button type="button" class="wl-btn wl-btn-vide" (click)="effacer()">Effacer les filtres</button>
                }
              </section>
            </form>
          </aside>

          @if (store.accueil()?.misesEnAvant?.length) {
            <aside class="bloc ventes" aria-labelledby="titre-boutiques">
              <h2 id="titre-boutiques">Boutiques à découvrir</h2>
              @for (b of store.accueil()!.misesEnAvant; track b.id) {
                <a class="vente" [routerLink]="['/c', b.id]">
                  @if (b.couverture; as photo) {
                    <img [src]="photo" alt="" loading="lazy" />
                  } @else {
                    <span class="pas-photo" aria-hidden="true"></span>
                  }
                  <div><strong>{{ b.nom }}</strong><span>{{ b.quartier || b.commune || nomRayon(b.activite) }}</span></div>
                </a>
              }
              <a class="tout" routerLink="/marche/boutiques" [queryParams]="lieu()">Toutes les boutiques</a>
            </aside>
          }
        </div>

        <div class="principal">
          <h2 class="titre">{{ titre() }}</h2>
          @if (store.erreur(); as e) {
            <p class="wl-erreur" role="alert">{{ e }}</p>
          }
          <div class="outils">
            <button type="button" class="ouvrir-filtres" aria-controls="filtres" [attr.aria-expanded]="filtresOuverts()" (click)="ouvrirFiltres()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
              Filtres{{ nbFiltres() ? ' (' + nbFiltres() + ')' : '' }}
            </button>
            <label>Trier par
              <select (change)="trier($event)">
                @for (t of tris(); track t.id) {
                  <option [value]="t.id" [selected]="t.id === (c.tri ?? triParDefaut())">{{ t.nom }}</option>
                }
              </select>
            </label>
            <label>Afficher
              <select (change)="afficher($event)">
                @for (n of parPages; track n) {
                  <option [value]="n" [selected]="n === parPage()">{{ n }}</option>
                }
              </select>
            </label>
            <div class="vue" role="group" aria-label="Affichage">
              <button type="button" [attr.aria-pressed]="mode() === 'grille'" (click)="choisirVue('grille')" aria-label="En grille">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
              </button>
              <button type="button" [attr.aria-pressed]="mode() === 'liste'" (click)="choisirVue('liste')" aria-label="En liste">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
              </button>
            </div>
          </div>
          <p class="compte" aria-live="polite">{{ compte() }}</p>

          @if (store.resultats().length) {
            <ul class="grille" [class.liste]="mode() === 'liste'">
              @for (p of store.resultats(); track p.id) {
                <li><app-carte-produit-marche [produit]="p" [mode]="mode()" /></li>
              }
            </ul>
          } @else if (!store.chargement() && !store.erreur()) {
            <div class="vide">
              <p>{{ texteVide() }}</p>
              @if (horsPages()) {
                <button type="button" class="wl-btn wl-btn-vide" (click)="allerPage(1)">Revenir à la première page</button>
              } @else if (store.filtre()) {
                <button type="button" class="wl-btn wl-btn-vide" (click)="effacer()">Effacer les filtres</button>
              }
            </div>
          }

          @if (pages() > 1) {
            <nav class="pages" aria-label="Pages">
              <button type="button" (click)="allerPage(page() - 1)" [disabled]="page() === 1" aria-label="Page précédente">‹</button>
              @for (n of numeros(); track $index) {
                @if (n) {
                  <button type="button" (click)="allerPage(n)" [attr.aria-current]="n === page() ? 'page' : null" [attr.aria-label]="'Page ' + n">{{ n }}</button>
                } @else {
                  <span aria-hidden="true">…</span>
                }
              }
              <button type="button" (click)="allerPage(page() + 1)" [disabled]="page() >= pages()" aria-label="Page suivante">›</button>
            </nav>
          }
        </div>
      </div>
      <app-panier-marche />
    </main>
  `,
})
export class MarchePage {
  protected readonly store = inject(MarcheStore);
  protected readonly communes = COMMUNES_CONAKRY;
  protected readonly parPages = PAR_PAGES;
  /** Lue dans l'adresse (`vue=liste`) ; ce n'est pas un critère : la changer ne relit pas la liste. */
  protected readonly mode = signal<'grille' | 'liste'>('grille');
  protected readonly filtresOuverts = signal(false);

  /** Tous les produits en vente (somme des rayons de l'accueil). */
  protected readonly produitsDuMarche = computed(() => (this.store.accueil()?.rayons ?? []).reduce((s, r) => s + r.produits, 0));

  protected readonly heros = computed<HerosLibre>(() => {
    const a = this.store.accueil();
    const n = this.produitsDuMarche();
    return {
      titre: 'Le marché Walima',
      couverture: '/photos/marche-hero.jpg',
      infos: [
        ...(a ? [{ icone: 'boutique' as const, texte: `${a.boutiques} boutique${a.boutiques > 1 ? 's vérifiées' : ' vérifiée'}` }] : []),
        ...(a ? [{ icone: 'produits' as const, texte: `${n} produit${n > 1 ? 's' : ''}` }] : []),
        { icone: 'lieu' as const, texte: 'Conakry' },
      ],
      partage: {
        photo: '/photos/marche-hero.jpg',
        titre: 'Le marché Walima',
        ligne: 'Les commerces vérifiés de Conakry, un seul panier',
        lien: `${location.origin}/marche`,
      },
      libellePartage: 'Partager le marché : image et lien',
    };
  });

  protected readonly etapes = computed<Etape[]>(() => {
    const rayon = this.store.criteres().rayon;
    const accueil = { nom: 'Accueil', lien: ['/'] };
    return rayon ? [accueil, { nom: 'Marché', lien: ['/marche'] }, { nom: this.nomRayon(rayon) }] : [accueil, { nom: 'Marché' }];
  });

  protected readonly titre = computed(() => {
    const { q, rayon } = this.store.criteres();
    const dans = rayon ? ` dans le rayon ${this.nomRayon(rayon)}` : '';
    if (q) return `Résultats pour « ${q} »${dans}`;
    return rayon ? `Rayon ${this.nomRayon(rayon)}` : 'Nouveautés du marché';
  });

  protected readonly parPage = computed<ParPage>(() => this.store.criteres().parPage ?? PAR_PAGE_DEFAUT);
  protected readonly page = computed(() => this.store.criteres().page ?? 1);
  /** Le serveur refuse au-delà de `PAGES_MAX`. */
  protected readonly pages = computed(() =>
    Math.min(PAGES_MAX, Math.ceil((this.store.totaux()?.produits ?? 0) / this.parPage())),
  );
  /** Une adresse qui vise une page qui n'existe plus (produits retirés depuis). */
  protected readonly horsPages = computed(() => !!this.store.totaux()?.produits && this.page() > this.pages());
  /** Première, dernière, et deux de part et d'autre de la page ouverte ; 0 = « … ». */
  protected readonly numeros = computed(() => {
    const [p, n] = [this.page(), this.pages()];
    const garde = Array.from({ length: n }, (_, i) => i + 1).filter((i) => i === 1 || i === n || Math.abs(i - p) <= 2);
    return garde.flatMap((i, k) => (k && i - garde[k - 1] > 1 ? [0, i] : [i]));
  });

  protected readonly compte = computed(() => {
    const t = this.store.totaux();
    if (!t) return this.store.chargement() ? 'Recherche en cours…' : '';
    return `${t.produits} produit${t.produits > 1 ? 's' : ''}`;
  });

  protected readonly texteVide = computed(() => {
    const { q, rayon } = this.store.criteres();
    if (this.horsPages()) return 'Aucun produit sur cette page.';
    if (q) return `Aucun produit pour « ${q} ».`;
    if (this.nbFiltres()) return 'Aucun produit avec ces filtres.';
    return rayon ? 'Aucun produit dans ce rayon.' : 'Aucun produit en vente pour le moment.';
  });

  /** Filtres du panneau (la recherche, le rayon, le tri et les pages ont leur place à eux). */
  protected readonly nbFiltres = computed(
    () =>
      Object.keys(
        adresseDe({ ...this.store.criteres(), q: undefined, rayon: undefined, tri: undefined, page: undefined, parPage: undefined }),
      ).length,
  );
  /** « Toutes les boutiques » garde le lieu et la livraison choisis. */
  protected readonly lieu = computed(() => adresseDe({ ...lieuDe(this.store.criteres()), q: undefined, rayon: undefined }));
  /** Le serveur trie par pertinence avec une recherche, par nouveautés sans. */
  protected readonly triParDefaut = computed<TriMarche>(() => (this.store.criteres().q ? 'pertinence' : 'nouveautes'));
  protected readonly tris = computed(() => [
    ...(this.store.criteres().q ? [{ id: 'pertinence' as const, nom: 'Pertinence' }] : []),
    { id: 'nouveautes' as const, nom: 'Nouveautés' },
    { id: 'prix_croissant' as const, nom: 'Prix croissant' },
    { id: 'prix_decroissant' as const, nom: 'Prix décroissant' },
  ]);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  /** L'adresse fait foi (35.7) : un lien partagé ou rechargé redonne la même liste. */
  constructor() {
    const rayons = ACTIVITES.map((a) => a.code);
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((p) => {
        this.mode.set(p.get('vue') === 'liste' ? 'liste' : 'grille');
        void this.store.ouvrir(criteresDeAdresse(p, rayons));
      });
    // Le panneau de filtres ouvert sur téléphone : la page derrière ne défile plus.
    effect(() => (document.body.style.overflow = this.filtresOuverts() ? 'hidden' : ''));
    inject(DestroyRef).onDestroy(() => (document.body.style.overflow = ''));
  }

  /** Tout critère changé ramène à la première page, sauf `allerPage`. */
  private aller(c: CriteresMarche): void {
    // scroll 'manual' : le routeur (scrollPositionRestoration 'top') remontait en haut et annulait
    // le défilement vers les résultats ; un filtre changé ne doit pas non plus ramener au héros.
    const vue = this.mode() === 'liste' ? { vue: 'liste' } : {};
    void this.router.navigate([], { relativeTo: this.route, queryParams: { ...adresseDe(c), ...vue }, scroll: 'manual' });
  }

  protected choisirVue(m: 'grille' | 'liste'): void {
    this.mode.set(m);
    this.aller(this.store.criteres());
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

  /** Le nombre par page est un choix d'affichage : il reste. */
  protected effacer(): void {
    this.aller({ parPage: this.store.criteres().parPage });
    this.fermerFiltres();
  }

  protected trier(e: Event): void {
    this.aller({ ...this.store.criteres(), page: undefined, tri: (e.target as HTMLSelectElement).value as TriMarche });
  }

  protected afficher(e: Event): void {
    const n = Number((e.target as HTMLSelectElement).value) as ParPage;
    this.aller({ ...this.store.criteres(), page: undefined, parPage: n });
  }

  protected allerPage(n: number): void {
    this.aller({ ...this.store.criteres(), page: n });
    this.versResultats();
  }

  /** Le panneau entier (envoyé, ou une case cochée) ; la recherche, le rayon, le tri et l'affichage restent. */
  protected filtrer(e: Event): void {
    e.preventDefault();
    const form = e.target instanceof HTMLFormElement ? e.target : (e.target as HTMLInputElement).form;
    if (!form) return;
    const d = new FormData(form);
    const texte = (k: string) => String(d.get(k) ?? '').trim().replace(/\s+/g, ' ') || undefined;
    const prix: (number | undefined)[] = [];
    for (const k of ['prixMin', 'prixMax']) {
      const v = (texte(k) ?? '').replace(/[\s.]/g, '');
      if (v && (!/^\d{1,10}$/.test(v) || Number(v) > 1_000_000_000)) {
        this.store.signaler('Prix : des chiffres seulement, au plus 1 000 000 000 GNF.');
        return;
      }
      prix.push(v ? Number(v) : undefined);
    }
    const [prixMin, prixMax] = prix;
    if (prixMin != null && prixMax != null && prixMin > prixMax) {
      this.store.signaler('Le prix minimum dépasse le prix maximum.');
      return;
    }
    this.store.signaler(null);
    const { q, rayon, tri, parPage } = this.store.criteres();
    this.aller({
      q, rayon, tri, parPage, prixMin, prixMax,
      commune: texte('commune'), marche: texte('marche'), taille: texte('taille'), couleur: texte('couleur'),
      livre: d.get('livre') === '1' || undefined,
      promo: d.get('promo') === '1' || undefined,
    });
    // Une case cochée laisse le tiroir ouvert (on en coche souvent plusieurs) ; « Appliquer » le ferme.
    if (e.target instanceof HTMLFormElement) this.fermerFiltres();
  }

  protected nomRayon(code: string): string {
    return libelleActivite(code) ?? code;
  }

  /** Recherche vide = tous les produits (le rayon et les filtres restent). */
  protected chercher(e: Event): void {
    e.preventDefault();
    const q = String(new FormData(e.target as HTMLFormElement).get('q') ?? '').trim().replace(/\s+/g, ' ');
    if (q.length === 1) {
      this.store.signaler('Tapez au moins 2 lettres.');
      return;
    }
    // Le tri « pertinence » n'a de sens qu'avec une recherche.
    const { tri } = this.store.criteres();
    this.aller({ ...this.store.criteres(), page: undefined, q: q || undefined, tri: !q && tri === 'pertinence' ? undefined : tri });
    this.versResultats();
  }

  /** Un rayon (undefined = tous) ; le même rayon le retire. */
  protected choisirRayon(code: string | undefined): void {
    const c = this.store.criteres();
    this.aller({ ...c, page: undefined, rayon: code !== c.rayon ? code : undefined });
    this.fermerFiltres();
    this.versResultats();
  }

  /** Héros et recherche sont hauts : sans ce défilement, les résultats restent hors de l'écran. */
  private versResultats(): void {
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('mh-resultats')?.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'start' });
  }
}
