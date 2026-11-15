import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Cotisation {
  userId: string;
  amount: number;
  status: string;
  dueDate: string | null;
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
  frequency: string;
  currentCycle?: number;
  members?: { userId: string; name: string }[];
}

export interface GroupeComplet {
  groupe: Groupe;
  tourEnCours: TourEnCours | null;
}

/** Seul endroit qui connaît la route `tontines/mine/complet` (mêmes données que l'app). */
@Injectable({ providedIn: 'root' })
export class TontinesApi {
  private readonly http = inject(HttpClient);

  mesGroupes(): Observable<GroupeComplet[]> {
    return this.http
      .get<Enveloppe<GroupeComplet[]>>(`${API}/tontines/mine/complet`)
      .pipe(map((r) => r.data));
  }
}
