import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { TarifsAdmin } from '../data-access/tarif.model';
import { TarifsApi } from '../data-access/tarifs.api';

/** Couche applicative : état de la page en signaux, messages d'erreur lisibles. */
@Injectable({ providedIn: 'root' })
export class TarifsStore {
  private readonly api = inject(TarifsApi);
  private readonly donnees = signal<TarifsAdmin | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);

  readonly grille = computed(() => this.donnees()?.grille ?? []);
  readonly historique = computed(() => this.donnees()?.historique ?? []);
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  charger(): Promise<void> {
    return this.executer(async () => this.donnees.set(await firstValueFrom(this.api.lire())));
  }

  modifier(cle: string, valeur: number): Promise<void> {
    return this.executer(async () => {
      await firstValueFrom(this.api.modifier(cle, valeur));
      this.donnees.set(await firstValueFrom(this.api.lire()));
    });
  }

  annuler(id: string): Promise<void> {
    return this.executer(async () => {
      await firstValueFrom(this.api.annuler(id));
      this.donnees.set(await firstValueFrom(this.api.lire()));
    });
  }

  /** Une seule action à la fois ; l'erreur du serveur est gardée telle quelle (motif dit). */
  private async executer(action: () => Promise<void>): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await action();
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
