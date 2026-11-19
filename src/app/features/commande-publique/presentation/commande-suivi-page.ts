import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore } from '../application/commande.store';

/** Relecture tant que la commande peut encore changer (payée ou annulée = fini). */
const RELECTURE_MS = 4000;

/** Page de la commande : payer, voir le paiement confirmé, ou comprendre l'échec. Sans compte. */
@Component({
  selector: 'app-commande-suivi-page',
  imports: [DecimalPipe, RouterLink],
  styles: `
    .cadre { width: min(100% - 2rem, 34rem); margin: 2rem auto; display: grid; gap: 1rem; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.4rem; }
    li { display: flex; justify-content: space-between; gap: 0.75rem; }
    .total { font-weight: 700; font-size: 1.15rem; margin: 0.75rem 0 0; }
    .lettres { margin: 0; color: var(--wl-discret); font-size: 0.85rem; overflow-wrap: anywhere; }
    .ref { color: var(--wl-discret); font-size: 0.8rem; overflow-wrap: anywhere; }
  `,
  template: `
    <main class="cadre" lang="fr">
      @if (store.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      @if (store.commande(); as c) {
        <section class="wl-carte" aria-live="polite">
          @switch (c.statut) {
            @case ('payee') {
              <span class="wl-badge wl-badge-ok">Payée</span>
              <h1 class="wl-carte-titre">Merci, votre commande est payée</h1>
              <p class="wl-succes">Une confirmation a été envoyée par SMS au numéro que vous avez donné.</p>
            }
            @case ('en_attente') {
              <span class="wl-badge wl-badge-attention">En attente du paiement</span>
              <h1 class="wl-carte-titre">Payez votre commande</h1>
              @if (c.paymentUrl) {
                <p class="wl-doux">Mobile money ou carte : la page de paiement s'ouvre dans un nouvel onglet. Revenez ici, la commande passe à « payée » toute seule.</p>
                <a class="wl-btn" [href]="c.paymentUrl" target="_blank" rel="noopener">Payer {{ c.montant | number: '1.0-0' }} GNF</a>
              }
            }
            @case ('echouee') {
              <span class="wl-badge wl-badge-danger">Paiement non abouti</span>
              <h1 class="wl-carte-titre">Le paiement n'a pas abouti</h1>
              <p class="wl-erreur" role="alert">{{ c.message ?? "Rien n'a été débité." }}</p>
              @if (c.paymentUrl) {
                <a class="wl-btn" [href]="c.paymentUrl" target="_blank" rel="noopener">Réessayer le paiement</a>
              }
            }
            @case ('annulee') {
              <span class="wl-badge wl-badge-danger">Annulée</span>
              <h1 class="wl-carte-titre">Commande annulée</h1>
              <p class="wl-erreur" role="alert">{{ c.message ?? 'Paiement annulé.' }} Rien n'a été débité.</p>
            }
          }
        </section>

        <section class="wl-carte">
          <h2 class="wl-carte-titre">Votre commande</h2>
          <ul>
            @for (l of c.lignes; track l.produitId) {
              <li><span>{{ l.quantite }} × {{ l.nom }}</span><span>{{ l.prix * l.quantite | number: '1.0-0' }} GNF</span></li>
            }
          </ul>
          <p class="total">Total : {{ c.montant | number: '1.0-0' }} GNF</p>
          <p class="lettres">{{ lettres(c.montant) }}</p>
          <p class="ref">Référence : {{ c.reference }}</p>
        </section>
      } @else if (!store.erreur()) {
        <p class="wl-doux">Chargement de la commande…</p>
      }
      @if (catalogue) {
        <a class="wl-lien" [routerLink]="['/c', catalogue]">Revenir au catalogue</a>
      }
    </main>
  `,
})
export class CommandeSuiviPage implements OnInit, OnDestroy {
  protected readonly store = inject(CommandeStore);
  private readonly route = inject(ActivatedRoute);
  private minuterie?: ReturnType<typeof setInterval>;
  /** Le commerce d'où vient la commande (`?c=`), pour y revenir. */
  protected readonly catalogue = this.route.snapshot.queryParamMap.get('c');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    // Déjà en mémoire juste après la commande : pas de relecture immédiate.
    if (this.store.commande()?.id !== id) void this.store.suivre(id);
    this.minuterie = setInterval(() => {
      if (!this.fini()) void this.store.suivre(id);
    }, RELECTURE_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
  }

  protected fini(): boolean {
    const s = this.store.commande()?.statut;
    return s === 'payee' || s === 'annulee';
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
