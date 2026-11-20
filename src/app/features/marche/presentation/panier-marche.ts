import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { MarcheStore, PartPanier, choixDe, fraisDe, sousTotal } from '../application/marche.store';

/**
 * Panier du marché (28.19) : les produits groupés par commerce, la livraison
 * choisie commerce par commerce, une seule adresse, un seul paiement.
 * Même panneau que le panier d'une boutique (28.23).
 */
@Component({
  selector: 'app-panier-marche',
  imports: [DecimalPipe],
  styles: `
    /* Au-dessus de la bulle WhatsApp du gabarit de la vitrine (et de sa barre du bas sur mobile), 35.6b */
    .ouvrir { position: fixed; right: 1rem; bottom: 5.75rem; z-index: 5; box-shadow: 0 10px 30px rgb(22 48 107 / .25); }
    @media (max-width: 40rem) { .ouvrir { bottom: 9.5rem; } }
    .ouvrir svg { width: 1.25rem; height: 1.25rem; flex: none; }
    .reserve { height: 4.5rem; }
    dialog { box-sizing: border-box; position: fixed; inset: 0 0 0 auto; width: min(100%, 30rem); max-width: 100%; height: 100dvh; max-height: 100dvh; margin: 0; padding: 0; color: var(--wl-texte); background: var(--wl-fond); border: 0; box-shadow: var(--wl-ombre-survol); overflow-y: auto; overscroll-behavior: contain; }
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
    .part { margin: 0 0 1rem; padding: 1rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; }
    .part h3 { margin: 0 0 .25rem; font-size: 1rem; font-weight: 700; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .lieu { margin: 0 0 .5rem; font-size: .8125rem; color: var(--wl-discret); }
    ul { list-style: none; margin: 0 0 .75rem; padding: 0; display: grid; gap: .25rem; }
    li { display: flex; align-items: center; gap: .6rem; padding: .4rem 0; border-bottom: 1px solid var(--wl-bordure); }
    li > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    li > .vignette { position: relative; flex: none; display: grid; place-items: center; width: 3rem; height: 3rem; color: var(--wl-bleu-pale); background: #fff; border: 1px solid var(--wl-bordure); border-radius: var(--wl-rayon-champ); overflow: hidden; }
    .vignette svg { width: 1.25rem; height: 1.25rem; }
    .vignette img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: .2rem; box-sizing: border-box; background: #fff; }
    .quantite { display: flex; align-items: center; gap: .4rem; flex: none; }
    .quantite button { min-width: 2.75rem; min-height: 2.75rem; padding: 0; font-size: 1.25rem; }
    .quantite output { min-width: 1.5rem; text-align: center; font-weight: 700; }
    .choix { border: 0; margin: 0 0 .5rem; padding: 0; display: grid; gap: .5rem; }
    .option { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--wl-bordure); border-radius: var(--wl-rayon-champ); cursor: pointer; }
    .option:has(input:checked) { border-color: var(--wl-bleu); box-shadow: var(--wl-focus); font-weight: 600; }
    .option input { width: 1.25rem; height: 1.25rem; flex: none; accent-color: var(--wl-bleu); }
    .sous-total { margin: .25rem 0 0; color: var(--wl-texte-doux); font-size: .9375rem; }
    .total { font-weight: 700; font-size: 1.15rem; margin: 0; }
    .lettres { margin: 0; color: var(--wl-discret); font-size: .85rem; overflow-wrap: anywhere; }
    textarea.wl-saisie { resize: vertical; }
  `,
  template: `
    @if (store.nombre()) {
      <button type="button" class="wl-btn ouvrir" aria-haspopup="dialog" (click)="ouvrir()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.1h8.7a1.5 1.5 0 0 0 1.5-1.1L21 7H6"/></svg>
        Panier ({{ store.nombre() }}) · {{ store.total() | number: '1.0-0' }} GNF
      </button>
      <!-- Le bouton flottant ne doit pas cacher la fin de la page. -->
      <div class="reserve" aria-hidden="true"></div>
    }
    <dialog #tiroir aria-labelledby="titre-panier-marche" (click)="fermerSurVoile($event)">
      <header class="tete">
        <h2 id="titre-panier-marche">Votre panier ({{ store.nombre() }})</h2>
        <button type="button" class="fermer" (click)="tiroir.close()" aria-label="Fermer le panier">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="corps">
      @if (store.nombre()) {
        <form (submit)="commander($event)">
        @for (p of store.parts(); track p.commerce.id) {
          <section class="part" [attr.aria-label]="'Achats chez ' + p.commerce.nom">
            <h3>{{ p.commerce.nom }}</h3>
            @if (lieu(p); as l) {
              <p class="lieu">{{ l }}</p>
            }
            <ul>
              @for (l of p.lignes; track l.produitId) {
                <li>
                  <span class="vignette" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                    @if (l.photo; as photo) {
                      <img [src]="photo" alt="" (error)="$any($event.target).hidden = true" />
                    }
                  </span>
                  <span>{{ l.nom }} — {{ l.prix | number: '1.0-0' }} GNF</span>
                  <div class="quantite">
                    <button type="button" class="wl-btn wl-btn-vide" (click)="store.enlever(l.produitId)" [attr.aria-label]="'Enlever un ' + l.nom">−</button>
                    <output [attr.aria-label]="'Quantité de ' + l.nom">{{ l.quantite }}</output>
                    <button type="button" class="wl-btn" (click)="plusUn(p, l.produitId)" [disabled]="l.quantite >= max" [attr.aria-label]="'Ajouter un ' + l.nom">+</button>
                  </div>
                </li>
              }
            </ul>
            @if (p.commerce.livraison; as liv) {
              <fieldset class="choix">
                <legend class="wl-label">Comment recevoir les achats de ce commerce ?</legend>
                <label class="option">
                  <input type="radio" [name]="'mode-' + p.commerce.id" value="retrait" [checked]="choix(p).mode === 'retrait'" (change)="store.choisir(p.commerce.id, { mode: 'retrait' })" />
                  <span>Je passe les chercher</span>
                </label>
                <label class="option">
                  <input type="radio" [name]="'mode-' + p.commerce.id" value="livraison" [checked]="choix(p).mode === 'livraison'" (change)="store.choisir(p.commerce.id, { mode: 'livraison' })" />
                  <span>Je me fais livrer</span>
                </label>
              </fieldset>
              @if (choix(p).mode === 'livraison') {
                <label class="wl-champ">
                  <span class="wl-label">Zone de livraison</span>
                  <select class="wl-saisie" required [value]="choix(p).zone" (change)="store.choisir(p.commerce.id, { zone: $any($event.target).value })">
                    <option value="" disabled>Choisissez votre zone</option>
                    @for (z of liv.zones; track z.nom) {
                      <option [value]="z.nom">{{ z.nom }} — {{ +z.prix ? (+z.prix | number: '1.0-0') + ' GNF' : 'livraison offerte' }}</option>
                    }
                  </select>
                </label>
              }
            } @else {
              <p class="lieu">Retrait au commerce seulement.</p>
            }
            <p class="sous-total">
              Sous-total : {{ sousTotal(p) + frais(p) | number: '1.0-0' }} GNF
              @if (choix(p).mode === 'livraison' && choix(p).zone) {
                (dont livraison : {{ frais(p) ? (frais(p) | number: '1.0-0') + ' GNF' : 'offerte' }})
              }
            </p>
          </section>
        }
        @if (store.livraisonDemandee()) {
          <label class="wl-champ">
            <span class="wl-label">Adresse de livraison</span>
            <textarea class="wl-saisie" name="adresse" rows="3" required minlength="5" maxlength="300" autocomplete="street-address" placeholder="Quartier, rue, repère (ex. : Kipé, près de la pharmacie)" [value]="store.adresse()" (input)="store.adresse.set($any($event.target).value)"></textarea>
            <span class="wl-aide">La même adresse pour tous les commerces qui livrent. Le livreur vous appellera.</span>
          </label>
        }
        <p class="total" aria-live="polite">Total : {{ store.total() | number: '1.0-0' }} GNF</p>
        <p class="lettres">{{ lettres(store.total()) }}</p>
        <p class="wl-aide">Un seul paiement : chaque commerce reçoit seulement le prix de ses produits et de sa livraison.</p>
        <div class="wl-formulaire" style="margin-top: 1rem">
          <label class="wl-champ">
            <span class="wl-label">Votre nom</span>
            <input class="wl-saisie" name="nom" autocomplete="name" required minlength="2" maxlength="80" />
          </label>
          <label class="wl-champ">
            <span class="wl-label">Votre téléphone</span>
            <input class="wl-saisie" name="telephone" type="tel" autocomplete="tel" inputmode="tel" required placeholder="6XX XX XX XX" />
            <span class="wl-aide">La confirmation y sera envoyée par SMS.</span>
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
              <span class="wl-aide">Elle sera prévenue par SMS une fois le panier payé.</span>
            </label>
          }
          @if (store.erreur(); as e) {
            <p class="wl-erreur" role="alert">{{ e }}</p>
          }
          <div class="wl-actions">
            <button type="submit" class="wl-btn" [disabled]="store.occupe()">
              {{ store.occupe() ? 'Envoi…' : 'Commander et payer' }}
            </button>
          </div>
        </div>
        </form>
      } @else {
        @if (store.erreur(); as e) {
          <p class="wl-erreur" role="alert">{{ e }}</p>
        }
        <p class="vide">Votre panier est vide.</p>
        <button type="button" class="wl-btn wl-btn-vide" (click)="tiroir.close()">Continuer mes achats</button>
      }
      </div>
    </dialog>
  `,
})
export class PanierMarche {
  protected readonly store = inject(MarcheStore);
  protected readonly max = QUANTITE_MAX;
  protected readonly sousTotal = sousTotal;
  /** 28.20 : commande pour un proche. */
  protected readonly pourUnProche = signal(false);
  private readonly router = inject(Router);
  private readonly tiroir = viewChild.required<ElementRef<HTMLDialogElement>>('tiroir');

  protected choix(p: PartPanier) {
    return choixDe(p, this.store.choix());
  }

  protected frais(p: PartPanier): number {
    return fraisDe(p, this.store.choix());
  }

  protected lieu(p: PartPanier): string {
    return [p.commerce.quartier, p.commerce.commune].filter(Boolean).join(', ');
  }

  /** « + » dans le panier : la ligne a déjà son prix et son commerce. */
  protected plusUn(p: PartPanier, produitId: string): void {
    const l = p.lignes.find((x) => x.produitId === produitId);
    if (l) {
      this.store.ajouter({
        id: l.produitId, nom: l.nom, prix: l.prix, prixRemise: l.prix, remise: null, enRupture: false, photo: l.photo, commerce: p.commerce,
      });
    }
  }

  protected ouvrir(): void {
    const d = this.tiroir().nativeElement;
    if (!d.open) d.showModal();
  }

  protected fermerSurVoile(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.tiroir().nativeElement.close();
  }

  protected async commander(e: Event): Promise<void> {
    e.preventDefault();
    const champs = new FormData(e.target as HTMLFormElement);
    const id = await this.store.commander(
      String(champs.get('nom') ?? ''),
      String(champs.get('telephone') ?? ''),
      this.pourUnProche()
        ? { nom: String(champs.get('nomDestinataire') ?? ''), telephone: String(champs.get('telephoneDestinataire') ?? '') }
        : null,
    );
    if (id) {
      this.tiroir().nativeElement.close();
      await this.router.navigate(['/marche/panier', id]);
    }
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
