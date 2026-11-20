import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { ProduitPublic } from '../data-access/catalogue.api';
import { aDesVariantes, estNouveau, libelleRemise, prixAffiche } from '../application/vitrine-boutique';

/** Carte d'un produit sur la page publique (grille ou liste) ; le nom et la photo ouvrent la fiche. */
@Component({
  selector: 'app-carte-produit-public',
  imports: [DecimalPipe, RouterLink],
  host: { '[class.liste]': "mode() === 'liste'" },
  styles: `
    :host { display: flex; flex-direction: column; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; transition: transform .3s ease, box-shadow .3s ease; }
    :host(:hover) { transform: translateY(-8px); box-shadow: var(--wl-ombre-survol, 0 18px 36px rgb(22 48 107 / .18)); }
    :host(.liste) { flex-direction: row; }
    :host(.liste:hover) { transform: none; }
    .photo { position: relative; display: block; aspect-ratio: 1; background: #fff; }
    :host(.liste) .photo { flex: none; width: min(38%, 13rem); }
    .photo img { width: 100%; height: 100%; object-fit: contain; padding: .75rem; box-sizing: border-box; }
    .vide { display: grid; place-items: center; width: 100%; height: 100%; color: var(--wl-bleu-pale); background: var(--wl-fond); }
    .pastille { position: absolute; top: .6rem; right: .6rem; padding: .2rem .55rem; font-size: .6875rem; font-weight: 700; letter-spacing: .04em; color: var(--wl-nuit); background: var(--wl-or); border-radius: .3rem; }
    .corps { display: flex; flex-direction: column; flex: 1; gap: .3rem; padding: .9rem 1rem 1rem; text-align: center; min-width: 0; }
    :host(.liste) .corps { text-align: left; justify-content: center; }
    h3 { margin: 0; font-size: .875rem; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; line-height: 1.3; overflow-wrap: anywhere; }
    h3 a { color: var(--wl-nuit); text-decoration: none; }
    h3 a:hover, h3 a:focus-visible { color: var(--wl-bleu); text-decoration: underline; }
    .prix { margin: 0; font-weight: 700; color: var(--wl-bleu); }
    .depuis { font-size: .8125rem; font-weight: 400; color: var(--wl-texte-doux); }
    .action a.wl-btn { text-decoration: none; text-align: center; }
    .avant { margin-left: .35rem; font-size: .8125rem; font-weight: 400; color: var(--wl-discret); }
    .pastille.epuise { color: #fff; background: var(--wl-danger); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .lettres { margin: 0; font-size: .75rem; color: var(--wl-discret); overflow-wrap: anywhere; }
    .desc { margin: .2rem 0 0; font-size: .8125rem; color: var(--wl-texte-doux); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .action { display: flex; align-items: center; gap: .5rem; margin-top: auto; padding-top: .6rem; }
    .action .wl-btn { flex: 1; padding: .7rem .8rem; font-size: .8125rem; }
    .dans { font-size: .75rem; font-weight: 600; color: var(--wl-ok); white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) { :host, :host(:hover) { transition: none; transform: none; } }
  `,
  template: `
    <a class="photo" [routerLink]="lien()" [attr.aria-label]="'Voir ' + produit().nom" tabindex="-1">
      @if (produit().photos[0]; as photo) {
        <img [src]="photo" [alt]="produit().nom" loading="lazy" />
      } @else {
        <span class="vide" aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
        </span>
      }
      @if (produit().enRupture) {
        <span class="pastille epuise">ÉPUISÉ</span>
      } @else if (produit().remise; as r) {
        <span class="pastille">{{ libelleRemise(r) }}</span>
      } @else if (nouveau()) {
        <span class="pastille">NOUVEAU</span>
      }
    </a>
    <div class="corps">
      <h3><a [routerLink]="lien()">{{ produit().nom }}</a></h3>
      <p class="prix">
        @if (variantes()) {
          <span class="depuis">à partir de</span> {{ prix() | number: '1.0-0' }} GNF
        } @else {
          {{ produit().prixRemise | number: '1.0-0' }} GNF
          @if (produit().remise; as r) {
            <s class="avant"><span class="sr">au lieu de </span>{{ produit().prix | number: '1.0-0' }} GNF</s>
          }
        }
      </p>
      <p class="lettres">{{ lettres() }}</p>
      @if (mode() === 'liste' && produit().description; as d) {
        <p class="desc">{{ d }}</p>
      }
      <div class="action">
        @if (produit().enRupture) {
          <button type="button" class="wl-btn" disabled>Épuisé</button>
        } @else if (variantes()) {
          <!-- 35.3 : taille et couleur se choisissent sur la fiche. -->
          <a class="wl-btn" [routerLink]="lien()" [attr.aria-label]="'Choisir la taille ou la couleur de ' + produit().nom">Choisir</a>
        } @else {
          <button type="button" class="wl-btn" (click)="panier.ajouter({ id: produit().id, nom: produit().nom, prix: produit().prixRemise, photo: produit().photos[0] })" [disabled]="panier.quantite(produit().id) >= max">
            Ajouter au panier
          </button>
        }
        @if (panier.quantite(produit().id); as n) {
          <span class="dans" aria-live="polite">{{ n }} au panier</span>
        }
      </div>
    </div>
  `,
})
export class CarteProduitPublic {
  readonly produit = input.required<ProduitPublic>();
  readonly merchantId = input.required<string>();
  readonly mode = input<'grille' | 'liste'>('grille');
  protected readonly panier = inject(CommandeStore);
  protected readonly max = QUANTITE_MAX;
  protected readonly nouveau = computed(() => estNouveau(this.produit().creeLe));
  protected readonly variantes = computed(() => aDesVariantes(this.produit()));
  protected readonly prix = computed(() => prixAffiche(this.produit()));
  protected readonly lettres = computed(() => montantEnLettres(this.prix()));
  protected readonly libelleRemise = libelleRemise;
  protected readonly lien = computed(() => ['/c', this.merchantId(), 'p', this.produit().id]);
}
