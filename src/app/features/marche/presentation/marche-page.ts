import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { COMMUNES_CONAKRY } from '../../commandes/application/commandes.store';
import { ACTIVITES, libelleActivite } from '../../commerce/data-access/activites';
import { MarcheStore, OngletMarche } from '../application/marche.store';
import { CriteresMarche, TriMarche, adresseDe, criteresDeAdresse, lieuDe } from '../data-access/marche.api';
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
    .mh-avant-tete { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .5rem 1rem; margin: 2.25rem 0 .9rem; }
    .mh-avant-tete .mh-avant-titre { margin: 0; }
    .mh-tout { font-weight: 600; color: #fff; text-underline-offset: 3px; }
    .mh-tout:focus-visible { outline: 3px solid var(--wl-or); outline-offset: 2px; border-radius: .25rem; }
    .mh-entete .mf-tri { display: flex; align-items: center; gap: .5rem; }
    .mf-tri .wl-saisie { width: auto; padding-block: .55rem; }
    .mf { margin-bottom: 1.25rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: 1.25rem; }
    .mf summary { padding: .9rem 1.25rem; font-weight: 600; color: var(--wl-nuit); cursor: pointer; border-radius: 1.25rem; }
    .mf summary:focus-visible { outline: none; box-shadow: var(--wl-focus, 0 0 0 3px rgb(27 68 188 / .16)); }
    .mf form { display: grid; gap: 1rem; padding: 0 1.25rem 1.25rem; }
    .mf-champs { display: grid; gap: .9rem; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); }
    .mf-cases { display: flex; flex-wrap: wrap; gap: .5rem 1.5rem; }
    .mf-case { display: inline-flex; align-items: center; gap: .5rem; font-size: .9375rem; font-weight: 500; color: var(--wl-texte); cursor: pointer; }
    .mf-case input { width: 1.15rem; height: 1.15rem; margin: 0; padding: 0; accent-color: var(--wl-bleu); }
    .mf-actions { display: flex; flex-wrap: wrap; gap: .75rem; }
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
            <div class="mh-avant-tete">
              <h2 class="mh-avant-titre">Boutiques à découvrir</h2>
              <a class="mh-tout" routerLink="/marche/boutiques" [queryParams]="lieu()">Toutes les boutiques</a>
            </div>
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
      @let c = store.criteres();
      <div class="mh-entete">
        <h2>{{ titre() }}</h2>
        @if (store.onglet() === 'produits') {
          <label class="mf-tri">
            <span class="wl-label">Trier par</span>
            <select class="wl-saisie" (change)="trier($event)">
              @for (t of tris(); track t.id) {
                <option [value]="t.id" [selected]="t.id === (c.tri ?? triParDefaut())">{{ t.nom }}</option>
              }
            </select>
          </label>
        }
      </div>
      <details class="mf" [open]="nbFiltres() > 0">
        <summary>Filtres{{ nbFiltres() ? ' (' + nbFiltres() + ')' : '' }}</summary>
        <form (submit)="filtrer($event)">
          <div class="mf-champs">
            <label class="wl-champ">
              <span class="wl-label">Prix minimum (GNF)</span>
              <input class="wl-saisie" name="prixMin" inputmode="numeric" maxlength="13" autocomplete="off" [value]="c.prixMin ?? ''" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Prix maximum (GNF)</span>
              <input class="wl-saisie" name="prixMax" inputmode="numeric" maxlength="13" autocomplete="off" [value]="c.prixMax ?? ''" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Commune</span>
              <input class="wl-saisie" name="commune" list="mf-communes" maxlength="100" autocomplete="off" [value]="c.commune ?? ''" />
            </label>
            <datalist id="mf-communes">
              @for (x of communes; track x) {
                <option [value]="x"></option>
              }
            </datalist>
            <label class="wl-champ">
              <span class="wl-label">Marché</span>
              <input class="wl-saisie" name="marche" maxlength="100" placeholder="Madina, Niger…" [value]="c.marche ?? ''" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Taille</span>
              <input class="wl-saisie" name="taille" maxlength="30" placeholder="38, XL…" [value]="c.taille ?? ''" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Couleur</span>
              <input class="wl-saisie" name="couleur" maxlength="30" placeholder="Rouge…" [value]="c.couleur ?? ''" />
            </label>
          </div>
          <div class="mf-cases">
            <label class="mf-case"><input type="checkbox" name="livre" value="1" [checked]="!!c.livre" (change)="filtrer($event)" />Livre chez moi</label>
            <label class="mf-case"><input type="checkbox" name="promo" value="1" [checked]="!!c.promo" (change)="filtrer($event)" />En promo</label>
          </div>
          <div class="mf-actions">
            <button type="submit" class="wl-btn" [disabled]="store.chargement()">Appliquer</button>
            @if (store.filtre()) {
              <button type="button" class="wl-btn wl-btn-vide" (click)="effacer()">Effacer les filtres</button>
            }
          </div>
        </form>
      </details>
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
          <div class="plus">
            @if (store.suivanteBoutiques()) {
              <button type="button" class="wl-btn wl-btn-vide" (click)="store.suite()" [disabled]="store.chargement()">{{ store.chargement() ? 'Chargement…' : 'Voir plus de boutiques' }}</button>
            } @else {
              <a class="wl-btn wl-btn-vide" routerLink="/marche/boutiques" [queryParams]="lieu()">Toutes les boutiques</a>
            }
          </div>
        }
        @if (vide()) {
          @if (store.chargement()) {
            <p class="etat">Recherche en cours…</p>
          } @else if (!store.erreur()) {
            <div class="vide">
              <p>{{ texteVide() }}</p>
              @if (store.filtre()) {
                <button type="button" class="wl-btn wl-btn-vide" (click)="effacer()">Effacer les filtres</button>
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
    if (this.nbFiltres()) return `${quoi} avec ces filtres.`;
    return rayon ? `${quoi} dans ce rayon.` : `${quoi} en vente pour le moment.`;
  });

  protected readonly annonce = computed(() => {
    const t = this.store.totaux();
    return t ? `${t.produits} produits et ${t.boutiques} boutiques trouvés.` : '';
  });

  protected readonly communes = COMMUNES_CONAKRY;
  /** Filtres du panneau (la recherche, le rayon et le tri ont leur place à eux). */
  protected readonly nbFiltres = computed(
    () => Object.keys(adresseDe({ ...this.store.criteres(), q: undefined, rayon: undefined, tri: undefined })).length,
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
      .subscribe((p) => void this.store.ouvrir(criteresDeAdresse(p, rayons)));
  }

  private aller(c: CriteresMarche): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: adresseDe(c) });
  }

  protected effacer(): void {
    this.aller({});
  }

  protected trier(e: Event): void {
    this.aller({ ...this.store.criteres(), tri: (e.target as HTMLSelectElement).value as TriMarche });
  }

  /** Le panneau entier (envoyé, ou une case cochée) ; la recherche, le rayon et le tri restent. */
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
    const { q, rayon, tri } = this.store.criteres();
    this.aller({
      q, rayon, tri, prixMin, prixMax,
      commune: texte('commune'), marche: texte('marche'), taille: texte('taille'), couleur: texte('couleur'),
      livre: d.get('livre') === '1' || undefined,
      promo: d.get('promo') === '1' || undefined,
    });
  }

  protected compte(o: OngletMarche): string {
    const t = this.store.totaux();
    return t ? ` (${o === 'produits' ? t.produits : t.boutiques})` : '';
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
    this.aller({ ...this.store.criteres(), q: q || undefined, tri: !q && tri === 'pertinence' ? undefined : tri });
    this.versResultats();
  }

  /** Un rayon ; le même rayon le retire. */
  protected choisirRayon(code: string): void {
    const c = this.store.criteres();
    this.aller({ ...c, rayon: code !== c.rayon ? code : undefined });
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
