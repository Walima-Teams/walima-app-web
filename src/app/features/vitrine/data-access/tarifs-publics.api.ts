import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { LigneGrille } from '../../tarifs/data-access/tarif.model';

/** Route publique `GET /tarifs` : lisible sans compte. */
@Injectable({ providedIn: 'root' })
export class TarifsPublicsApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<LigneGrille[]> {
    return this.http.get<Enveloppe<LigneGrille[]>>(`${API}/tarifs`).pipe(map((r) => r.data));
  }
}
