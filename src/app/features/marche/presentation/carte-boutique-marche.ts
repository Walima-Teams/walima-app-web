import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { libelleActivite } from '../../commerce/data-access/activites';
import { BoutiqueMarche } from '../data-access/marche.api';
import { NoteBoutique } from './note-boutique';

/** Une boutique du marché (héros et onglet Boutiques, 35.6) ; toute la carte ouvre la boutique. */
@Component({
  selector: 'app-carte-boutique-marche',
  imports: [RouterLink, NoteBoutique],
  styles: `
    :host { display: block; height: 100%; }
    a { display: flex; flex-direction: column; height: 100%; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; overflow: hidden; color: inherit; text-decoration: none; transition: transform .3s ease, box-shadow .3s ease; }
    a:hover { transform: translateY(-8px); box-shadow: var(--wl-ombre-survol, 0 18px 36px rgb(22 48 107 / .18)); }
    a:focus-visible { outline: none; box-shadow: var(--wl-focus, 0 0 0 3px rgb(27 68 188 / .16)); border-color: var(--wl-bleu); }
    .couv { display: grid; place-items: center; aspect-ratio: 16 / 7; color: var(--wl-bleu-pale); background: var(--wl-fond); }
    .couv img { width: 100%; height: 100%; object-fit: cover; }
    .corps { display: flex; flex-direction: column; gap: .25rem; padding: .8rem 1rem .95rem; min-width: 0; }
    .nom { font-size: .9375rem; font-weight: 700; line-height: 1.3; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .pro { display: inline-block; margin-left: .35rem; padding: .05rem .4rem; font-size: .625rem; font-weight: 700; letter-spacing: .05em; vertical-align: .15em; color: var(--wl-nuit); background: var(--wl-or); border-radius: 999px; }
    .lieu { font-size: .8125rem; color: var(--wl-texte-doux); overflow-wrap: anywhere; }
    @media (prefers-reduced-motion: reduce) { a, a:hover { transition: none; transform: none; } }
  `,
  template: `
    @let b = boutique();
    <a [routerLink]="['/c', b.id]">
      <span class="couv">
        @if (b.couverture) {
          <img [src]="b.couverture" alt="" loading="lazy" (error)="$any($event.target).hidden = true" />
        } @else {
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>
        }
      </span>
      <span class="corps">
        <span class="nom">{{ b.nom }}@if (b.pro) {<span class="pro">PRO</span>}</span>
        @if (lieu(); as l) {
          <span class="lieu">{{ l }}</span>
        }
        <app-note-boutique [note]="b.note" [avis]="b.avis" />
      </span>
    </a>
  `,
})
export class CarteBoutiqueMarche {
  readonly boutique = input.required<BoutiqueMarche>();
  /** Rayon, puis marché ou quartier ou commune : « Textile · Madina ». */
  protected readonly lieu = computed(() => {
    const b = this.boutique();
    return [libelleActivite(b.activite), b.marche || b.quartier || b.commune].filter(Boolean).join(' · ');
  });
}
