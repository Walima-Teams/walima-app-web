import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { PortefeuilleApi } from '../../portefeuille/data-access/portefeuille.api';
import {
  DemandeRetrait,
  Possibilites,
  RetraitApi,
  VerificationRetrait,
} from '../data-access/retrait.api';

/** Au-delà, le serveur exige l'empreinte du téléphone : le web ne peut pas la donner. */
export const PLAFOND_WEB = 1_000_000;
export const MESSAGE_PLAFOND = "Utilise l'application pour ce montant.";

@Injectable({ providedIn: 'root' })
export class RetraitStore {
  private readonly api = inject(RetraitApi);
  private readonly portefeuille = inject(PortefeuilleApi);
  private readonly _possibilites = signal<Possibilites | null>(null);
  private readonly _disponible = signal<number | null>(null);
  private readonly _verification = signal<VerificationRetrait | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);
  private readonly _fait = signal<number | null>(null);
  private demande: DemandeRetrait | null = null;
  private cle: string | null = null;

  readonly possibilites = this._possibilites.asReadonly();
  readonly disponible = this._disponible.asReadonly();
  readonly verification = this._verification.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  /** Montant du dernier retrait lancé. */
  readonly fait = this._fait.asReadonly();

  async charger(): Promise<void> {
    this._erreur.set(null);
    try {
      const [p, s] = await Promise.all([
        firstValueFrom(this.api.possibilites()),
        firstValueFrom(this.portefeuille.solde()),
      ]);
      this._possibilites.set(p);
      this._disponible.set(Number(s.retirable));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Vrai si le numéro est vérifié et que la confirmation peut s'afficher. */
  async verifier(d: DemandeRetrait): Promise<boolean> {
    if (this._occupe()) return false;
    this._erreur.set(null);
    this._verification.set(null);
    this._fait.set(null);
    if (d.montant > PLAFOND_WEB) {
      this._erreur.set(MESSAGE_PLAFOND);
      return false;
    }
    this._occupe.set(true);
    try {
      this._verification.set(await firstValueFrom(this.api.verifier(d)));
      this.demande = d;
      this.cle = null;
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }

  /** Vrai si le retrait est parti. Le PIN est vérifié par le serveur. */
  async confirmer(pin: string): Promise<boolean> {
    const d = this.demande;
    if (!d || this._occupe()) return false;
    if (d.montant > PLAFOND_WEB) {
      this._erreur.set(MESSAGE_PLAFOND);
      return false;
    }
    this._occupe.set(true);
    this._erreur.set(null);
    // Une clé par intention de retirer, gardée si la réponse manque ou si le serveur
    // a planté (le retrait a pu partir) : la relance ne double pas le retrait.
    // Un refus net (4xx) la jette : un nouvel essai est un nouveau retrait.
    this.cle ??= crypto.randomUUID();
    try {
      await firstValueFrom(this.api.retirer(d, pin, this.cle));
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status >= 400 && e.status < 500) this.cle = null;
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
    this.cle = null;
    this._fait.set(d.montant);
    this.annuler();
    await this.charger();
    return true;
  }

  annuler(): void {
    this.demande = null;
    this.cle = null;
    this._verification.set(null);
  }
}
