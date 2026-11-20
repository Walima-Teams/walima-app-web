import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { libelleActivite } from '../../commerce/data-access/activites';
import { CommercePublic } from '../data-access/catalogue.api';
import { lieu } from '../application/vitrine-boutique';
import { ContenuPartage } from '../application/partage';
import { BoutonPartager } from './bouton-partager';

/** Une étape du fil d'Ariane ; sans lien = page courante. */
export interface Etape {
  nom: string;
  lien?: unknown[];
  params?: Record<string, string>;
}

/** Une ligne d'infos du héros, avec son icône. */
export interface InfoHeros {
  icone: 'boutique' | 'produits' | 'lieu';
  texte: string;
}

/** 35.6e : le même héros sans boutique (le marché). */
export interface HerosLibre {
  titre: string;
  couverture: string | null;
  infos: InfoHeros[];
  partage: ContenuPartage;
  libellePartage: string;
}

/**
 * Héros pleine largeur : couverture réglée par le marchand (fond de la charte sinon), nom, infos, fil d'Ariane.
 * `commerce` (une boutique) ou `libre` (le marché, 35.6e).
 */
@Component({
  selector: 'app-heros-boutique',
  imports: [DecimalPipe, RouterLink, BoutonPartager],
  styles: `
    :host { display: block; }
    .heros { position: relative; display: grid; place-items: center; min-height: clamp(13rem, 32vw, 21rem); padding: 2.5rem 1rem; box-sizing: border-box; overflow: hidden; text-align: center; color: #fff;
      background: radial-gradient(40rem 20rem at 85% 10%, rgb(240 160 48 / .18), transparent 70%), radial-gradient(50rem 25rem at 10% 90%, rgb(27 68 188 / .9), transparent 70%), var(--wl-nuit); }
    .heros.compact { min-height: clamp(9rem, 20vw, 12rem); }
    .couverture { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .voile { position: absolute; inset: 0; background: linear-gradient(180deg, rgb(22 48 107 / .35), rgb(22 48 107 / .72)); }
    .texte { position: relative; display: grid; gap: .6rem; justify-items: center; max-width: 52rem; }
    h1 { margin: 0; color: #fff; font-size: clamp(1.8rem, 4.3vw, 3.2rem); font-weight: 700; line-height: 1.1; text-transform: uppercase; overflow-wrap: anywhere; text-shadow: 0 2px 12px rgb(22 48 107 / .5); }
    .compact h1 { font-size: clamp(1.4rem, 3vw, 2.2rem); }
    .infos { display: flex; flex-wrap: wrap; justify-content: center; gap: .4rem .9rem; margin: 0; padding: 0; list-style: none; font-size: .875rem; }
    .infos li { display: inline-flex; align-items: center; gap: .35rem; }
    .infos svg { flex: none; }
    .etoiles { color: var(--wl-or-clair); display: inline-flex; }
    nav ol { display: flex; flex-wrap: wrap; justify-content: center; gap: .35rem; margin: 0; padding: 0; list-style: none; font-size: .8125rem; color: var(--wl-bleu-pale); }
    nav li + li::before { content: '›'; margin-right: .35rem; }
    nav a { color: #fff; text-decoration: none; }
    nav a:hover, nav a:focus-visible { text-decoration: underline; }
  `,
  template: `
    @let v = vue();
    <header class="heros" [class.compact]="compact()">
      @if (v.couverture; as url) {
        <img class="couverture" [src]="url" alt="" />
        <div class="voile"></div>
      }
      <div class="texte">
        <h1>{{ v.titre }}</h1>
        <ul class="infos">
          @for (i of v.infos; track i.icone) {
            <li>
              @switch (i.icone) {
                @case ('boutique') {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9 4.5 4h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>
                }
                @case ('produits') {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 14H5z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>
                }
                @default {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
                }
              }
              {{ i.texte }}
            </li>
          }
          @if (commerce(); as c) {
            @if (c.avis > 0) {
              <li [attr.aria-label]="'Note ' + (c.note | number: '1.1-1') + ' sur 5, ' + c.avis + ' avis'">
                <span class="etoiles" aria-hidden="true">
                  @for (e of etoiles(); track $index) {
                    <svg width="15" height="15" viewBox="0 0 24 24" [attr.fill]="e ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>
                  }
                </span>
                <span aria-hidden="true">{{ c.note | number: '1.1-1' }} ({{ c.avis }} avis)</span>
              </li>
            }
          }
        </ul>
        <nav aria-label="Fil d'Ariane">
          <ol>
            @for (e of etapes(); track $index) {
              <li>
                @if (e.lien) {
                  <a [routerLink]="e.lien" [queryParams]="e.params ?? null">{{ e.nom }}</a>
                } @else {
                  <span aria-current="page">{{ e.nom }}</span>
                }
              </li>
            }
          </ol>
        </nav>
        @if (!compact()) {
          <app-bouton-partager class="sur-sombre" [contenu]="v.partage" [libelle]="v.libellePartage" />
        }
      </div>
    </header>
  `,
})
export class HerosBoutique {
  readonly commerce = input<CommercePublic | null>(null);
  readonly libre = input<HerosLibre | null>(null);
  readonly etapes = input.required<Etape[]>();
  readonly compact = input(false);
  protected readonly vue = computed<HerosLibre>(() => {
    const c = this.commerce();
    if (!c) {
      const l = this.libre();
      if (!l) throw new Error('app-heros-boutique : passer `commerce` ou `libre`.');
      return l;
    }
    const activite = libelleActivite(c.activite);
    const adresse = lieu(c);
    return {
      titre: c.nom,
      couverture: c.couverture,
      infos: [
        ...(activite ? [{ icone: 'boutique' as const, texte: activite }] : []),
        ...(adresse ? [{ icone: 'lieu' as const, texte: adresse }] : []),
      ],
      partage: { photo: c.couverture, titre: c.nom, ligne: adresse ?? 'Boutique sur Walima', lien: `${location.origin}/c/${c.id}` },
      libellePartage: 'Partager la boutique : image et lien',
    };
  });
  /** 5 étoiles, pleines jusqu'à la note arrondie. */
  protected readonly etoiles = computed(() => [1, 2, 3, 4, 5].map((i) => i <= Math.round(this.commerce()?.note ?? 0)));
}
