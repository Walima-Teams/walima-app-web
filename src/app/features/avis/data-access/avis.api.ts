import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Avis {
  id: string;
  rating: number;
  comment: string | null;
  reponse: string | null;
  reponduLe: string | null;
  createdAt: string;
}

export interface ListeAvis {
  reviews: Avis[];
  total: number;
  averageRating: number | string | null;
}

/** Seul endroit qui connaît `merchants/:id/reviews` et `merchants/reviews/:id/reponse`. */
@Injectable({ providedIn: 'root' })
export class AvisApi {
  private readonly http = inject(HttpClient);

  lire(merchantId: string): Observable<ListeAvis> {
    return this.http
      .get<Enveloppe<ListeAvis>>(`${API}/merchants/${encodeURIComponent(merchantId)}/reviews?limit=50`)
      .pipe(map((r) => r.data));
  }

  repondre(reviewId: string, reponse: string): Observable<unknown> {
    return this.http.post(`${API}/merchants/reviews/${encodeURIComponent(reviewId)}/reponse`, { reponse });
  }
}
