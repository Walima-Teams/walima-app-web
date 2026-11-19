import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ClientCartePleine, FideliteApi, MaCarte, ReglageCarte } from '../data-access/fidelite.api';

/** Bornes du serveur (`CarteFideliteDto`). */
export const TAMPONS_MIN = 3;
export const TAMPONS_MAX = 20;

/** Carte de fidélité du commerce connecté : réglage, arrêt, cartes pleines à honorer. */
@Injectable({ providedIn: 'root' })
export class FideliteStore {
  private readonly api = inject(FideliteApi);
  private readonly _etat = signal<MaCarte | null>(null);
  private readonly _pleines = signal<ClientCartePleine[]>([]);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly etat = this._etat.asReadonly();
  readonly pleines = this._pleines.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    this._erreur.set(null);
    try {
      const [etat, pleines] = await Promise.all([firstValueFrom(this.api.lire()), firstValueFrom(this.api.pleines())]);
      this._etat.set(etat);
      this._pleines.set(pleines);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Crée, modifie ou relance (le serveur décide) ; refus local avant l'appel si hors bornes. */
  async enregistrer(reglage: ReglageCarte): Promise<boolean> {
    const cadeau = reglage.cadeau.trim();
    if (cadeau.length < 2) return this.refuser("Écris l'article offert.");
    if (!Number.isInteger(reglage.tampons) || reglage.tampons < TAMPONS_MIN || reglage.tampons > TAMPONS_MAX) {
      return this.refuser(`Le nombre d'achats va de ${TAMPONS_MIN} à ${TAMPONS_MAX}.`);
    }
    if (!Number.isInteger(reglage.minimum) || reglage.minimum < 0 || reglage.minimum > 100_000_000) {
      return this.refuser("L'achat minimum est un nombre entier de GNF, de 0 à 100 000 000.");
    }
    return this.agir(() => this.api.enregistrer({ ...reglage, cadeau }));
  }

  arreter(): Promise<boolean> {
    return this.agir(() => this.api.arreter());
  }

  remettre(clientId: string): Promise<boolean> {
    return this.agir(() => this.api.remettre(clientId));
  }

  private refuser(message: string): boolean {
    this._erreur.set(message);
    return false;
  }

  /** Action puis relecture complète : le serveur reste la source de vérité. */
  private async agir(appel: () => Observable<unknown>): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(appel());
      await this.charger();
      return this._erreur() === null;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }
}
