import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ReclamationRecue, ReclamationsApi } from '../data-access/reclamations.api';

/** Réclamations reçues par le marchand : liste et réponse (une seule par réclamation, côté serveur). */
@Injectable({ providedIn: 'root' })
export class ReclamationsStore {
  private readonly api = inject(ReclamationsApi);
  private readonly _liste = signal<ReclamationRecue[] | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly liste = this._liste.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    try {
      this._liste.set(await firstValueFrom(this.api.recues()));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  async repondre(id: string, texte: string): Promise<boolean> {
    const t = texte.trim();
    this._info.set(null);
    if (t.length < 5) {
      this._erreur.set('Explique ta version en quelques mots (cinq caractères au moins).');
      return false;
    }
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(this.api.repondre(id, t));
      this._info.set('Réponse envoyée : l’agent la verra avant de trancher.');
      await this.charger();
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }
}
