import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

/** Réclamation reçue sur une vente (champs affichés seulement). */
export interface ReclamationRecue {
  id: string;
  transactionCode: string;
  motif: string;
  explication: string;
  montant: number | string;
  status: string;
  reponseMarchand: string | null;
  reponduLe: string | null;
  decision: string | null;
  createdAt: string;
}

/** Seul endroit qui connaît `reclamations/recues` et `reclamations/:id/repondre`. */
@Injectable({ providedIn: 'root' })
export class ReclamationsApi {
  private readonly http = inject(HttpClient);

  recues(): Observable<ReclamationRecue[]> {
    return this.http.get<Enveloppe<ReclamationRecue[]>>(`${API}/reclamations/recues`).pipe(map((r) => r.data));
  }

  repondre(id: string, reponse: string): Observable<unknown> {
    return this.http.post(`${API}/reclamations/${encodeURIComponent(id)}/repondre`, { reponse });
  }
}
