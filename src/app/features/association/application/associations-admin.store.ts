import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { AssociationApi, AssociationDeclaree, PieceAValider } from '../data-access/association.api';

/** Côté agent : pièces d'association à valider et plafonds accordés. */
@Injectable({ providedIn: 'root' })
export class AssociationsAdminStore {
  private readonly api = inject(AssociationApi);
  private readonly _pieces = signal<PieceAValider[] | null>(null);
  private readonly _declarees = signal<AssociationDeclaree[] | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false });
  private readonly _occupe = signal(false);

  readonly pieces = this._pieces.asReadonly();
  readonly declarees = this._declarees.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    try {
      const [pieces, declarees] = await Promise.all([
        firstValueFrom(this.api.piecesAValider()),
        firstValueFrom(this.api.declarees()),
      ]);
      this._pieces.set(pieces);
      this._declarees.set(declarees);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  valider(id: string, expireLe?: string): Promise<boolean> {
    return this.agir('Pièce validée : le bureau est prévenu.', () =>
      firstValueFrom(this.api.trancher(id, { decision: 'valider', expireLe: expireLe || undefined })),
    );
  }

  async refuser(id: string, motif: string): Promise<boolean> {
    if (motif.trim().length < 3) return this.manque('Écrivez le motif : le bureau le lira.');
    return this.agir('Pièce refusée : le bureau est prévenu.', () =>
      firstValueFrom(this.api.trancher(id, { decision: 'refuser', motif: motif.trim() })),
    );
  }

  async accorder(id: string, plafond: number, motif: string): Promise<boolean> {
    if (!Number.isInteger(plafond) || plafond < 50_000_000) {
      return this.manque('Le plafond accordé est d’au moins 50 000 000 GNF.');
    }
    if (motif.trim().length < 3) return this.manque('Écrivez le motif de l’accord.');
    return this.agir('Plafond enregistré : le bureau est prévenu.', () =>
      firstValueFrom(this.api.accorderPlafond(id, plafond, motif.trim())),
    );
  }

  private manque(message: string): false {
    this._erreur.set(message);
    return false;
  }

  private async agir(succes: string, action: () => Promise<unknown>): Promise<boolean> {
    this._occupe.set(true);
    try {
      await action();
      this._info.set(succes);
      await this.charger();
      return true;
    } catch (e) {
      return this.manque(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
