import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { SuiviLivraison } from '../../commande-publique/data-access/commande.api';
import { MarcheStore } from '../application/marche.store';

/** Relecture tant que le paiement peut encore changer. */
const RELECTURE_MS = 4000;
/** Payé, une livraison en cours : une relecture sur 8 (toutes les 32 s). */
const RELECTURES_PAR_SUIVI = 8;

const LIBELLES_SUIVI: Record<SuiviLivraison, string> = {
  a_livrer: 'En préparation',
  en_livraison: 'En route vers vous',
  livree: 'Livrée',
};

/** Le panier du marché (28.19) : payer une fois, puis suivre chaque commerce. Sans compte. */
@Component({
  selector: 'app-panier-suivi-page',
  imports: [DecimalPipe, RouterLink],
  styles: `
    .cadre { width: min(100% - 2rem, 34rem); margin: 2rem auto; display: grid; gap: 1rem; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .4rem; }
    li { display: flex; justify-content: space-between; gap: .75rem; }
    li > span:first-child { min-width: 0; overflow-wrap: anywhere; }
    h3 { margin: 0; font-size: 1rem; font-weight: 700; color: var(--wl-nuit); overflow-wrap: anywhere; }
    .tete-part { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .5rem; }
    .sous-total { margin: .5rem 0 0; font-weight: 600; }
    .total { font-weight: 700; font-size: 1.15rem; margin: 0; }
    .lettres { margin: 0; color: var(--wl-discret); font-size: .85rem; overflow-wrap: anywhere; }
    .ref { color: var(--wl-discret); font-size: .8rem; overflow-wrap: anywhere; margin: .25rem 0 0; }
  `,
  template: `
    <main class="cadre" lang="fr">
      @if (store.erreur(); as e) {
        <p class="wl-erreur" role="alert">{{ e }}</p>
      }
      @if (store.panier(); as p) {
        <section class="wl-carte" aria-live="polite">
          @switch (p.statut) {
            @case ('payee') {
              <span class="wl-badge wl-badge-ok">Payé</span>
              <h1 class="wl-carte-titre">Merci, votre panier est payé</h1>
              <p class="wl-succes">Une confirmation a été envoyée par SMS au numéro que vous avez donné. Chaque commerce a reçu sa commande.</p>
            }
            @case ('en_attente') {
              <span class="wl-badge wl-badge-attention">En attente du paiement</span>
              <h1 class="wl-carte-titre">Payez votre panier</h1>
              @if (p.paymentUrl) {
                <p class="wl-doux">Un seul paiement pour tous les commerces. Mobile money ou carte : la page de paiement s'ouvre dans un nouvel onglet. Revenez ici, le panier passe à « payé » tout seul.</p>
                <a class="wl-btn" [href]="p.paymentUrl" target="_blank" rel="noopener">Payer {{ p.montant | number: '1.0-0' }} GNF</a>
              }
            }
            @case ('echouee') {
              <span class="wl-badge wl-badge-danger">Paiement non abouti</span>
              <h1 class="wl-carte-titre">Le paiement n'a pas abouti</h1>
              <p class="wl-erreur" role="alert">{{ p.message ?? "Rien n'a été débité." }}</p>
              @if (p.paymentUrl) {
                <a class="wl-btn" [href]="p.paymentUrl" target="_blank" rel="noopener">Réessayer le paiement</a>
              }
            }
            @case ('annulee') {
              <span class="wl-badge wl-badge-danger">Annulé</span>
              <h1 class="wl-carte-titre">Panier annulé</h1>
              <p class="wl-erreur" role="alert">{{ p.message ?? 'Paiement annulé.' }} Rien n'a été débité.</p>
            }
          }
        </section>

        @for (c of p.commandes; track c.id) {
          <section class="wl-carte" [attr.aria-label]="'Commande chez ' + c.commerce">
            <div class="tete-part">
              <h3>{{ c.commerce }}</h3>
              @if (p.statut === 'payee') {
                @if (c.mode === 'livraison' && c.suivi) {
                  <span class="wl-badge" [class.wl-badge-ok]="c.suivi === 'livree'">{{ suivi(c.suivi) }}</span>
                } @else {
                  <span class="wl-badge">À retirer au commerce</span>
                }
              }
            </div>
            <ul>
              @for (l of c.lignes; track $index) {
                <li><span>{{ l.quantite }} × {{ l.nom }}@if (l.variante) { ({{ l.variante }})}</span><span>{{ l.prix * l.quantite | number: '1.0-0' }} GNF</span></li>
              }
              @if (c.mode === 'livraison') {
                <li><span>Livraison ({{ c.zoneLivraison }})</span><span>{{ c.fraisLivraison ? (c.fraisLivraison | number: '1.0-0') + ' GNF' : 'offerte' }}</span></li>
              }
            </ul>
            <p class="sous-total">Pour ce commerce : {{ c.montant | number: '1.0-0' }} GNF</p>
            <p class="ref">Référence : {{ c.reference }}</p>
          </section>
        }

        <section class="wl-carte">
          <p class="total">Total payé en une fois : {{ p.montant | number: '1.0-0' }} GNF</p>
          <p class="lettres">{{ lettres(p.montant) }}</p>
          <p class="ref">Référence du paiement : {{ p.reference }}</p>
        </section>
      } @else if (!store.erreur()) {
        <p class="wl-doux">Chargement du panier…</p>
      }
      <a class="wl-lien" routerLink="/marche">Revenir au marché</a>
    </main>
  `,
})
export class PanierSuiviPage implements OnInit, OnDestroy {
  protected readonly store = inject(MarcheStore);
  private readonly route = inject(ActivatedRoute);
  private minuterie?: ReturnType<typeof setInterval>;
  private tours = 0;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    // Déjà en mémoire juste après la commande : pas de relecture immédiate.
    if (this.store.panier()?.id !== id) void this.store.suivre(id);
    this.minuterie = setInterval(() => {
      const etat = this.etat();
      if (etat === 'attente' || (etat === 'livraison' && ++this.tours % RELECTURES_PAR_SUIVI === 0)) {
        void this.store.suivre(id);
      }
    }, RELECTURE_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
  }

  /** `fini` : annulé, ou payé sans livraison en cours ; plus rien ne bouge. */
  private etat(): 'attente' | 'livraison' | 'fini' {
    const p = this.store.panier();
    if (!p || p.statut === 'en_attente' || p.statut === 'echouee') return 'attente';
    if (p.statut === 'payee' && p.commandes.some((c) => c.mode === 'livraison' && c.suivi !== 'livree')) return 'livraison';
    return 'fini';
  }

  protected suivi(s: SuiviLivraison): string {
    return LIBELLES_SUIVI[s];
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
