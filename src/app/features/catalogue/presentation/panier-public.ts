import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';

/** Panier et commande sans compte (28.15), commun à la grille et à la fiche produit. */
@Component({
  selector: 'app-panier-public',
  imports: [DecimalPipe],
  styles: `
    :host { display: block; scroll-margin-top: 1rem; }
    ul { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; gap: .5rem; }
    li { display: flex; align-items: center; gap: .6rem; padding: .5rem 0; border-bottom: 1px solid var(--wl-bordure); }
    li > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .quantite { display: flex; align-items: center; gap: .4rem; flex: none; }
    .quantite button { min-width: 2.75rem; min-height: 2.75rem; padding: 0; font-size: 1.25rem; }
    .quantite output { min-width: 1.5rem; text-align: center; font-weight: 700; }
    .total { font-weight: 700; font-size: 1.15rem; margin: 0; }
    .lettres { margin: 0; color: var(--wl-discret); font-size: .85rem; overflow-wrap: anywhere; }
  `,
  template: `
    @if (panier.nombre()) {
      <section class="wl-carte" id="panier" aria-labelledby="titre-panier">
        <h2 class="wl-carte-titre" id="titre-panier">Votre panier ({{ panier.nombre() }})</h2>
        <ul>
          @for (l of panier.lignes(); track l.produitId) {
            <li>
              <span>{{ l.nom }} — {{ l.prix | number: '1.0-0' }} GNF</span>
              <div class="quantite">
                <button type="button" class="wl-btn wl-btn-vide" (click)="panier.enlever(l.produitId)" [attr.aria-label]="'Enlever un ' + l.nom">−</button>
                <output [attr.aria-label]="'Quantité de ' + l.nom">{{ l.quantite }}</output>
                <button type="button" class="wl-btn" (click)="panier.ajouter({ id: l.produitId, nom: l.nom, prix: l.prix })" [disabled]="l.quantite >= max" [attr.aria-label]="'Ajouter un ' + l.nom">+</button>
              </div>
            </li>
          }
        </ul>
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
  `,
})
export class PanierPublic {
  readonly merchantId = input.required<string>();
  protected readonly panier = inject(CommandeStore);
  protected readonly max = QUANTITE_MAX;
  private readonly router = inject(Router);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  /** « Acheter maintenant » : amène le client au formulaire, curseur dans le nom. */
  montrer(): void {
    setTimeout(() => {
      this.hote.nativeElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      this.hote.nativeElement.querySelector<HTMLInputElement>('input[name=nom]')?.focus({ preventScroll: true });
    });
  }

  protected async commander(e: Event, nom: string, telephone: string): Promise<void> {
    e.preventDefault();
    const id = await this.panier.commander(nom, telephone);
    if (id) await this.router.navigate(['/commande', id], { queryParams: { c: this.merchantId() } });
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
