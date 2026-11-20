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
  /** 28.22b : ce que paie le client, calculé par le serveur (= `prix` sans remise). */
  remise: Remise | null;
  prixRemise: number;
  /** Unités en vente ; `null` = non suivi (illimité). */
  stock: number | null;
  /** 28.22a : au plus 6 paires, au plus 10 points forts. */
  caracteristiques: Caracteristique[];
  pointsForts: string[];
  /** 35.1 : présents seulement si le produit a des tailles ou des couleurs. */
  tailles?: TailleProduit[];
  couleurs?: CouleurProduit[];
  prixParVariante?: boolean;
  stockParVariante?: boolean;
  /** Une ligne par combinaison taille × couleur, dans l'ordre de la grille. */
  variantes?: VarianteProduit[];
  aPartirDe?: number;
  enRupture?: boolean;
}

/** Une taille du produit ; désactivée = gardée mais non choisissable. */
export interface TailleProduit {
  id: string;
  nom: string;
  active: boolean;
}

/** Une couleur ; `teinte` nulle = imprimé (Wax, Multicolore). */
export interface CouleurProduit extends TailleProduit {
  teinte: string | null;
  photos: PhotoProduit[];
}

/** Une combinaison : `prix` = celui de la variante, ou du produit s'il n'en a pas ; `stock` nul = illimité. */
export interface VarianteProduit {
  id: string;
  tailleId: string | null;
  couleurId: string | null;
  prix: number;
  stock: number | null;
  disponible: boolean;
}

/** Ce que le marchand envoie pour les variantes (35.1) : listes remplacées, combinaisons désignées par leurs noms. */
export interface ChampsVariantes {
  tailles: { id?: string; nom: string; active: boolean }[];
  couleurs: { id?: string; nom: string; teinte: string | null; active: boolean; photos: string[] }[];
  prixParVariante: boolean;
  stockParVariante: boolean;
  /** `prix` nul = prix du produit ; `stock` nul = illimité. */
  variantes?: { taille: string | null; couleur: string | null; prix?: number | null; stock?: number | null }[];
}

export interface Caracteristique {
  libelle: string;
  valeur: string;
}

/** Rappel daté écrit par le marchand sur un produit (sans notification). */
export interface NoteProduit {
  id: string;
  texte: string;
  /** Date ISO. */
  echeance: string;
}

/** Fiche d'un produit (28.22a) : le produit, ses ventes payées des 6 derniers mois, ses 4 dernières commandes payées, ses notes. */
export interface FicheProduit extends Produit {
  statistiques: {
    /** Mois `AAAA-MM`, du plus ancien au mois en cours. */
    mois: { mois: string; montant: number; unites: number }[];
    montant: number;
    unites: number;
  };
  dernieresCommandes: { reference: string; nomClient: string; payeeLe: string; quantite: number; montant: number }[];
  notes: NoteProduit[];
}

export interface Categorie {
  id: string;
  nom: string;
  ordre: number;
}

/** Ce que le marchand envoie pour créer ou modifier un produit ; `photos` = clés dans l'ordre. */
export interface ChampsProduit extends Partial<ChampsVariantes> {
  nom?: string;
  prix?: number;
  photos?: string[];
  description?: string;
  categorieId?: string | null;
  active?: boolean;
  /** Remplacent toute la liste. */
  caracteristiques?: Caracteristique[];
  pointsForts?: string[];
  stock?: number | null;
  remise?: Remise | null;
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
  /** 35.1 : présents seulement si le produit a des tailles ou des couleurs (désactivées comprises). */
  tailles?: TailleProduit[];
  couleurs?: CouleurPublique[];
  variantes?: VariantePublique[];
  /** Plus petit prix remisé disponible. */
  aPartirDe?: number;
}

/** Une couleur vue par l'acheteur : photos en adresses ; `teinte` nulle = imprimé. */
export interface CouleurPublique extends TailleProduit {
  teinte: string | null;
  photos: string[];
}

/** Une combinaison vue par l'acheteur : prix remisé, disponibilité, jamais le stock. */
export interface VariantePublique {
  id: string;
  tailleId: string | null;
  couleurId: string | null;
  prix: number;
  prixRemise: number;
  disponible: boolean;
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

  /** Rend le produit tel qu'enregistré (prix remisé compris). */
  modifier(id: string, champs: ChampsProduit): Observable<Produit> {
    return this.http
      .patch<Enveloppe<Produit>>(`${API}/merchants/produits/${encodeURIComponent(id)}`, champs)
      .pipe(map((r) => r.data));
  }

  fiche(id: string): Observable<FicheProduit> {
    return this.http
      .get<Enveloppe<FicheProduit>>(`${API}/merchants/produits/${encodeURIComponent(id)}`)
      .pipe(map((r) => r.data));
  }

  ajouterNote(produitId: string, texte: string, echeance: string): Observable<NoteProduit> {
    return this.http
      .post<Enveloppe<NoteProduit>>(`${API}/merchants/produits/${encodeURIComponent(produitId)}/notes`, { texte, echeance })
      .pipe(map((r) => r.data));
  }

  supprimerNote(produitId: string, noteId: string): Observable<unknown> {
    return this.http.delete(
      `${API}/merchants/produits/${encodeURIComponent(produitId)}/notes/${encodeURIComponent(noteId)}`,
    );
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
