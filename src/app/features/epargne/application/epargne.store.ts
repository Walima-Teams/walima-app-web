import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { EpargneApi, NouvelObjectif, Objectif } from '../data-access/epargne.api';

@Injectable({ providedIn: 'root' })
export class EpargneStore {
  private readonly api = inject(EpargneApi);
  private readonly _objectifs = signal<Objectif[]>([]);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);
  /** Objectif dont le dépôt part : bloque le double clic. */
  private readonly _depot = signal<string | null>(null);
  private readonly _depots = signal<Record<string, number>>({});
  /** Une clé par intention de déposer, gardée jusqu'au succès : une relance ne double pas le dépôt. */
  private readonly cles = new Map<string, string>();

  readonly objectifs = this._objectifs.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly depotEnCours = this._depot.asReadonly();
  /** Dernier dépôt réussi par objectif (montant). */
  readonly depots = this._depots.asReadonly();

  async charger(): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const liste = await firstValueFrom(this.api.mesObjectifs());
      this._objectifs.set(
        liste.map((o) => ({
          ...o,
          currentAmount: o.currentAmount == null ? null : Number(o.currentAmount),
          targetAmount: Number(o.targetAmount),
        })),
      );
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }

  /** Vrai si l'objectif est créé. */
  async creer(o: NouvelObjectif): Promise<boolean> {
    if (this._occupe()) return false;
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(this.api.creer(o));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      this._occupe.set(false);
      return false;
    }
    this._occupe.set(false);
    await this.charger();
    return true;
  }

  async deposer(planId: string, montant: number): Promise<boolean> {
    if (this._depot() !== null) return false;
    this._depot.set(planId);
    this._erreur.set(null);
    const cle = this.cles.get(planId) ?? crypto.randomUUID();
    this.cles.set(planId, cle);
    try {
      await firstValueFrom(this.api.deposer(planId, montant, cle));
      this.cles.delete(planId);
      this._depots.update((d) => ({ ...d, [planId]: montant }));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._depot.set(null);
    }
    await this.charger();
    return true;
  }
}
