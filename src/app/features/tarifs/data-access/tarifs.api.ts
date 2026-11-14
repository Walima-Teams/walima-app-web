import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { TarifsAdmin } from './tarif.model';

/** Couche d'accès aux données : seul endroit qui connaît les routes `admin/tarifs`. */
@Injectable({ providedIn: 'root' })
export class TarifsApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<TarifsAdmin> {
    return this.http.get<Enveloppe<TarifsAdmin>>(`${API}/admin/tarifs`).pipe(map((r) => r.data));
  }

  modifier(cle: string, valeur: number): Observable<unknown> {
    return this.http.patch(`${API}/admin/tarifs/${encodeURIComponent(cle)}`, { valeur });
  }

  annuler(id: string): Observable<unknown> {
    return this.http.delete(`${API}/admin/tarifs/${encodeURIComponent(id)}`);
  }
}
