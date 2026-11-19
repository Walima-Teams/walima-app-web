import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { Attestation, EtatPro, EtatPromotions, ProApi } from '../data-access/pro.api';

const PIN_VALIDE = /^\d{4}$/;

/** Pro du commerce connecté : abonnement et arrêt (PIN à chaque fois), promotions, attestation. */
@Injectable({ providedIn: 'root' })
export class ProStore {
  private readonly api = inject(ProApi);
  private readonly _etat = signal<EtatPro | null>(null);
  private readonly _promotions = signal<EtatPromotions | null>(null);
  private readonly _attestation = signal<Attestation | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly etat = this._etat.asReadonly();
  readonly promotions = this._promotions.asReadonly();
  readonly attestation = this._attestation.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    this._erreur.set(null);
    try {
      const etat = await firstValueFrom(this.api.etat());
      this._etat.set(etat);
      // Les promotions ne servent qu'en Pro ; leur échec ne cache pas l'état.
      this._promotions.set(etat.actif ? await firstValueFrom(this.api.promotions()).catch(() => null) : null);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Sans PIN à 4 chiffres, aucun appel : le serveur le vérifie de toute façon. */
  async souscrire(pin: string): Promise<boolean> {
    if (!PIN_VALIDE.test(pin)) return this.refuser('Saisis ton code PIN à 4 chiffres.');
    return this.agir(async () => {
      const r = await firstValueFrom(this.api.souscrire(pin));
      this._info.set(r.fee > 0 ? 'Tu es Pro : le premier mois a été pris sur ton solde.' : 'Pro continue.');
    });
  }

  async arreter(pin: string): Promise<boolean> {
    if (!PIN_VALIDE.test(pin)) return this.refuser('Saisis ton code PIN à 4 chiffres.');
    return this.agir(async () => {
      await firstValueFrom(this.api.arreter(pin));
      this._info.set('Pro s’arrêtera à la fin du mois payé. Plus rien ne sera pris.');
    });
  }

  async envoyerPromotion(texte: string): Promise<boolean> {
    const propre = texte.trim();
    if (propre.length < 5 || propre.length > 300) return this.refuser('La promotion fait de 5 à 300 lettres.');
    return this.agir(async () => {
      const r = await firstValueFrom(this.api.envoyerPromotion(propre));
      this._info.set(`Promotion envoyée à ${r.destinataires} client${r.destinataires > 1 ? 's' : ''}.`);
    });
  }

  async demanderAttestation(mois: number): Promise<boolean> {
    if (!Number.isInteger(mois) || mois < 1 || mois > 12) return this.refuser('Choisis une période de 1 à 12 mois.');
    this._attestation.set(null);
    return this.agir(async () => {
      this._attestation.set(await firstValueFrom(this.api.attestation(mois)));
    });
  }

  private refuser(message: string): boolean {
    this._info.set(null);
    this._erreur.set(message);
    return false;
  }

  /** Action puis relecture : le serveur reste la source de vérité. */
  private async agir(appel: () => Promise<void>): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    this._info.set(null);
    try {
      await appel();
    } catch (e) {
      this._erreur.set(this.conseil(messageDErreur(e)));
      return false;
    } finally {
      this._occupe.set(false);
    }
    await this.charger();
    return this._erreur() === null;
  }

  /** Solde trop bas : dire quoi faire (le prix est déjà dans le message du serveur). */
  private conseil(message: string): string {
    return /solde insuffisant/i.test(message) ? `${message} Recharge ton portefeuille WalimaPay, puis réessaie.` : message;
  }
}
