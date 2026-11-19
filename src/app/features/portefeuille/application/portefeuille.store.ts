import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { Mouvement, PortefeuilleApi, Solde } from '../data-access/portefeuille.api';

/** Le serveur rend des nombres, mais un montant en texte ne doit jamais afficher NaN. */
function enSolde(s: Solde): Solde {
  return {
    ...s,
    balance: Number(s.balance),
    availableBalance: Number(s.availableBalance),
    reservedAmount: Number(s.reservedAmount),
  };
}

@Injectable({ providedIn: 'root' })
export class PortefeuilleStore {
  private readonly api = inject(PortefeuilleApi);
  private readonly _solde = signal<Solde | null>(null);
  private readonly _mouvements = signal<Mouvement[]>([]);
  private readonly _total = signal(0);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);
  private page = 0;

  readonly solde = this._solde.asReadonly();
  readonly mouvements = this._mouvements.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly encore = computed(() => this._mouvements().length < this._total());

  async charger(): Promise<void> {
    this.page = 0;
    this._mouvements.set([]);
    this._total.set(0);
    this._erreur.set(null);
    this._occupe.set(true);
    try {
      this._solde.set(enSolde(await firstValueFrom(this.api.solde())));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      this._occupe.set(false);
      return;
    }
    this._occupe.set(false);
    await this.plus();
  }

  async plus(): Promise<void> {
    this._occupe.set(true);
    try {
      const h = await firstValueFrom(this.api.historique(this.page + 1));
      this.page = h.page;
      this._total.set(h.total);
      this._mouvements.update((l) => [
        ...l,
        ...h.transactions.map((t) => ({ ...t, amount: Number(t.amount) })),
      ]);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
