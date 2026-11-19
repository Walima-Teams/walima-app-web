import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ChampsCommerce, CommerceApi, PhotosEnAttente, ProfilCommerce } from '../data-access/commerce.api';

/** État du commerce du compte connecté : sert à la garde « marchand » et à l'écran de profil. */
@Injectable({ providedIn: 'root' })
export class CommerceStore {
  private readonly api = inject(CommerceApi);
  private readonly _profil = signal<ProfilCommerce | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  private readonly _photosEnAttente = signal<PhotosEnAttente | null>(null);

  readonly photosEnAttente = this._photosEnAttente.asReadonly();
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

  /** Série de photos en attente d'un agent (ou refusée), `null` si aucune. */
  async chargerPhotosEnAttente(): Promise<void> {
    try {
      this._photosEnAttente.set(await firstValueFrom(this.api.lirePhotosEnAttente()));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Dépose 2 à 5 fichiers sous `kyc/<userId>/` par URL signée, puis les envoie à l'agent. */
  async envoyerPhotos(fichiers: File[]): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const cles: string[] = [];
      for (const f of fichiers) {
        const { url, key } = await firstValueFrom(this.api.urlDepot(f.name, f.type));
        await firstValueFrom(this.api.deposer(url, f));
        cles.push(key);
      }
      await firstValueFrom(this.api.envoyerPhotos(cles));
      await this.chargerPhotosEnAttente();
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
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
