import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { libelleActivite } from '../../commerce/data-access/activites';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { CatalogueStore } from '../application/catalogue.store';
import { libelleRemise, lieu, similaires } from '../application/vitrine-boutique';
import { CarteProduitPublic } from './carte-produit-public';
import { Etape, HerosBoutique } from './heros-boutique';
import { PanierPublic } from './panier-public';

/** Fiche d'un produit du lien partagé (28.21c) : galerie, quantité, panier de 28.15, partage, similaires. */
@Component({
  selector: 'app-produit-public-page',
  imports: [DecimalPipe, RouterLink, CarteProduitPublic, HerosBoutique, PanierPublic],
  styles: `
    :host { display: block; min-height: 100vh; background: var(--wl-fond); }
    .cadre { width: min(100% - 2rem, 72rem); margin: 2rem auto 3rem; display: grid; gap: 1.5rem; }
    .fiche { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 2rem; padding: 1.5rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; }
    .galerie { display: grid; gap: .75rem; align-content: start; }
    .vue { position: relative; aspect-ratio: 1; background: #fff; border: 1px solid var(--wl-bordure); border-radius: .6rem; overflow: hidden; touch-action: pan-y; user-select: none; }
    .vue:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .vue img { width: 100%; height: 100%; object-fit: contain; -webkit-user-drag: none; }
    .vue .vide { display: grid; place-items: center; height: 100%; color: var(--wl-bleu-pale); background: var(--wl-fond); }
    .fleche { position: absolute; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; color: var(--wl-nuit); background: rgb(255 255 255 / .92); border: 1px solid var(--wl-bordure); border-radius: .4rem; cursor: pointer; }
    .fleche.g { left: .6rem; } .fleche.d { right: .6rem; }
    .fleche:hover { color: #fff; background: var(--wl-bleu); }
    .fleche:focus-visible, .vignettes button:focus-visible, .onglets button:focus-visible, .partage :focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .position { position: absolute; bottom: .6rem; left: 50%; translate: -50% 0; padding: .15rem .55rem; font-size: .75rem; color: #fff; background: rgb(22 48 107 / .7); border-radius: 999px; }
    .vignettes { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .5rem; margin: 0; padding: 0; list-style: none; }
    .vignettes button { display: block; width: 100%; aspect-ratio: 1; padding: 0; background: #fff; border: 1px solid var(--wl-bordure); border-radius: .4rem; cursor: pointer; overflow: hidden; }
    .vignettes button[aria-current='true'] { border: 2px solid var(--wl-bleu); }
    .vignettes img { width: 100%; height: 100%; object-fit: contain; }
    .infos { display: grid; gap: .8rem; align-content: start; min-width: 0; }
    .categorie { margin: 0; font-size: .8125rem; color: var(--wl-discret); }
    .categorie a { color: inherit; }
    h2 { margin: 0; font-size: clamp(1.4rem, 2.6vw, 1.9rem); line-height: 1.2; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .prix { margin: 0; font-size: 1.5rem; font-weight: 700; color: var(--wl-bleu); }
    .lettres { margin: -.5rem 0 0; font-size: .85rem; color: var(--wl-discret); overflow-wrap: anywhere; }
    .avant { margin-left: .5rem; font-size: 1rem; font-weight: 400; color: var(--wl-discret); }
    .remise { margin-left: .5rem; padding: .15rem .5rem; font-size: .75rem; color: var(--wl-nuit); background: var(--wl-or); border-radius: .3rem; vertical-align: middle; }
    .epuise { margin: 0; padding: .6rem .8rem; font-weight: 600; color: var(--wl-danger); background: var(--wl-danger-fond); border-radius: .5rem; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .resume { margin: 0; color: var(--wl-texte-doux); line-height: 1.65; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .achat { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; padding-top: .4rem; }
    .quantite { display: inline-flex; align-items: center; border: 1px solid var(--wl-bordure); border-radius: .5rem; }
    .quantite button { min-width: 2.75rem; min-height: 2.75rem; font: inherit; font-size: 1.2rem; color: var(--wl-nuit); background: none; border: 0; cursor: pointer; }
    .quantite button:disabled { opacity: .4; cursor: default; }
    .quantite output { min-width: 2rem; text-align: center; font-weight: 700; }
    .achat .wl-btn { flex: 1 1 10rem; }
    .dans { margin: 0; font-size: .8125rem; color: var(--wl-ok); font-weight: 600; }
    .partage { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; padding-top: .8rem; border-top: 1px solid var(--wl-bordure); font-size: .8125rem; color: var(--wl-texte-doux); }
    .partage a, .partage button { display: inline-flex; align-items: center; gap: .35rem; padding: .45rem .75rem; font: inherit; font-size: .8125rem; font-weight: 600; text-decoration: none; border-radius: 999px; cursor: pointer; }
    .whatsapp { color: #fff; background: #25d366; border: 0; }
    .copier { color: var(--wl-nuit); background: none; border: 1px solid var(--wl-bordure); }
    .onglets-bloc { background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; }
    .onglets { display: flex; justify-content: center; gap: 1.5rem; padding: 0 1rem; border-bottom: 1px solid var(--wl-bordure); }
    .onglets button { padding: .9rem .2rem; font: inherit; font-weight: 600; color: var(--wl-discret); background: none; border: 0; border-bottom: 3px solid transparent; cursor: pointer; }
    .onglets button[aria-selected='true'] { color: var(--wl-nuit); border-bottom-color: var(--wl-bleu); }
    .panneau-onglet { padding: 1.25rem 1.5rem; color: var(--wl-texte-doux); line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: .5rem 1.25rem; margin: 0; white-space: normal; }
    dt { font-weight: 600; color: var(--wl-nuit); }
    dd { margin: 0; }
    .similaires h2 { font-size: 1.25rem; margin-bottom: 1rem; }
    .similaires ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); }
    .similaires li { display: grid; }
    .absent, .chargement { width: min(100% - 2rem, 40rem); margin: 3rem auto; }
    @media (max-width: 48rem) {
      .fiche { grid-template-columns: minmax(0, 1fr); padding: 1rem; gap: 1.25rem; }
      .similaires ul { grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); }
    }
  `,
  template: `
    @if (catalogue.catalogue(); as c) {
      <main lang="fr">
        <app-heros-boutique [commerce]="c.commerce" [etapes]="etapes()" [compact]="true" />
        @if (produit(); as p) {
          <div class="cadre">
            <article class="fiche" aria-labelledby="nom-produit">
              <div class="galerie">
                <div class="vue" tabindex="0" role="group" aria-roledescription="galerie" [attr.aria-label]="'Photos de ' + p.nom"
                  (keydown.arrowleft)="voir(index() - 1)" (keydown.arrowright)="voir(index() + 1)"
                  (pointerdown)="debut($event)" (pointerup)="fin($event)" (pointercancel)="departX = null">
                  @if (p.photos[index()]; as photo) {
                    <img [src]="photo" [alt]="p.nom + ', photo ' + (index() + 1) + ' sur ' + p.photos.length" draggable="false" />
                  } @else {
                    <span class="vide" aria-hidden="true">
                      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                    </span>
                  }
                  @if (p.photos.length > 1) {
                    <button type="button" class="fleche g" (click)="voir(index() - 1)" aria-label="Photo précédente">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="fleche d" (click)="voir(index() + 1)" aria-label="Photo suivante">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                    </button>
                    <span class="position" aria-live="polite">{{ index() + 1 }} / {{ p.photos.length }}</span>
                  }
                </div>
                @if (p.photos.length > 1) {
                  <ul class="vignettes">
                    @for (photo of p.photos; track $index) {
                      <li><button type="button" (click)="voir($index)" [attr.aria-current]="$index === index()" [attr.aria-label]="'Voir la photo ' + ($index + 1)"><img [src]="photo" alt="" loading="lazy" /></button></li>
                    }
                  </ul>
                }
              </div>

              <div class="infos">
                @if (categorie(); as k) {
                  <p class="categorie"><a [routerLink]="['/c', c.commerce.id]" [queryParams]="{ categorie: k.id }">{{ k.nom }}</a></p>
                }
                <h2 id="nom-produit">{{ p.nom }}</h2>
                <p class="prix">
                  {{ p.prixRemise | number: '1.0-0' }} GNF
                  @if (p.remise; as r) {
                    <s class="avant"><span class="sr">au lieu de </span>{{ p.prix | number: '1.0-0' }} GNF</s>
                    <span class="remise">{{ libelleRemise(r) }}</span>
                  }
                </p>
                <p class="lettres">{{ lettres(p.prixRemise) }}</p>
                @if (p.enRupture) {
                  <p class="epuise" role="status">Épuisé : ce produit n'est plus disponible pour le moment.</p>
                }
                @if (p.description) {
                  <p class="resume">{{ p.description }}</p>
                }
                <div class="achat">
                  <div class="quantite" role="group" aria-label="Quantité">
                    <button type="button" (click)="quantite.set(quantite() - 1)" [disabled]="quantite() <= 1" aria-label="Une de moins">−</button>
                    <output aria-live="polite" [attr.aria-label]="'Quantité : ' + quantite()">{{ quantite() }}</output>
                    <button type="button" (click)="quantite.set(quantite() + 1)" [disabled]="quantite() >= reste()" aria-label="Une de plus">+</button>
                  </div>
                  <button type="button" class="wl-btn" (click)="ajouter()" [disabled]="p.enRupture || reste() < 1">Ajouter au panier</button>
                  <button type="button" class="wl-btn wl-btn-or" (click)="acheter()" [disabled]="p.enRupture || (reste() < 1 && !panier.quantite(p.id))">Acheter maintenant</button>
                </div>
                @if (panier.quantite(p.id); as n) {
                  <p class="dans" aria-live="polite">{{ n }} dans votre panier</p>
                }
                <div class="partage">
                  <span>Partager :</span>
                  <a class="whatsapp" [href]="lienWhatsapp()" target="_blank" rel="noopener">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/></svg>
                    WhatsApp
                  </a>
                  <button type="button" class="copier" (click)="copier()">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>
                    {{ copie() ? 'Lien copié' : 'Copier le lien' }}
                  </button>
                  <span class="sr-annonce" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">{{ copie() ? 'Lien copié' : '' }}</span>
                </div>
              </div>
            </article>

            <section class="onglets-bloc">
              <div class="onglets" role="tablist" aria-label="Détails du produit" (keydown.arrowright)="basculer()" (keydown.arrowleft)="basculer()">
                <button type="button" role="tab" id="onglet-desc" aria-controls="panneau-desc" [attr.aria-selected]="onglet() === 'desc'" [attr.tabindex]="onglet() === 'desc' ? 0 : -1" (click)="onglet.set('desc')">Description</button>
                <button type="button" role="tab" id="onglet-infos" aria-controls="panneau-infos" [attr.aria-selected]="onglet() === 'infos'" [attr.tabindex]="onglet() === 'infos' ? 0 : -1" (click)="onglet.set('infos')">Informations</button>
              </div>
              @if (onglet() === 'desc') {
                <div class="panneau-onglet" role="tabpanel" id="panneau-desc" aria-labelledby="onglet-desc">{{ p.description || 'Le marchand n’a pas encore décrit ce produit.' }}</div>
              } @else {
                <div class="panneau-onglet" role="tabpanel" id="panneau-infos" aria-labelledby="onglet-infos">
                  <dl>
                    <dt>Catégorie</dt><dd>{{ categorie()?.nom ?? 'Sans catégorie' }}</dd>
                    <dt>Boutique</dt><dd>{{ c.commerce.nom }}</dd>
                    @if (activite(); as a) { <dt>Activité</dt><dd>{{ a }}</dd> }
                    @if (adresse(); as l) { <dt>Lieu</dt><dd>{{ l }}</dd> }
                  </dl>
                </div>
              }
            </section>

            @if (autres().length) {
              <section class="similaires" aria-labelledby="titre-similaires">
                <h2 id="titre-similaires">Produits similaires</h2>
                <ul>
                  @for (s of autres(); track s.id) {
                    <li><app-carte-produit-public [produit]="s" [merchantId]="c.commerce.id" /></li>
                  }
                </ul>
              </section>
            }

            <app-panier-public [merchantId]="c.commerce.id" [livraison]="c.commerce.livraison" />
          </div>
        } @else {
          <div class="absent wl-carte">
            <p>Ce produit n'est plus en vente.</p>
            <a class="wl-btn" [routerLink]="['/c', c.commerce.id]">Voir la boutique</a>
          </div>
        }
      </main>
    } @else if (catalogue.erreur(); as e) {
      <p class="wl-erreur absent" role="alert" lang="fr">{{ e }}</p>
    } @else {
      <p class="chargement" lang="fr" aria-live="polite">Chargement du produit…</p>
    }
  `,
})
export class ProduitPublicPage {
  protected readonly catalogue = inject(CatalogueStore);
  protected readonly panier = inject(CommandeStore);
  private readonly route = inject(ActivatedRoute);
  private readonly panierPublic = viewChild(PanierPublic);

  /** Le même composant sert quand on ouvre un produit similaire : l'id se lit en continu. */
  private readonly params = toSignal(
    this.route.paramMap.pipe(map((p) => ({ merchantId: p.get('id') ?? '', produitId: p.get('produitId') ?? '' }))),
    { requireSync: true },
  );
  protected readonly produit = computed(
    () => this.catalogue.catalogue()?.produits.find((p) => p.id === this.params().produitId) ?? null,
  );
  protected readonly categorie = computed(() => {
    const p = this.produit();
    return this.catalogue.catalogue()?.categories.find((k) => k.id === p?.categorieId) ?? null;
  });
  protected readonly autres = computed(() => {
    const p = this.produit();
    return p ? similaires(this.catalogue.catalogue()!.produits, p) : [];
  });
  protected readonly activite = computed(() => libelleActivite(this.catalogue.catalogue()?.commerce.activite));
  protected readonly adresse = computed(() => {
    const c = this.catalogue.catalogue();
    return c ? lieu(c.commerce) : null;
  });
  protected readonly etapes = computed<Etape[]>(() => {
    const id = this.params().merchantId;
    const k = this.categorie();
    return [
      { nom: 'Accueil', lien: ['/c', id] },
      ...(k ? [{ nom: k.nom, lien: ['/c', id], params: { categorie: k.id } }] : []),
      { nom: this.produit()?.nom ?? 'Produit' },
    ];
  });

  protected readonly index = signal(0);
  protected readonly quantite = signal(1);
  protected readonly onglet = signal<'desc' | 'infos'>('desc');
  protected readonly copie = signal(false);
  /** Ce qu'on peut encore ajouter sans dépasser la limite du serveur. */
  protected readonly reste = computed(() => QUANTITE_MAX - this.panier.quantite(this.params().produitId));
  protected readonly lienWhatsapp = computed(
    () => `https://wa.me/?text=${encodeURIComponent(`${this.produit()?.nom ?? ''} : ${location.href}`)}`,
  );
  departX: number | null = null;

  constructor() {
    effect(() => {
      const { merchantId, produitId } = this.params();
      untracked(() => {
        this.panier.ouvrir(merchantId);
        void this.catalogue.chargerPublic(merchantId);
        // Autre produit : on repart de la première photo, d'une unité, de la description, en haut de page.
        this.index.set(0);
        this.quantite.set(1);
        this.onglet.set('desc');
        this.copie.set(false);
        if (produitId) scrollTo({ top: 0 });
      });
    });
  }

  protected voir(i: number): void {
    const n = this.produit()?.photos.length ?? 0;
    if (n) this.index.set((i + n) % n);
  }

  protected debut(e: PointerEvent): void {
    this.departX = e.clientX;
  }

  /** Glisser de plus de 40 px change de photo. */
  protected fin(e: PointerEvent): void {
    if (this.departX === null) return;
    const dx = e.clientX - this.departX;
    this.departX = null;
    if (Math.abs(dx) > 40) this.voir(this.index() + (dx < 0 ? 1 : -1));
  }

  protected ajouter(): boolean {
    const p = this.produit();
    if (!p || p.enRupture || this.reste() < 1) return false;
    this.panier.ajouter({ id: p.id, nom: p.nom, prix: p.prixRemise, photo: p.photos[0] }, Math.min(this.quantite(), this.reste()));
    this.quantite.set(1);
    return true;
  }

  /** Met au panier (sauf s'il y est déjà au maximum) puis amène au formulaire de commande. */
  protected acheter(): void {
    this.ajouter();
    this.panierPublic()?.montrer();
  }

  protected readonly libelleRemise = libelleRemise;

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }

  protected basculer(): void {
    this.onglet.set(this.onglet() === 'desc' ? 'infos' : 'desc');
    document.getElementById(this.onglet() === 'desc' ? 'onglet-desc' : 'onglet-infos')?.focus();
  }

  protected async copier(): Promise<void> {
    try {
      await navigator.clipboard.writeText(location.href);
      this.copie.set(true);
    } catch {
      prompt('Copiez ce lien :', location.href);
    }
  }
}
