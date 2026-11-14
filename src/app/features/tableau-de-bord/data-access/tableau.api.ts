import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { ATraiter, StatsPlateforme } from './tableau.model';

/** Couche d'accès aux données : routes `admin/stats` et `admin/a-traiter`. */
@Injectable({ providedIn: 'root' })
export class TableauApi {
  private readonly http = inject(HttpClient);

  stats(): Observable<StatsPlateforme> {
    return this.http.get<Enveloppe<StatsPlateforme>>(`${API}/admin/stats`).pipe(map((r) => r.data));
  }

  aTraiter(): Observable<ATraiter> {
    return this.http.get<Enveloppe<ATraiter>>(`${API}/admin/a-traiter`).pipe(map((r) => r.data));
  }
}
