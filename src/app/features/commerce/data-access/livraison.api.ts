import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { ZoneLivraison } from '../../catalogue/data-access/catalogue.api';

/** Le marchand livre ou non, et ses zones avec leur prix (0 = offerte). */
export interface Livraison {
  active: boolean;
  zones: ZoneLivraison[];
}

/** Seul endroit qui connaît `GET/PUT merchants/livraison` (28.24, réglée dans Mon commerce depuis 35.8). */
@Injectable({ providedIn: 'root' })
export class LivraisonApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<Livraison> {
    return this.http.get<Enveloppe<Livraison>>(`${API}/merchants/livraison`).pipe(map((r) => r.data));
  }

  changer(l: Livraison): Observable<Livraison> {
    return this.http.put<Enveloppe<Livraison>>(`${API}/merchants/livraison`, l).pipe(map((r) => r.data));
  }
}
