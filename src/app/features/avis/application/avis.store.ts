import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommerceApi } from '../../commerce/data-access/commerce.api';
import { AvisApi, ListeAvis } from '../data-access/avis.api';

/** Avis reçus par le marchand : lecture et réponse (publiée ou corrigée). */
@Injectable({ providedIn: 'root' })
export class AvisStore {
  private readonly api = inject(AvisApi);
  private readonly commerce = inject(CommerceApi);
  private readonly _avis = signal<ListeAvis | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly avis = this._avis.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    try {
      const profil = await firstValueFrom(this.commerce.lire());
      this._avis.set(await firstValueFrom(this.api.lire(profil.id)));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  async repondre(reviewId: string, texte: string): Promise<boolean> {
    const t = texte.trim();
    this._info.set(null);
    if (!t) {
      this._erreur.set('Écris ta réponse avant de l’envoyer.');
      return false;
    }
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(this.api.repondre(reviewId, t));
      this._info.set('Réponse publiée.');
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
