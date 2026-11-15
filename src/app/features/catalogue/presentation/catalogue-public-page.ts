import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CatalogueStore } from '../application/catalogue.store';

/** Page du lien partagé : sans compte, lisible à 360 px (une colonne). */
@Component({
  selector: 'app-catalogue-public-page',
  imports: [DecimalPipe],
  styles: `
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem; }
    li { display: flex; gap: 0.75rem; align-items: center; padding: 0.75rem; border: 1px solid var(--bordure); border-radius: 0.5rem; }
    img { width: 4rem; height: 4rem; object-fit: cover; border-radius: 0.4rem; flex: none; }
    .prix { font-weight: 700; margin: 0; }
    .lettres { margin: 0; color: var(--discret); font-size: 0.85rem; overflow-wrap: anywhere; }
  `,
  template: `
    <main class="carte">
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.catalogue(); as c) {
        <h1>{{ c.commerce.nom }}</h1>
        <ul>
          @for (p of c.produits; track p.id) {
            <li>
              @if (p.photoUrl) {
                <img [src]="p.photoUrl" [alt]="p.nom" loading="lazy" />
              }
              <div>
                <p>{{ p.nom }}</p>
                <p class="prix">{{ p.prix | number: '1.0-0' }} GNF</p>
                <p class="lettres">{{ lettres(p.prix) }}</p>
              </div>
            </li>
          } @empty {
            <li>Aucun produit pour l'instant.</li>
          }
        </ul>
      }
    </main>
  `,
})
export class CataloguePublicPage implements OnInit {
  protected readonly store = inject(CatalogueStore);
  private readonly route = inject(ActivatedRoute);

  ngOnInit(): void {
    void this.store.chargerPublic(this.route.snapshot.paramMap.get('id') ?? '');
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
