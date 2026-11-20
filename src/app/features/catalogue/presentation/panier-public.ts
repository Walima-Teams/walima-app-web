import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore, QUANTITE_MAX, cleLigne } from '../../commande-publique/application/commande.store';
import { ModeCommande } from '../../commande-publique/data-access/commande.api';
import { ZoneLivraison } from '../data-access/catalogue.api';

/** Panier et commande sans compte (28.15), commun à la grille et à la fiche produit. */
@Component({
  selector: 'app-panier-public',
  imports: [DecimalPipe],
  styles: `
    .ouvrir { position: fixed; right: 1rem; bottom: 1rem; z-index: 5; box-shadow: 0 10px 30px rgb(22 48 107 / .25); }
    .ouvrir svg { width: 1.25rem; height: 1.25rem; flex: none; }
    .reserve { height: 4.5rem; }
    dialog { box-sizing: border-box; position: fixed; inset: 0 0 0 auto; width: min(100%, 28rem); max-width: 100%; height: 100dvh; max-height: 100dvh; margin: 0; padding: 0; color: var(--wl-texte); background: var(--wl-fond); border: 0; box-shadow: var(--wl-ombre-survol); overflow-y: auto; overscroll-behavior: contain; }
    dialog[open] { display: flex; flex-direction: column; animation: entrer .25s ease-out; }
    dialog::backdrop { background: rgb(22 48 107 / .45); }
    @keyframes entrer { from { transform: translateX(100%); } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
    .tete { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .75rem 1rem .75rem 1.25rem; color: #fff; background: var(--wl-nuit); }
    .tete h2 { margin: 0; font-size: 1.0625rem; font-weight: 700; color: #fff; }
    .fermer { display: inline-grid; place-items: center; width: 2.75rem; height: 2.75rem; padding: 0; color: #fff; background: none; border: 0; border-radius: var(--wl-rayon-champ); cursor: pointer; }
    .fermer:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
    .fermer svg { width: 1.5rem; height: 1.5rem; }
    .corps { flex: 1 0 auto; padding: 1.25rem; }
    .vide { margin: 0 0 1rem; color: var(--wl-texte-doux); }
    ul { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; gap: .5rem; }
    li { display: flex; align-items: center; gap: .6rem; padding: .5rem 0; border-bottom: 1px solid var(--wl-bordure); }
    li > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    li > .vignette { position: relative; flex: none; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; color: var(--wl-bleu-pale); background: #fff; border: 1px solid var(--wl-bordure); border-radius: var(--wl-rayon-champ); overflow: hidden; }
    .vignette svg { width: 1.5rem; height: 1.5rem; }
    .vignette img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: .2rem; box-sizing: border-box; background: #fff; }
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
    .variante { display: block; font-size: .8125rem; color: var(--wl-texte-doux); }
  `,
  template: `
    @if (panier.nombre()) {
      <button type="button" class="wl-btn ouvrir" aria-haspopup="dialog" (click)="ouvrir()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.1h8.7a1.5 1.5 0 0 0 1.5-1.1L21 7H6"/></svg>
        Panier ({{ panier.nombre() }}) · {{ panier.total() | number: '1.0-0' }} GNF
      </button>
      <!-- Le bouton flottant ne doit pas cacher la fin de la page. -->
      <div class="reserve" aria-hidden="true"></div>
    }
    <dialog #tiroir aria-labelledby="titre-panier" (click)="fermerSurVoile($event)">
      <header class="tete">
        <h2 id="titre-panier">Votre panier ({{ panier.nombre() }})</h2>
        <button type="button" class="fermer" (click)="tiroir.close()" aria-label="Fermer le panier">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="corps">
      @if (panier.nombre()) {
        <ul>
          @for (l of panier.lignes(); track cleLigne(l)) {
            <li>
              <span class="vignette" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                @if (l.photo; as photo) {
                  <!-- Photo illisible (lien expiré…) : on la masque, l'icône reste. -->
                  <img [src]="photo" alt="" (error)="$any($event.target).hidden = true" />
                }
              </span>
              <span>{{ l.nom }}@if (l.variante) {<small class="variante">{{ l.variante }}</small>} — {{ l.prix | number: '1.0-0' }} GNF</span>
              <div class="quantite">
                <button type="button" class="wl-btn wl-btn-vide" (click)="panier.enlever(l.produitId, l.varianteId)" [attr.aria-label]="'Enlever un ' + l.nom">−</button>
                <output [attr.aria-label]="'Quantité de ' + l.nom">{{ l.quantite }}</output>
                <button type="button" class="wl-btn" (click)="panier.ajouter({ id: l.produitId, nom: l.nom, prix: l.prix, photo: l.photo, varianteId: l.varianteId, variante: l.variante })" [disabled]="l.quantite >= max" [attr.aria-label]="'Ajouter un ' + l.nom">+</button>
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
          <label class="option">
            <input type="checkbox" name="pourUnProche" [checked]="pourUnProche()" (change)="pourUnProche.set($any($event.target).checked)" />
            <span>C'est pour un proche : une autre personne reçoit la commande</span>
          </label>
          @if (pourUnProche()) {
            <label class="wl-champ">
              <span class="wl-label">Nom de la personne qui reçoit</span>
              <input class="wl-saisie" name="nomDestinataire" autocomplete="off" required minlength="2" maxlength="80" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Son téléphone</span>
              <input class="wl-saisie" name="telephoneDestinataire" type="tel" inputmode="tel" autocomplete="off" required placeholder="6XX XX XX XX" />
              <span class="wl-aide">Elle sera prévenue par SMS une fois la commande payée.</span>
            </label>
          }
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
      } @else {
        @if (panier.erreur(); as e) {
          <p class="wl-erreur" role="alert">{{ e }}</p>
        }
        <p class="vide">Votre panier est vide.</p>
        <button type="button" class="wl-btn wl-btn-vide" (click)="tiroir.close()">Continuer mes achats</button>
      }
      </div>
    </dialog>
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
  /** 28.20 : commande pour un proche. */
  protected readonly pourUnProche = signal(false);
  protected readonly zoneChoisie = computed(() =>
    this.mode() === 'livraison' ? (this.livraison()?.zones.find((z) => z.nom === this.zone()) ?? null) : null,
  );
  /** Indicatif : le serveur relit le prix de la zone et le montant débité s'affiche avant de payer. */
  protected readonly frais = computed(() => Number(this.zoneChoisie()?.prix ?? 0));
  protected readonly total = computed(() => this.panier.total() + this.frais());
  protected readonly max = QUANTITE_MAX;
  protected readonly cleLigne = cleLigne;
  private readonly router = inject(Router);
  /** 28.23 : tiroir modal (`showModal`) : le reste de la page devient inerte, Échap le ferme, le focus revient au bouton. */
  private readonly tiroir = viewChild.required<ElementRef<HTMLDialogElement>>('tiroir');

  protected ouvrir(): void {
    const d = this.tiroir().nativeElement;
    if (!d.open) d.showModal();
  }

  /** Un clic sur le voile (hors du panneau) ferme le panier. */
  protected fermerSurVoile(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.tiroir().nativeElement.close();
  }

  /** « Acheter maintenant » : ouvre le panier, curseur dans le nom. */
  montrer(): void {
    setTimeout(() => {
      this.ouvrir();
      this.tiroir().nativeElement.querySelector<HTMLInputElement>('input[name=nom]')?.focus();
    });
  }

  protected async commander(e: Event): Promise<void> {
    e.preventDefault();
    const champs = new FormData(e.target as HTMLFormElement);
    const id = await this.panier.commander(
      String(champs.get('nom') ?? ''),
      String(champs.get('telephone') ?? ''),
      this.mode() === 'livraison' ? { mode: 'livraison', zone: this.zone(), adresse: this.adresse(), fraisAttendus: this.frais() } : { mode: 'retrait' },
      this.pourUnProche()
        ? { nom: String(champs.get('nomDestinataire') ?? ''), telephone: String(champs.get('telephoneDestinataire') ?? '') }
        : null,
    );
    if (id) await this.router.navigate(['/commande', id], { queryParams: { c: this.merchantId() } });
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
