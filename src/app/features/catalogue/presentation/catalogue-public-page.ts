import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { CatalogueStore } from '../application/catalogue.store';

/** Page du lien partagé : sans compte, lisible à 360 px (une colonne). Panier et commande (28.15). */
@Component({
  selector: 'app-catalogue-public-page',
  imports: [DecimalPipe],
  styles: `
    .cadre { width: min(100% - 2rem, 40rem); margin: 2rem auto; display: grid; gap: 1rem; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem; }
    .produit { display: flex; gap: 0.75rem; align-items: center; padding: 0.75rem; border: 1px solid var(--wl-bordure); border-radius: 0.75rem; }
    .produit > div { flex: 1; min-width: 0; }
    .produit p { margin: 0; }
    img { width: 4rem; height: 4rem; object-fit: cover; border-radius: 0.4rem; flex: none; }
    .prix { font-weight: 700; }
    .lettres { color: var(--wl-discret); font-size: 0.85rem; overflow-wrap: anywhere; }
    .quantite { display: flex; align-items: center; gap: 0.4rem; flex: none; }
    .quantite button { min-width: 2.75rem; min-height: 2.75rem; padding: 0; font-size: 1.25rem; }
    .quantite output { min-width: 1.5rem; text-align: center; font-weight: 700; }
    .total { font-weight: 700; font-size: 1.15rem; margin: 0; }
  `,
  template: `
    <main class="cadre" lang="fr">
      @if (catalogue.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      @if (catalogue.catalogue(); as c) {
        <section class="wl-carte">
          <h1 class="wl-carte-titre">{{ c.commerce.nom }}</h1>
          <ul>
            @for (p of c.produits; track p.id) {
              <li class="produit">
                @if (p.photos[0]; as photo) {
                  <img [src]="photo" [alt]="p.nom" loading="lazy" />
                }
                <div>
                  <p>{{ p.nom }}</p>
                  <p class="prix">{{ p.prix | number: '1.0-0' }} GNF</p>
                  <p class="lettres">{{ lettres(p.prix) }}</p>
                </div>
                <div class="quantite">
                  @if (panier.quantite(p.id)) {
                    <button type="button" class="wl-btn wl-btn-vide" (click)="panier.enlever(p.id)" [attr.aria-label]="'Enlever un ' + p.nom">−</button>
                    <output [attr.aria-label]="'Quantité de ' + p.nom">{{ panier.quantite(p.id) }}</output>
                  }
                  <button type="button" class="wl-btn" (click)="panier.ajouter(p)" [disabled]="panier.quantite(p.id) >= max" [attr.aria-label]="'Ajouter un ' + p.nom">+</button>
                </div>
              </li>
            } @empty {
              <li>Aucun produit pour l'instant.</li>
            }
          </ul>
        </section>

        @if (panier.nombre()) {
          <section class="wl-carte" aria-labelledby="titre-panier">
            <h2 class="wl-carte-titre" id="titre-panier">Votre panier ({{ panier.nombre() }})</h2>
            <p class="total" aria-live="polite">Total : {{ panier.total() | number: '1.0-0' }} GNF</p>
            <p class="lettres">{{ lettres(panier.total()) }}</p>
            <form class="wl-formulaire" style="margin-top: 1rem" (submit)="commander($event, nom.value, telephone.value)">
              <label class="wl-champ">
                <span class="wl-label">Votre nom</span>
                <input #nom class="wl-saisie" name="nom" autocomplete="name" required minlength="2" maxlength="80" />
              </label>
              <label class="wl-champ">
                <span class="wl-label">Votre téléphone</span>
                <input #telephone class="wl-saisie" name="telephone" type="tel" autocomplete="tel" inputmode="tel" required placeholder="6XX XX XX XX" />
                <span class="wl-aide">La confirmation de la commande y sera envoyée par SMS.</span>
              </label>
              @if (panier.erreur(); as e) {
                <p class="wl-erreur" role="alert">{{ e }}</p>
              }
              <div class="wl-actions">
                <button type="submit" class="wl-btn" [disabled]="panier.occupe()">
                  {{ panier.occupe() ? 'Envoi…' : 'Commander et payer' }}
                </button>
              </div>
            </form>
          </section>
        } @else if (panier.erreur(); as e) {
          <p class="wl-erreur" role="alert">{{ e }}</p>
        }
      }
    </main>
  `,
})
export class CataloguePublicPage implements OnInit {
  protected readonly catalogue = inject(CatalogueStore);
  protected readonly panier = inject(CommandeStore);
  protected readonly max = QUANTITE_MAX;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private merchantId = '';

  ngOnInit(): void {
    this.merchantId = this.route.snapshot.paramMap.get('id') ?? '';
    this.panier.ouvrir(this.merchantId);
    void this.catalogue.chargerPublic(this.merchantId);
  }

  protected async commander(e: Event, nom: string, telephone: string): Promise<void> {
    e.preventDefault();
    const id = await this.panier.commander(nom, telephone);
    if (id) await this.router.navigate(['/commande', id], { queryParams: { c: this.merchantId } });
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
