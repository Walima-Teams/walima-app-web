import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { libelleActivite } from '../../commerce/data-access/activites';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { CatalogueStore } from '../application/catalogue.store';
import {
  aDesVariantes,
  couleurDeDepart,
  couleursVisibles,
  libelleRemise,
  libelleVariante,
  lieu,
  prixAffiche,
  similaires,
  tailleChoisissable,
  varianteDe,
} from '../application/vitrine-boutique';
import { ContenuPartage, gnf } from '../application/partage';
import { CouleurPublique, VariantePublique } from '../data-access/catalogue.api';
import { BoutonPartager } from './bouton-partager';
import { CarteProduitPublic } from './carte-produit-public';
import { Etape, HerosBoutique } from './heros-boutique';
import { PanierPublic } from './panier-public';

/** Fiche d'un produit du lien partagé (28.21c) : galerie, quantité, panier de 28.15, partage, similaires. */
@Component({
  selector: 'app-produit-public-page',
  imports: [DecimalPipe, RouterLink, BoutonPartager, CarteProduitPublic, HerosBoutique, PanierPublic],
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
    .depuis { font-size: .9rem; font-weight: 400; color: var(--wl-texte-doux); }
    .axe { display: grid; gap: .5rem; }
    .axe-titre { margin: 0; font-size: .875rem; color: var(--wl-texte-doux); }
    .axe-titre strong { color: var(--wl-nuit); }
    .pastilles, .tailles { display: flex; flex-wrap: wrap; gap: .5rem; }
    .pastille-couleur { width: 2.75rem; height: 2.75rem; padding: 0; border: 1px solid var(--wl-bordure); border-radius: 50%; box-shadow: inset 0 0 0 3px #fff; cursor: pointer; }
    .pastille-couleur.imprime { background-color: var(--wl-fond); background-size: 400%; background-position: center; }
    .pastille-couleur[aria-pressed='true'] { outline: 2px solid var(--wl-bleu); outline-offset: 2px; }
    .taille { min-width: 2.75rem; min-height: 2.75rem; padding: 0 .8rem; font: inherit; font-weight: 600; color: var(--wl-nuit); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .5rem; cursor: pointer; }
    .taille[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); border-color: var(--wl-bleu); }
    .taille:disabled { color: var(--wl-discret); background: var(--wl-fond); text-decoration: line-through; cursor: not-allowed; opacity: .7; }
    .pastille-couleur:focus-visible, .taille:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .manque { margin: 0; font-size: .875rem; font-weight: 600; color: var(--wl-danger); }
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
                  @if (photos()[index()]; as photo) {
                    <img [src]="photo" [alt]="p.nom + ', photo ' + (index() + 1) + ' sur ' + photos().length" draggable="false" />
                  } @else {
                    <span class="vide" aria-hidden="true">
                      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                    </span>
                  }
                  @if (photos().length > 1) {
                    <button type="button" class="fleche g" (click)="voir(index() - 1)" aria-label="Photo précédente">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="fleche d" (click)="voir(index() + 1)" aria-label="Photo suivante">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                    </button>
                    <span class="position" aria-live="polite">{{ index() + 1 }} / {{ photos().length }}</span>
                  }
                </div>
                @if (photos().length > 1) {
                  <ul class="vignettes">
                    @for (photo of photos(); track $index) {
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
                <p class="prix" aria-live="polite">
                  @if (prix(); as x) {
                    @if (x.depuis) { <span class="depuis">À partir de</span> }
                    {{ x.paye | number: '1.0-0' }} GNF
                    @if (p.remise && !x.depuis) {
                      <s class="avant"><span class="sr">au lieu de </span>{{ x.catalogue | number: '1.0-0' }} GNF</s>
                    }
                    @if (p.remise; as r) {
                      <span class="remise">{{ libelleRemise(r) }}</span>
                    }
                  }
                </p>
                <p class="lettres">{{ lettres(prix().paye) }}</p>
                @if (p.enRupture) {
                  <p class="epuise" role="status">Épuisé : ce produit n'est plus disponible pour le moment.</p>
                }
                @if (couleurs().length) {
                  <div class="axe" role="group" aria-labelledby="titre-couleur">
                    <p class="axe-titre" id="titre-couleur">Couleur : <strong>{{ couleur()?.nom }}</strong></p>
                    <div class="pastilles">
                      @for (k of couleurs(); track k.id) {
                        <button type="button" class="pastille-couleur" [class.imprime]="!k.teinte"
                          [style.background-color]="k.teinte" [style.background-image]="k.teinte ? null : apercu(k)"
                          [attr.aria-pressed]="k.id === couleurId()" [attr.aria-label]="k.nom" [title]="k.nom"
                          (click)="choisirCouleur(k.id)"></button>
                      }
                    </div>
                  </div>
                }
                @if (p.tailles?.length) {
                  <div class="axe" role="group" aria-labelledby="titre-taille" [attr.aria-describedby]="manque() ? 'manque-taille' : null">
                    <p class="axe-titre" id="titre-taille">Taille @if (taille(); as t) { : <strong>{{ t.nom }}</strong> }</p>
                    <div class="tailles">
                      @for (t of p.tailles; track t.id) {
                        @let libre = choisissable(t.id);
                        <button type="button" class="taille" [disabled]="!libre" [attr.aria-pressed]="t.id === tailleId()"
                          [attr.aria-label]="libre ? 'Taille ' + t.nom : 'Taille ' + t.nom + ', épuisée'" (click)="choisirTaille(t.id)">{{ t.nom }}</button>
                      }
                    </div>
                    @if (manque()) {
                      <p class="manque" id="manque-taille" role="alert">Choisis une taille</p>
                    }
                  </div>
                }
                @if (couleurEpuisee()) {
                  <p class="epuise" role="status">Plus disponible dans cette couleur : choisissez-en une autre.</p>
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
                  <button type="button" class="wl-btn" (click)="ajouter()" [disabled]="bloque() || reste() < 1">Ajouter au panier</button>
                  <button type="button" class="wl-btn wl-btn-or" (click)="acheter()" [disabled]="bloque() || (reste() < 1 && !dansLePanier())">Acheter maintenant</button>
                </div>
                @if (dansLePanier(); as n) {
                  <p class="dans" aria-live="polite">{{ n }} dans votre panier</p>
                }
                <div class="partage">
                  <app-bouton-partager [contenu]="partage()" libelle="Partager ce produit : image et lien" />
                  <span>ou :</span>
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

  // 35.3 : la couleur et la taille choisies (null = le produit n'a pas cet axe, ou rien de choisi).
  protected readonly couleurId = signal<string | null>(null);
  protected readonly tailleId = signal<string | null>(null);
  /** US-16 : « Ajouter » touché sans taille. */
  protected readonly manque = signal(false);
  private readonly produitId = computed(() => this.produit()?.id ?? null);
  protected readonly variantes = computed(() => {
    const p = this.produit();
    return !!p && aDesVariantes(p);
  });
  protected readonly couleurs = computed(() => {
    const p = this.produit();
    return p ? couleursVisibles(p) : [];
  });
  protected readonly couleur = computed(() => this.couleurs().find((c) => c.id === this.couleurId()) ?? null);
  protected readonly taille = computed(() => this.produit()?.tailles?.find((t) => t.id === this.tailleId()) ?? null);
  /** La combinaison choisie et disponible ; null tant qu'une taille manque. */
  protected readonly choisie = computed<VariantePublique | null>(() => {
    const p = this.produit();
    if (!p || !this.variantes() || (p.tailles?.length && !this.tailleId())) return null;
    const v = varianteDe(p, this.tailleId(), this.couleurId());
    return v?.disponible ? v : null;
  });
  /** US-14 : les photos de la couleur choisie, sinon celles du produit. */
  protected readonly photos = computed(() => {
    const k = this.couleur();
    return k?.photos.length ? k.photos : (this.produit()?.photos ?? []);
  });
  /** US-17 : prix de la variante choisie, sinon « à partir de » pour un produit à variantes. */
  protected readonly prix = computed(() => {
    const p = this.produit();
    const v = this.choisie();
    if (v) return { paye: v.prixRemise, catalogue: v.prix, depuis: false };
    if (p && this.variantes()) return { paye: prixAffiche(p), catalogue: prixAffiche(p), depuis: true };
    return { paye: p?.prixRemise ?? 0, catalogue: p?.prix ?? 0, depuis: false };
  });
  /** Aucune taille (ou la couleur seule) disponible dans la couleur choisie. */
  protected readonly couleurEpuisee = computed(() => {
    const p = this.produit();
    if (!p || p.enRupture || !this.couleurId()) return false;
    return !(p.variantes ?? []).some((v) => v.couleurId === this.couleurId() && v.disponible);
  });
  /** Achat impossible : tout est épuisé, ou la couleur choisie l'est. */
  protected readonly bloque = computed(() => !!this.produit()?.enRupture || this.couleurEpuisee());
  protected readonly dansLePanier = computed(() => this.panier.quantite(this.params().produitId, this.choisie()?.id));
  protected readonly partage = computed<ContenuPartage>(() => {
    const p = this.produit();
    const x = this.prix();
    return {
      photo: this.photos()[this.index()] ?? this.photos()[0] ?? null,
      titre: p?.nom ?? '',
      ligne: x.depuis ? `À partir de ${gnf(x.paye)}` : gnf(x.paye),
      lien: `${location.origin}/c/${this.params().merchantId}/p/${this.params().produitId}`,
    };
  });

  /** Ce qu'on peut encore ajouter sans dépasser la limite du serveur. */
  protected readonly reste = computed(() => QUANTITE_MAX - this.dansLePanier());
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
    // US-13 : un autre produit (ou le catalogue arrivé) s'ouvre sur la première couleur disponible, sans taille.
    // Lu sur l'id seul : relire le catalogue (zones de livraison…) ne défait pas le choix.
    effect(() => {
      this.produitId();
      untracked(() => {
        const p = this.produit();
        this.couleurId.set(p ? couleurDeDepart(p) : null);
        this.tailleId.set(null);
        this.manque.set(false);
        this.index.set(0);
      });
    });
  }

  protected voir(i: number): void {
    const n = this.photos().length;
    if (n) this.index.set((i + n) % n);
  }

  /** US-14 : la photo suit la couleur ; une taille épuisée dans la nouvelle couleur est lâchée. */
  protected choisirCouleur(id: string): void {
    const p = this.produit();
    this.couleurId.set(id);
    this.index.set(0);
    const t = this.tailleId();
    if (p && t && !tailleChoisissable(p, t, id)) this.tailleId.set(null);
  }

  protected choisirTaille(id: string): void {
    this.tailleId.set(id);
    this.manque.set(false);
  }

  protected choisissable(tailleId: string): boolean {
    const p = this.produit();
    return !!p && tailleChoisissable(p, tailleId, this.couleurId());
  }

  /** Un imprimé (sans teinte) se montre par un bout de sa photo. */
  protected apercu(k: CouleurPublique): string | null {
    const photo = k.photos[0] ?? this.produit()?.photos[0];
    return photo ? `url("${photo.replace(/"/g, '%22')}")` : null;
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
    if (!p || this.bloque() || this.reste() < 1) return false;
    const combien = Math.min(this.quantite(), this.reste());
    if (this.variantes()) {
      const v = this.choisie();
      if (!v) {
        // US-16 : le message se lit près des cases, le focus y va.
        this.manque.set(true);
        document.querySelector<HTMLButtonElement>('.tailles button:not(:disabled)')?.focus();
        return false;
      }
      this.panier.ajouter(
        { id: p.id, nom: p.nom, prix: v.prixRemise, photo: this.photos()[0] ?? null, varianteId: v.id, variante: libelleVariante(p, v) },
        combien,
      );
    } else {
      this.panier.ajouter({ id: p.id, nom: p.nom, prix: p.prixRemise, photo: p.photos[0] }, combien);
    }
    this.quantite.set(1);
    return true;
  }

  /** Met au panier (sauf s'il y est déjà au maximum) puis amène au formulaire de commande. */
  protected acheter(): void {
    if (this.ajouter() || this.dansLePanier()) this.panierPublic()?.montrer();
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
