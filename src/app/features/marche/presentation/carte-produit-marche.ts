import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { libelleRemise, prixAffiche } from '../../catalogue/application/vitrine-boutique';
import { MarcheStore } from '../application/marche.store';
import { ProduitTrouve } from '../data-access/marche.api';
import { NoteBoutique } from './note-boutique';

/** Un produit du marché : sa boutique, sa note et son badge Pro (35.6, US-23, US-41). */
@Component({
  selector: 'app-carte-produit-marche',
  imports: [DecimalPipe, RouterLink, NoteBoutique],
  host: { '[class.liste]': "mode() === 'liste'" },
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; transition: transform .3s ease, box-shadow .3s ease; }
    :host(:hover) { transform: translateY(-8px); box-shadow: var(--wl-ombre-survol, 0 18px 36px rgb(22 48 107 / .18)); }
    /* Vue liste : celle du catalogue d'une boutique (carte-produit-public.ts), 35.6e */
    :host(.liste) { flex-direction: row; }
    :host(.liste:hover) { transform: none; }
    :host(.liste) .photo { flex: none; width: min(38%, 13rem); }
    :host(.liste) .corps { justify-content: center; }
    .photo { position: relative; display: block; aspect-ratio: 1; background: #fff; }
    .photo img { width: 100%; height: 100%; object-fit: contain; padding: .75rem; box-sizing: border-box; }
    .sans { display: grid; place-items: center; width: 100%; height: 100%; color: var(--wl-bleu-pale); background: var(--wl-fond); }
    .pastille { position: absolute; top: .6rem; right: .6rem; padding: .2rem .55rem; font-size: .6875rem; font-weight: 700; letter-spacing: .04em; color: var(--wl-nuit); background: var(--wl-or); border-radius: .3rem; }
    .pastille.epuise { color: #fff; background: var(--wl-danger); }
    .corps { display: flex; flex-direction: column; flex: 1; gap: .3rem; padding: .9rem 1rem 1rem; min-width: 0; }
    h3 { margin: 0; font-size: .875rem; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; line-height: 1.3; overflow-wrap: anywhere; }
    h3 a { color: var(--wl-nuit); text-decoration: none; }
    h3 a:hover, h3 a:focus-visible { color: var(--wl-bleu); text-decoration: underline; }
    .prix { margin: 0; font-weight: 700; color: var(--wl-bleu); }
    .avant { margin-left: .35rem; font-size: .8125rem; font-weight: 400; color: var(--wl-discret); }
    .depuis { font-size: .8125rem; font-weight: 400; color: var(--wl-texte-doux); }
    .lettres { margin: 0; font-size: .75rem; color: var(--wl-discret); overflow-wrap: anywhere; }
    .chez { margin: .2rem 0 0; font-size: .8125rem; color: var(--wl-texte-doux); overflow-wrap: anywhere; }
    .chez a { font-weight: 700; color: var(--wl-nuit); text-decoration: none; }
    .chez a:hover, .chez a:focus-visible { color: var(--wl-bleu); text-decoration: underline; }
    .pro { display: inline-block; margin-left: .3rem; padding: .05rem .4rem; font-size: .625rem; font-weight: 700; letter-spacing: .05em; vertical-align: .1em; color: var(--wl-nuit); background: var(--wl-or); border-radius: 999px; }
    .action { display: flex; align-items: center; gap: .5rem; margin-top: auto; padding-top: .6rem; }
    .action .wl-btn { flex: 1; padding: .7rem .8rem; font-size: .8125rem; }
    .action a.wl-btn { text-decoration: none; text-align: center; }
    .dans { font-size: .75rem; font-weight: 600; color: var(--wl-ok); white-space: nowrap; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) { :host, :host(:hover) { transition: none; transform: none; } }
  `,
  template: `
    @let p = produit();
    <a class="photo" [routerLink]="fiche()" tabindex="-1" aria-hidden="true">
      @if (p.photo) {
        <img [src]="p.photo" alt="" loading="lazy" (error)="$any($event.target).hidden = true" />
      } @else {
        <span class="sans">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
        </span>
      }
      @if (p.enRupture) {
        <span class="pastille epuise">ÉPUISÉ</span>
      } @else if (p.remise; as r) {
        <span class="pastille">{{ libelleRemise(r) }}</span>
      }
    </a>
    <div class="corps">
      <h3><a [routerLink]="fiche()">{{ p.nom }}</a></h3>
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
      <p class="lettres">{{ lettres() }}</p>
      <p class="chez">
        Chez <a [routerLink]="['/c', p.commerce.id]">{{ p.commerce.nom }}</a>
        @if (p.commerce.pro) {<span class="pro">PRO</span>}
        @if (p.commerce.quartier || p.commerce.commune) {, {{ p.commerce.quartier || p.commerce.commune }}}
      </p>
      <app-note-boutique [note]="p.commerce.note" [avis]="p.commerce.avis" />
      <div class="action">
        @if (p.enRupture) {
          <button type="button" class="wl-btn" disabled>Épuisé</button>
        } @else if (p.aPartirDe != null) {
          <!-- 35.3 : un produit à variantes se choisit sur sa fiche, dans sa boutique. -->
          <a class="wl-btn" [routerLink]="fiche()" [attr.aria-label]="'Choisir la taille ou la couleur de ' + p.nom + ' chez ' + p.commerce.nom">Choisir</a>
        } @else {
          <button type="button" class="wl-btn" (click)="store.ajouter(p)" [disabled]="store.quantite(p.id) >= max" [attr.aria-label]="'Ajouter ' + p.nom + ' de ' + p.commerce.nom + ' au panier'">Ajouter au panier</button>
        }
        @if (store.quantite(p.id); as n) {
          <span class="dans" aria-live="polite">{{ n }} au panier</span>
        }
      </div>
    </div>
  `,
})
export class CarteProduitMarche {
  readonly produit = input.required<ProduitTrouve>();
  readonly mode = input<'grille' | 'liste'>('grille');
  protected readonly store = inject(MarcheStore);
  protected readonly max = QUANTITE_MAX;
  protected readonly libelleRemise = libelleRemise;
  protected readonly fiche = computed(() => ['/c', this.produit().commerce.id, 'p', this.produit().id]);
  protected readonly lettres = computed(() => montantEnLettres(prixAffiche(this.produit())));
}
