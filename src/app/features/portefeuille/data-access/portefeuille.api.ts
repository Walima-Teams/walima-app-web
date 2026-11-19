import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Solde {
  balance: number;
  availableBalance: number;
  reservedAmount: number;
  /** Part réelle qui peut partir vers le mobile money (jamais l'argent de test). */
  retirable: number;
  currency: string;
}

export interface Mouvement {
  id: string;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  /** Qui est en face (personne, marchand, groupe, opérateur, plan d'épargne). */
  counterpart: { kind: string; name: string; phone: string | null; code: string | null } | null;
  createdAt: string;
}

export interface Historique {
  transactions: Mouvement[];
  total: number;
  page: number;
  pageSize: number;
}

/** Seul endroit qui connaît les routes `wallet/balance` et `wallet/transactions`. */
@Injectable({ providedIn: 'root' })
export class PortefeuilleApi {
  private readonly http = inject(HttpClient);

  solde(): Observable<Solde> {
    return this.http.get<Enveloppe<Solde>>(`${API}/wallet/balance`).pipe(map((r) => r.data));
  }

  historique(page: number, pageSize = 20): Observable<Historique> {
    return this.http
      .get<Enveloppe<Historique>>(`${API}/wallet/transactions`, {
        params: { page, pageSize },
      })
      .pipe(map((r) => r.data));
  }
}
