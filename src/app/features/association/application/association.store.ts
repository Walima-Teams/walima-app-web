import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommerceApi } from '../../commerce/data-access/commerce.api';
import { AssociationApi, DossierAssociation } from '../data-access/association.api';

const POIDS_MAX = 10 * 1024 * 1024;

/** Dossier de l'association choisie : état, et envoi d'une pièce par le président ou le trésorier. */
@Injectable({ providedIn: 'root' })
export class AssociationStore {
  private readonly api = inject(AssociationApi);
  private readonly depot = inject(CommerceApi);
  private readonly _dossier = signal<DossierAssociation | null>(null);
  private readonly _etat = signal<'chargement' | 'pret' | 'hors_bureau' | 'erreur'>('chargement');
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false });
  private readonly _occupe = signal(false);
  private orgId = '';

  readonly dossier = this._dossier.asReadonly();
  readonly etat = this._etat.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(orgId: string): Promise<void> {
    if (orgId !== this.orgId) {
      this.orgId = orgId;
      this._dossier.set(null);
      this._etat.set('chargement');
    }
    try {
      const d = await firstValueFrom(this.api.dossier(orgId));
      if (orgId !== this.orgId) return; // une autre association a été choisie entre-temps
      this._dossier.set(d);
      this._etat.set('pret');
    } catch (e) {
      if (orgId !== this.orgId) return;
      // Un simple membre n'a pas accès au dossier : rien à lui reprocher.
      const horsBureau = e instanceof HttpErrorResponse && e.status === 403;
      this._etat.set(horsBureau ? 'hors_bureau' : 'erreur');
      if (!horsBureau) this._erreur.set(messageDErreur(e));
    }
  }

  async envoyer(type: string, recto?: File, verso?: File): Promise<boolean> {
    const fichiers = [recto, verso].filter((f) => !!f);
    if (!recto) return this.refuser('Choisissez au moins la première page.');
    if (fichiers.some((f) => !/^(image\/|application\/pdf$)/.test(f.type))) {
      return this.refuser('Envoyez une photo ou un PDF.');
    }
    if (fichiers.some((f) => f.size > POIDS_MAX)) return this.refuser('Fichier trop lourd : 10 Mo au plus.');

    const orgId = this.orgId;
    this._occupe.set(true);
    try {
      const cles: string[] = [];
      for (const f of fichiers) {
        const { url, key } = await firstValueFrom(this.depot.urlDepot(f.name, f.type));
        await firstValueFrom(this.depot.deposer(url, f));
        cles.push(key);
      }
      await firstValueFrom(this.api.envoyerPiece(orgId, { type, recto: cles[0], verso: cles[1] }));
      this._info.set('Pièce envoyée : un agent va la vérifier.');
      if (orgId === this.orgId) await this.charger(orgId);
      return true;
    } catch (e) {
      return this.refuser(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }

  private refuser(message: string): false {
    this._erreur.set(message);
    return false;
  }
}
