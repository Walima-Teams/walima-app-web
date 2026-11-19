import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { AlertesApi, HistoriqueAlertes, SeuilsPlafond } from '../data-access/alertes.api';

/** Bornes du serveur (`SeuilsAlerteDto`) : 1 % à 99 %, 5 au plus ; le 100 % est toujours alerté. */
export const SEUIL_MIN = 1;
export const SEUIL_MAX = 99;

/** Alertes du marchand connecté : historique, lecture, seuils d'alerte du plafond mensuel. */
@Injectable({ providedIn: 'root' })
export class AlertesStore {
  private readonly api = inject(AlertesApi);
  private readonly _historique = signal<HistoriqueAlertes>({ alertes: [], nonLues: 0 });
  private readonly _seuils = signal<SeuilsPlafond | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly historique = this._historique.asReadonly();
  readonly seuils = this._seuils.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    this._erreur.set(null);
    try {
      const [historique, seuils] = await Promise.all([firstValueFrom(this.api.lister()), firstValueFrom(this.api.seuils())]);
      this._historique.set(historique);
      this._seuils.set(seuils);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  marquerLue(id: string): Promise<boolean> {
    return this.agir(() => this.api.marquerLue(id));
  }

  toutLire(): Promise<boolean> {
    return this.agir(() => this.api.toutLire());
  }

  /** Ajoute un seuil ; refus local avant l'appel si hors bornes, déjà présent ou trop nombreux. */
  ajouterSeuil(valeur: number): Promise<boolean> {
    const etat = this._seuils();
    if (!etat) return Promise.resolve(false);
    if (!Number.isInteger(valeur) || valeur < SEUIL_MIN || valeur > SEUIL_MAX) {
      return this.refuser(`Un seuil est un nombre entier de ${SEUIL_MIN} à ${SEUIL_MAX} %. Le 100 % est toujours alerté.`);
    }
    if (etat.seuils.includes(valeur)) return this.refuser(`Le seuil de ${valeur} % existe déjà.`);
    if (etat.seuils.length >= etat.max) return this.refuser(`Cinq seuils au plus : supprime-en un d'abord.`);
    return this.agir(() => this.api.enregistrerSeuils([...etat.seuils, valeur].sort((a, b) => a - b)));
  }

  supprimerSeuil(valeur: number): Promise<boolean> {
    const etat = this._seuils();
    if (!etat) return Promise.resolve(false);
    return this.agir(() => this.api.enregistrerSeuils(etat.seuils.filter((s) => s !== valeur)));
  }

  /** Modifier = remplacer un seuil par un autre. */
  modifierSeuil(ancien: number, valeur: number): Promise<boolean> {
    const etat = this._seuils();
    if (!etat) return Promise.resolve(false);
    if (!Number.isInteger(valeur) || valeur < SEUIL_MIN || valeur > SEUIL_MAX) {
      return this.refuser(`Un seuil est un nombre entier de ${SEUIL_MIN} à ${SEUIL_MAX} %. Le 100 % est toujours alerté.`);
    }
    if (valeur !== ancien && etat.seuils.includes(valeur)) return this.refuser(`Le seuil de ${valeur} % existe déjà.`);
    const suite = etat.seuils.map((s) => (s === ancien ? valeur : s)).sort((a, b) => a - b);
    return this.agir(() => this.api.enregistrerSeuils(suite));
  }

  private refuser(message: string): Promise<boolean> {
    this._erreur.set(message);
    return Promise.resolve(false);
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
