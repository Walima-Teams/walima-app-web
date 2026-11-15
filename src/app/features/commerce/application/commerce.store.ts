import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ChampsCommerce, CommerceApi, ProfilCommerce } from '../data-access/commerce.api';

/** État du commerce du compte connecté : sert à la garde « marchand » et à l'écran de profil. */
@Injectable({ providedIn: 'root' })
export class CommerceStore {
  private readonly api = inject(CommerceApi);
  private readonly _profil = signal<ProfilCommerce | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);

  readonly profil = this._profil.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  /** Seul un commerce `active` ouvre l'espace marchand (suspendu, en revue, refusé… : non). */
  readonly actif = computed(() => this._profil()?.status === 'active');

  /** Relit toujours le serveur : le compte connecté a pu changer. 404 = pas de commerce. */
  async charger(): Promise<void> {
    this._erreur.set(null);
    try {
      this._profil.set(await firstValueFrom(this.api.lire()));
    } catch (e) {
      this._profil.set(null);
      if (!(e instanceof HttpErrorResponse && e.status === 404)) this._erreur.set(messageDErreur(e));
    }
  }

  async enregistrer(champs: ChampsCommerce): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      this._profil.set(await firstValueFrom(this.api.modifier(champs)));
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }
}
