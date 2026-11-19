import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommerceApi } from '../../commerce/data-access/commerce.api';
import { Dossier, DossierApi, NouvellePiece } from '../data-access/dossier.api';

/** Dossier du marchand : état des pièces, dépôt, demande de palier, contestation d'une suspension. */
@Injectable({ providedIn: 'root' })
export class DossierStore {
  private readonly api = inject(DossierApi);
  private readonly depot = inject(CommerceApi);
  private readonly _dossier = signal<Dossier | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly dossier = this._dossier.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    try {
      this._dossier.set(await firstValueFrom(this.api.lire()));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Dépose le recto (et le verso) par URL signée sous `kyc/<userId>/`, puis envoie la pièce. */
  async envoyerPiece(
    champs: { type: string; numero?: string; delivreLe?: string },
    recto: File,
    verso?: File,
  ): Promise<boolean> {
    return this.agir('Pièce envoyée : un agent va la vérifier.', async () => {
      const piece: NouvellePiece = { ...champs, recto: await this.deposer(recto) };
      if (verso) piece.verso = await this.deposer(verso);
      await firstValueFrom(this.api.envoyerPiece(piece));
    });
  }

  async demanderPalier(palier: string): Promise<boolean> {
    return this.agir('Demande envoyée : tu continues d’encaisser à ton palier actuel.', () =>
      firstValueFrom(this.api.demanderPalier(palier)),
    );
  }

  async contester(texte: string): Promise<boolean> {
    const t = texte.trim();
    if (!t) {
      this._info.set(null);
      this._erreur.set('Explique pourquoi tu contestes la suspension.');
      return false;
    }
    return this.agir('Contestation envoyée aux agents.', () => firstValueFrom(this.api.contester(t)));
  }

  private async deposer(fichier: File): Promise<string> {
    const { url, key } = await firstValueFrom(this.depot.urlDepot(fichier.name, fichier.type));
    await firstValueFrom(this.depot.deposer(url, fichier));
    return key;
  }

  /** Une action qui écrit, puis relit le dossier ; le message d'erreur du serveur est affiché tel quel. */
  private async agir(succes: string, action: () => Promise<unknown>): Promise<boolean> {
    this._occupe.set(true);
    this._erreur.set(null);
    this._info.set(null);
    try {
      await action();
      this._info.set(succes);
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
