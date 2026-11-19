import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { TypeAlerte } from '../../alertes/data-access/alertes.api';
import { Canal, CanalRegle, NotificationsApi } from '../data-access/notifications.api';

/** Colonnes de la grille : seulement les canaux qui marchent (US-36). */
export const CANAUX: Canal[] = ['email', 'sms'];
export const TYPES: TypeAlerte[] = ['reclamation', 'piece', 'pro', 'plafond'];

/** Canaux d'alerte du marchand : coordonnée, confirmation par code, grille alerte × canal. */
@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  private readonly api = inject(NotificationsApi);
  private readonly _canaux = signal<CanalRegle[]>([]);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);
  private readonly _charge = signal(false);

  /** Motif du dernier échec (la page l'affiche en toast). */
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly charge = this._charge.asReadonly();
  /** Un état par colonne, `null` si le canal n'est pas activé. */
  readonly parCanal = computed(() => {
    const lignes = this._canaux();
    return CANAUX.map((canal) => ({ canal, regle: lignes.find((c) => c.canal === canal) ?? null }));
  });

  /** Rend `false` en cas d'échec ; le motif est dans `erreur`. */
  async charger(): Promise<boolean> {
    this._erreur.set(null);
    try {
      this._canaux.set(await firstValueFrom(this.api.lister()));
      this._charge.set(true);
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    }
  }

  definir(canal: Canal, coordonnee: string): Promise<boolean> {
    const c = coordonnee.trim();
    if (!c) return this.refuser(canal === 'email' ? 'Saisissez une adresse e-mail.' : 'Saisissez un numéro de téléphone.');
    return this.agir(() => this.api.definir(canal, c));
  }

  verifier(canal: Canal, code: string): Promise<boolean> {
    const c = code.trim();
    if (!/^\d{6}$/.test(c)) return this.refuser('Le code reçu compte 6 chiffres.');
    return this.agir(() => this.api.verifier(canal, c));
  }

  /** Coche ou décoche une case de la grille ; envoie la liste complète du canal. */
  basculer(canal: Canal, type: TypeAlerte): Promise<boolean> {
    const regle = this._canaux().find((c) => c.canal === canal);
    if (!regle?.verifiee) {
      const nom = canal === 'email' ? "l'e-mail" : 'le SMS';
      return this.refuser(`Pour cocher cette case, confirmez d'abord ${nom} dans « Canaux » (coordonnée puis code reçu).`);
    }
    const suite = regle.alertes.includes(type) ? regle.alertes.filter((t) => t !== type) : [...regle.alertes, type];
    return this.agir(() => this.api.regler(canal, TYPES.filter((t) => suite.includes(t))));
  }

  couper(canal: Canal): Promise<boolean> {
    return this.agir(() => this.api.couper(canal));
  }

  private refuser(message: string): Promise<boolean> {
    this._erreur.set(message);
    return Promise.resolve(false);
  }

  /** Action puis relecture : le serveur reste la source de vérité. */
  private async agir(appel: () => Observable<unknown>): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(appel());
      return await this.charger();
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }
}
