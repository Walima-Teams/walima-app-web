import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Cotisation {
  userId: string;
  amount: number;
  status: string;
  dueDate: string | null;
  /** `penaltyAmount` : pénalité de retard figée par le serveur (cotisation `late`). */
  metadata?: { penaltyAmount?: number | string } | null;
}

export interface TourEnCours {
  cycleNumber: number;
  beneficiary: string | null;
  status: string;
  contributions: Cotisation[];
}

export interface Groupe {
  id: string;
  name: string;
  amount: number;
  /** Part de solidarité ajoutée à chaque cotisation. */
  solidarityAmount?: number;
  frequency: string;
  currentCycle?: number;
  members?: { userId: string; name: string }[];
}

export interface GroupeComplet {
  groupe: Groupe;
  tourEnCours: TourEnCours | null;
}

export interface NouveauGroupe {
  name: string;
  amount: number;
  frequency: string;
  minMembers: number;
  maxMembers: number;
}

/** Reçu d'une cotisation réglée (rendu à l'identique si l'appel est rejoué). */
export interface RecuCotisation {
  contribution: number;
  solidarityAmount: number;
  amountDebited: number;
  penalty: number;
  cycleNumber: number;
}

/** Seul endroit qui connaît les routes `tontines/…` de l'espace (mêmes données que l'app). */
@Injectable({ providedIn: 'root' })
export class TontinesApi {
  private readonly http = inject(HttpClient);

  mesGroupes(): Observable<GroupeComplet[]> {
    return this.http
      .get<Enveloppe<GroupeComplet[]>>(`${API}/tontines/mine/complet`)
      .pipe(map((r) => r.data));
  }

  creer(g: NouveauGroupe): Observable<unknown> {
    return this.http
      .post<Enveloppe<unknown>>(`${API}/tontines`, {
        ...g,
        visibility: 'prive',
        hasCaution: false,
        cautionAmount: 0,
      })
      .pipe(map((r) => r.data));
  }

  cotiser(groupId: string, pin: string, idempotencyKey: string): Observable<RecuCotisation> {
    return this.http
      .post<Enveloppe<RecuCotisation>>(`${API}/tontines/${groupId}/contributions`, {
        pin,
        idempotencyKey,
      })
      .pipe(map((r) => r.data));
  }
}
