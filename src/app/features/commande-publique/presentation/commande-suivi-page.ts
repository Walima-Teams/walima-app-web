import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CommandeStore } from '../application/commande.store';
import { SuiviLivraison } from '../data-access/commande.api';

/** Relecture tant que la commande peut encore changer (payée ou annulée = fini). */
const RELECTURE_MS = 4000;
/** Une fois payée, en attente de livraison : une relecture sur 8 (toutes les 32 s). */
const RELECTURES_PAR_SUIVI = 8;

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
    li > span:first-child { min-width: 0; overflow-wrap: anywhere; }
    .etapes { list-style: none; margin: 0.5rem 0; padding: 0; display: grid; gap: 0.5rem; }
    .etapes li { display: flex; align-items: center; justify-content: flex-start; gap: 0.6rem; color: var(--wl-discret); }
    .etapes li.faite { color: var(--wl-texte); font-weight: 600; }
    .pastille { width: 1.75rem; height: 1.75rem; flex: none; border-radius: 50%; display: grid; place-items: center; border: 2px solid var(--wl-bordure); font-size: 0.85rem; }
    .faite .pastille { background: var(--wl-ok); border-color: var(--wl-ok); color: #fff; }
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
              @if (c.mode === 'livraison' && c.suivi) {
                <h2 class="wl-carte-titre">Votre livraison</h2>
                <ol class="etapes" aria-label="Suivi de la livraison">
                  @for (e of etapes; track e.cle; let i = $index) {
                    <li [class.faite]="i <= rang(c.suivi)" [attr.aria-current]="i === rang(c.suivi) ? 'step' : null">
                      <span class="pastille" aria-hidden="true">{{ i < rang(c.suivi) || c.suivi === 'livree' ? '✓' : i + 1 }}</span>
                      <span>{{ e.libelle }}</span>
                    </li>
                  }
                </ol>
                <p class="wl-doux">Le commerce vous appellera au numéro donné. Cette page se met à jour toute seule.</p>
              } @else if (c.mode === 'retrait') {
                <p class="wl-doux">Passez la chercher au commerce avec la référence ci-dessous.</p>
              }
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
            @for (l of c.lignes; track $index) {
              <li><span>{{ l.quantite }} × {{ l.nom }}@if (l.variante) { ({{ l.variante }})}</span><span>{{ l.prix * l.quantite | number: '1.0-0' }} GNF</span></li>
            }
            @if (c.mode === 'livraison') {
              <li><span>Livraison ({{ c.zoneLivraison }})</span><span>{{ c.fraisLivraison ? (c.fraisLivraison | number: '1.0-0') + ' GNF' : 'offerte' }}</span></li>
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

  protected readonly etapes: { cle: SuiviLivraison; libelle: string }[] = [
    { cle: 'a_livrer', libelle: 'Commande en préparation' },
    { cle: 'en_livraison', libelle: 'En route vers vous' },
    { cle: 'livree', libelle: 'Livrée' },
  ];
  private tours = 0;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    // Déjà en mémoire juste après la commande : pas de relecture immédiate.
    if (this.store.commande()?.id !== id) void this.store.suivre(id);
    this.minuterie = setInterval(() => {
      const etat = this.etat();
      // Payée, livraison en cours : le marchand avance en minutes, pas en secondes.
      if (etat === 'attente' || (etat === 'livraison' && ++this.tours % RELECTURES_PAR_SUIVI === 0)) {
        void this.store.suivre(id);
      }
    }, RELECTURE_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
  }

  /** `fini` : annulée, retirée au commerce, ou livrée ; plus rien ne bouge. */
  private etat(): 'attente' | 'livraison' | 'fini' {
    const c = this.store.commande();
    if (!c || c.statut === 'en_attente' || c.statut === 'echouee') return 'attente';
    if (c.statut === 'payee' && c.mode === 'livraison' && c.suivi !== 'livree') return 'livraison';
    return 'fini';
  }

  protected rang(s: SuiviLivraison): number {
    return this.etapes.findIndex((e) => e.cle === s);
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
