import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

/** Photo d'un produit vue par le marchand : la clé sert à réordonner ou retirer ; `url` nulle si le stockage ne répond pas. */
export interface PhotoProduit {
  cle: string;
  url: string | null;
}

export interface Produit {
  id: string;
  nom: string;
  prix: number;
  description: string | null;
  categorieId: string | null;
  /** La première est la principale (28.21). */
  photos: PhotoProduit[];
  active: boolean;
}

export interface Categorie {
  id: string;
  nom: string;
  ordre: number;
}

/** Ce que le marchand envoie pour créer ou modifier un produit ; `photos` = clés dans l'ordre. */
export interface ChampsProduit {
  nom?: string;
  prix?: number;
  photos?: string[];
  description?: string;
  categorieId?: string | null;
  active?: boolean;
}

export interface ProduitPublic {
  id: string;
  nom: string;
  prix: number;
  description: string | null;
  categorieId: string | null;
  photos: string[];
}

export interface CataloguePublic {
  commerce: { id: string; nom: string };
  categories: Categorie[];
  produits: ProduitPublic[];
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

  creer(champs: ChampsProduit): Observable<unknown> {
    return this.http.post(`${API}/merchants/produits`, champs);
  }

  modifier(id: string, champs: ChampsProduit): Observable<unknown> {
    return this.http.patch(`${API}/merchants/produits/${encodeURIComponent(id)}`, champs);
  }

  /** Adresse de dépôt signée pour une photo : type et poids exacts, sinon le stockage refuse. */
  urlPhoto(contentType: string, taille: number): Observable<{ url: string; key: string }> {
    return this.http
      .post<Enveloppe<{ url: string; key: string }>>(`${API}/merchants/produits/photo-url`, { contentType, taille })
      .pipe(map((r) => r.data));
  }

  mesCategories(): Observable<Categorie[]> {
    return this.http.get<Enveloppe<Categorie[]>>(`${API}/merchants/produits/categories`).pipe(map((r) => r.data));
  }

  creerCategorie(nom: string): Observable<unknown> {
    return this.http.post(`${API}/merchants/produits/categories`, { nom });
  }

  renommerCategorie(id: string, nom: string): Observable<unknown> {
    return this.http.patch(`${API}/merchants/produits/categories/${encodeURIComponent(id)}`, { nom });
  }

  supprimerCategorie(id: string): Observable<unknown> {
    return this.http.delete(`${API}/merchants/produits/categories/${encodeURIComponent(id)}`);
  }

  public(merchantId: string): Observable<CataloguePublic> {
    return this.http
      .get<Enveloppe<CataloguePublic>>(`${API}/merchants/catalogue/${encodeURIComponent(merchantId)}`)
      .pipe(map((r) => r.data));
  }
}
