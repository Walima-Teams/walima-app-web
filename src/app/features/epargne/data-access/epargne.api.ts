import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Objectif {
  id: string;
  name: string;
  /** Nul quand le solde est masqué (plan discret d'un enfant…). */
  currentAmount: number | null;
  targetAmount: number;
  targetDate: string | null;
  status: string;
}

export interface NouvelObjectif {
  name: string;
  targetAmount: number;
  amountPerPeriod: number;
  targetDate: string;
}

/** Seul endroit qui connaît les routes `savings/…` de l'espace. */
@Injectable({ providedIn: 'root' })
export class EpargneApi {
  private readonly http = inject(HttpClient);

  mesObjectifs(): Observable<Objectif[]> {
    return this.http.get<Enveloppe<Objectif[]>>(`${API}/savings`).pipe(map((r) => r.data));
  }

  creer(o: NouvelObjectif): Observable<Objectif> {
    return this.http
      .post<Enveloppe<Objectif>>(`${API}/savings`, { ...o, frequency: 'mensuelle' })
      .pipe(map((r) => r.data));
  }

  deposer(planId: string, amount: number, cleIdempotence: string): Observable<unknown> {
    return this.http
      .post<Enveloppe<unknown>>(`${API}/savings/${planId}/depots`, { amount, cleIdempotence })
      .pipe(map((r) => r.data));
  }
}
