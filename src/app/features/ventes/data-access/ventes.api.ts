import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Vente {
  code: string;
  date: string;
  client: string;
  montant: number;
}

/** `total` et `nombre` couvrent toute la période, pas seulement la page. */
export interface PageVentes {
  ventes: Vente[];
  total: number;
  nombre: number;
  page: number;
  limit: number;
  message: string | null;
}

export type FormatExport = 'csv' | 'pdf';

/** Seul endroit qui connaît les routes `merchants/ventes` (30.3). */
@Injectable({ providedIn: 'root' })
export class VentesApi {
  private readonly http = inject(HttpClient);

  lire(du: string, au: string, page: number, limit: number): Observable<PageVentes> {
    const params = new HttpParams().set('du', du).set('au', au).set('page', page).set('limit', limit);
    return this.http
      .get<Enveloppe<PageVentes>>(`${API}/merchants/ventes`, { params })
      .pipe(map((r) => r.data));
  }

  /** Fichier produit par le back : même total que la liste. */
  exporter(format: FormatExport, du: string, au: string): Observable<Blob> {
    const params = new HttpParams().set('du', du).set('au', au);
    return this.http.get(`${API}/merchants/ventes/export.${format}`, { params, responseType: 'blob' });
  }
}
