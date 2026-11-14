import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { MesuresSuccesReponse } from './mesures-succes.model';

/** Couche d'accès aux données : seul endroit qui connaît la route `admin/mesures-succes`. */
@Injectable({ providedIn: 'root' })
export class MesuresSuccesApi {
  private readonly http = inject(HttpClient);

  lire(mois: string): Observable<MesuresSuccesReponse> {
    return this.http
      .get<Enveloppe<MesuresSuccesReponse>>(`${API}/admin/mesures-succes`, { params: { mois } })
      .pipe(map((r) => r.data));
  }
}
