import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { messageDErreur } from '../../../shared/message-erreur';
import { GroupeComplet, TontinesApi } from '../data-access/tontines.api';

export interface LigneTontine {
  id: string;
  nom: string;
  montant: number;
  frequence: string;
  tour: number | null;
  beneficiaire: string | null;
  termine: boolean;
  /** Ma cotisation du tour en cours, si elle reste due. */
  due: { montant: number; echeance: string | null } | null;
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
    due: mienne ? { montant: Number(mienne.amount), echeance: mienne.dueDate } : null,
  };
}

@Injectable({ providedIn: 'root' })
export class TontinesStore {
  private readonly api = inject(TontinesApi);
  private readonly auth = inject(AuthService);
  private readonly _lignes = signal<LigneTontine[]>([]);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);

  readonly lignes = this._lignes.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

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
