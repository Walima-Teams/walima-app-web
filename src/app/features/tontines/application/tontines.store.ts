import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { messageDErreur } from '../../../shared/message-erreur';
import {
  Cotisation,
  GroupeComplet,
  NouveauGroupe,
  RecuCotisation,
  TontinesApi,
} from '../data-access/tontines.api';

export interface LigneTontine {
  id: string;
  nom: string;
  montant: number;
  frequence: string;
  tour: number | null;
  beneficiaire: string | null;
  termine: boolean;
  /** Ma cotisation du tour en cours, si elle reste due (montant = ce que le serveur débitera). */
  due: { montant: number; penalite: number; echeance: string | null } | null;
}

/**
 * Ce que le serveur débite au règlement (`tontine-ledger.service.ts`) :
 * cotisation + part de solidarité + pénalité de retard si la cotisation est `late`.
 */
function aRegler(g: GroupeComplet, c: Cotisation): { montant: number; penalite: number } {
  const penalite =
    c.status === 'late' ? Math.max(0, Math.round(Number(c.metadata?.penaltyAmount) || 0)) : 0;
  const solidarite = Math.max(0, Math.round(Number(g.groupe.solidarityAmount) || 0));
  return { montant: Number(c.amount) + solidarite + penalite, penalite };
}

export function enLigne(g: GroupeComplet, moi: string | undefined): LigneTontine {
  const t = g.tourEnCours;
  const mienne = t?.contributions.find(
    (c) => c.userId === moi && (c.status === 'pending' || c.status === 'late'),
  );
  const nom = g.groupe.members?.find((m) => m.userId === t?.beneficiary)?.name ?? null;
  return {
    id: g.groupe.id,
    nom: g.groupe.name,
    montant: Number(g.groupe.amount),
    frequence: g.groupe.frequency,
    tour: t?.cycleNumber ?? null,
    beneficiaire: nom,
    termine: t?.status === 'completed',
    due: mienne ? { ...aRegler(g, mienne), echeance: mienne.dueDate } : null,
  };
}

/** Le refus « vérification requise » du serveur, avec les pièces qui manquent. */
export function refusDeCreation(e: unknown): string {
  const corps = e instanceof HttpErrorResponse ? e.error : null;
  const manque: unknown = corps?.missingLabels;
  if (corps?.code === 'VERIFICATION_REQUIRED' && Array.isArray(manque) && manque.length > 0) {
    return `${messageDErreur(e)} Il manque : ${manque.join(', ')}.`;
  }
  return messageDErreur(e);
}

@Injectable({ providedIn: 'root' })
export class TontinesStore {
  private readonly api = inject(TontinesApi);
  private readonly auth = inject(AuthService);
  private readonly _lignes = signal<LigneTontine[]>([]);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly lignes = this._lignes.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  /** Groupe dont la cotisation part : bloque le double clic. */
  private readonly _cotisation = signal<string | null>(null);
  private readonly _recus = signal<Record<string, RecuCotisation>>({});
  /** Une clé par intention de payer, gardée jusqu'au succès : une relance rend le même reçu. */
  private readonly cles = new Map<string, string>();
  readonly cotisationEnCours = this._cotisation.asReadonly();
  readonly recus = this._recus.asReadonly();

  async cotiser(groupId: string, pin: string): Promise<void> {
    if (this._cotisation() !== null) return;
    this._cotisation.set(groupId);
    this._erreur.set(null);
    const cle = this.cles.get(groupId) ?? crypto.randomUUID();
    this.cles.set(groupId, cle);
    try {
      const recu = await firstValueFrom(this.api.cotiser(groupId, pin, cle));
      this.cles.delete(groupId);
      this._recus.update((r) => ({ ...r, [groupId]: recu }));
      await this.charger();
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._cotisation.set(null);
    }
  }

  /** Vrai si le groupe est créé ; sinon `erreur` dit pourquoi (niveau de vérification compris). */
  async creer(g: NouveauGroupe): Promise<boolean> {
    if (this._occupe()) return false;
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await firstValueFrom(this.api.creer(g));
    } catch (e) {
      this._erreur.set(refusDeCreation(e));
      this._occupe.set(false);
      return false;
    }
    this._occupe.set(false);
    await this.charger();
    return true;
  }

  async charger(): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const groupes = await firstValueFrom(this.api.mesGroupes());
      const moi = this.auth.user()?.userId;
      this._lignes.set(groupes.map((g) => enLigne(g, moi)));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
