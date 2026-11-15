import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Produit {
  id: string;
  nom: string;
  prix: number;
  photoUrl: string | null;
  active: boolean;
}

export interface CataloguePublic {
  commerce: { id: string; nom: string };
  produits: Omit<Produit, 'active'>[];
}

/** Seul endroit qui connaît les routes `merchants/produits`, `merchants/catalogue` et `merchants/profile`. */
@Injectable({ providedIn: 'root' })
export class CatalogueApi {
  private readonly http = inject(HttpClient);

  mesProduits(): Observable<Produit[]> {
    return this.http.get<Enveloppe<Produit[]>>(`${API}/merchants/produits`).pipe(map((r) => r.data));
  }

  monCommerceId(): Observable<string> {
    return this.http
      .get<Enveloppe<{ id: string }>>(`${API}/merchants/profile`)
      .pipe(map((r) => r.data.id));
  }

  creer(nom: string, prix: number): Observable<unknown> {
    return this.http.post(`${API}/merchants/produits`, { nom, prix });
  }

  modifier(id: string, champs: { nom?: string; prix?: number; active?: boolean }): Observable<unknown> {
    return this.http.patch(`${API}/merchants/produits/${encodeURIComponent(id)}`, champs);
  }

  public(merchantId: string): Observable<CataloguePublic> {
    return this.http
      .get<Enveloppe<CataloguePublic>>(`${API}/merchants/catalogue/${encodeURIComponent(merchantId)}`)
      .pipe(map((r) => r.data));
  }
}
