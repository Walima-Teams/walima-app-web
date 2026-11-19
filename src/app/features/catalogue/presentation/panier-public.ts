import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore, QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { ModeCommande } from '../../commande-publique/data-access/commande.api';
import { ZoneLivraison } from '../data-access/catalogue.api';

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
    .choix { border: 0; margin: 0 0 1rem; padding: 0; display: grid; gap: .5rem; }
    .option { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--wl-bordure); border-radius: var(--wl-rayon-champ); cursor: pointer; }
    .option:has(input:checked) { border-color: var(--wl-bleu); box-shadow: var(--wl-focus); font-weight: 600; }
    .option input { width: 1.25rem; height: 1.25rem; flex: none; accent-color: var(--wl-bleu); }
    .livraison { margin-bottom: 1rem; }
    textarea.wl-saisie { resize: vertical; }
    .sous-total { margin: 0 0 .25rem; color: var(--wl-discret); }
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
        <form (submit)="commander($event)">
        @if (livraison(); as liv) {
          <fieldset class="choix">
            <legend class="wl-label">Comment recevoir votre commande ?</legend>
            <label class="option">
              <input type="radio" name="mode" value="retrait" [checked]="mode() === 'retrait'" (change)="choix.set('retrait')" />
              <span>Je passe la chercher au commerce</span>
            </label>
            <label class="option">
              <input type="radio" name="mode" value="livraison" [checked]="mode() === 'livraison'" (change)="choix.set('livraison')" />
              <span>Je me fais livrer</span>
            </label>
          </fieldset>
          @if (mode() === 'livraison') {
            <div class="wl-formulaire livraison">
              <label class="wl-champ">
                <span class="wl-label">Zone de livraison</span>
                <select class="wl-saisie" name="zone" required [value]="zone()" (change)="zone.set($any($event.target).value)">
                  <option value="" disabled>Choisissez votre zone</option>
                  @for (z of liv.zones; track z.nom) {
                    <option [value]="z.nom">{{ z.nom }} — {{ +z.prix ? (+z.prix | number: '1.0-0') + ' GNF' : 'livraison offerte' }}</option>
                  }
                </select>
              </label>
              <label class="wl-champ">
                <span class="wl-label">Adresse de livraison</span>
                <textarea class="wl-saisie" name="adresse" rows="3" required minlength="5" maxlength="300" autocomplete="street-address" placeholder="Quartier, rue, repère (ex. : Kipé, près de la pharmacie)" [value]="adresse()" (input)="adresse.set($any($event.target).value)"></textarea>
                <span class="wl-aide">Le livreur vous appellera au numéro de téléphone donné plus bas.</span>
              </label>
            </div>
          }
        }
        @if (mode() === 'livraison') {
          <p class="sous-total">Produits : {{ panier.total() | number: '1.0-0' }} GNF</p>
          <p class="sous-total">
            Livraison : {{ zoneChoisie() ? (frais() ? (frais() | number: '1.0-0') + ' GNF' : 'offerte') : 'choisissez une zone' }}
          </p>
        }
        <p class="total" aria-live="polite">Total : {{ total() | number: '1.0-0' }} GNF</p>
        <p class="lettres">{{ lettres(total()) }}</p>
        <div class="wl-formulaire" style="margin-top: 1rem">
          <label class="wl-champ">
            <span class="wl-label">Votre nom</span>
            <input class="wl-saisie" name="nom" autocomplete="name" required minlength="2" maxlength="80" />
          </label>
          <label class="wl-champ">
            <span class="wl-label">Votre téléphone</span>
            <input class="wl-saisie" name="telephone" type="tel" autocomplete="tel" inputmode="tel" required placeholder="6XX XX XX XX" />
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
  /** 28.24 : les zones du commerce, null s'il ne livre pas (retrait seulement). */
  readonly livraison = input<{ zones: ZoneLivraison[] } | null>(null);
  protected readonly panier = inject(CommandeStore);
  protected readonly choix = signal<ModeCommande>('retrait');
  /** Le commerce ne livre pas (ou plus) : toujours le retrait. */
  protected readonly mode = computed<ModeCommande>(() => (this.livraison() ? this.choix() : 'retrait'));
  protected readonly zone = signal('');
  protected readonly adresse = signal('');
  protected readonly zoneChoisie = computed(() =>
    this.mode() === 'livraison' ? (this.livraison()?.zones.find((z) => z.nom === this.zone()) ?? null) : null,
  );
  /** Indicatif : le serveur relit le prix de la zone et le montant débité s'affiche avant de payer. */
  protected readonly frais = computed(() => Number(this.zoneChoisie()?.prix ?? 0));
  protected readonly total = computed(() => this.panier.total() + this.frais());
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

  protected async commander(e: Event): Promise<void> {
    e.preventDefault();
    const champs = new FormData(e.target as HTMLFormElement);
    const id = await this.panier.commander(
      String(champs.get('nom') ?? ''),
      String(champs.get('telephone') ?? ''),
      this.mode() === 'livraison' ? { mode: 'livraison', zone: this.zone(), adresse: this.adresse(), fraisAttendus: this.frais() } : { mode: 'retrait' },
    );
    if (id) await this.router.navigate(['/commande', id], { queryParams: { c: this.merchantId() } });
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
