import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { MesuresOrganisationReponse, OrganisationResume } from './mesures-organisation.model';

/** Couche d'accès aux données : routes `organisations` et `organisations/:id/mesures-succes`. */
@Injectable({ providedIn: 'root' })
export class MesuresOrganisationApi {
  private readonly http = inject(HttpClient);

  mesOrganisations(): Observable<OrganisationResume[]> {
    return this.http
      .get<Enveloppe<OrganisationResume[]>>(`${API}/organisations`)
      .pipe(map((r) => r.data.map((o) => ({ id: o.id, name: o.name, niveau: o.niveau }))));
  }

  lire(orgId: string, mois: string): Observable<MesuresOrganisationReponse> {
    return this.http
      .get<Enveloppe<MesuresOrganisationReponse>>(`${API}/organisations/${orgId}/mesures-succes`, {
        params: { mois },
      })
      .pipe(map((r) => r.data));
  }
}
