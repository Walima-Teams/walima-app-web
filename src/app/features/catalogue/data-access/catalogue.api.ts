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

/** Remise d'un produit (28.22b) : pourcentage (1–99) ou montant en GNF. */
export interface Remise {
  type: 'pourcentage' | 'montant';
  valeur: number;
}

export interface ProduitPublic {
  id: string;
  nom: string;
  /** Prix du catalogue, barré quand il y a une remise. */
  prix: number;
  /** Ce que le client paie, calculé par le serveur (= `prix` sans remise). */
  prixRemise: number;
  remise: Remise | null;
  /** Stock à zéro : on ne peut pas commander. */
  enRupture: boolean;
  description: string | null;
  categorieId: string | null;
  photos: string[];
  /** Date ISO de création (pastille NOUVEAU). */
  creeLe: string;
}

/** La boutique telle que le marchand l'a configurée (28.21c). */
export interface CommercePublic {
  id: string;
  nom: string;
  activite: string | null;
  marche: string | null;
  commune: string | null;
  quartier: string | null;
  /** Note moyenne sur 5 et nombre d'avis du commerce. */
  note: number;
  avis: number;
  /** Adresse de lecture de la couverture, nulle sans couverture. */
  couverture: string | null;
  /** 28.24 : null = retrait seulement ; prix 0 = livraison offerte. */
  livraison: { zones: ZoneLivraison[] } | null;
}

export interface ZoneLivraison {
  nom: string;
  prix: number;
}

export interface CataloguePublic {
  commerce: CommercePublic;
  categories: Categorie[];
  produits: ProduitPublic[];
  /** Ids des 3 produits les plus commandés, dans l'ordre. */
  meilleuresVentes: string[];
}

/** Couverture de la boutique vue par le marchand. */
export interface Couverture {
  cle: string | null;
  url: string | null;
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

  maCouverture(): Observable<Couverture> {
    return this.http.get<Enveloppe<Couverture>>(`${API}/merchants/produits/couverture`).pipe(map((r) => r.data));
  }

  /** `cle` déposée par `urlPhoto`, ou `null` pour retirer la couverture. */
  changerCouverture(cle: string | null): Observable<Couverture> {
    return this.http
      .put<Enveloppe<Couverture>>(`${API}/merchants/produits/couverture`, { cle })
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
