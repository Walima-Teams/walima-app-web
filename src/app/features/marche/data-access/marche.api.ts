import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { Remise, ZoneLivraison } from '../../catalogue/data-access/catalogue.api';
import { Commande, ModeCommande, StatutCommande } from '../../commande-publique/data-access/commande.api';

/** Le commerce d'un produit trouvé : de quoi le grouper dans le panier et choisir la livraison. */
export interface CommerceMarche {
  id: string;
  nom: string;
  commune: string | null;
  quartier: string | null;
  /** null = retrait seulement. */
  livraison: { zones: ZoneLivraison[] } | null;
}

/** 35.5 : le commerce tel que le marché le montre (note sur 5, badge Pro). */
export interface CommerceCarte extends CommerceMarche {
  note: number;
  avis: number;
  pro: boolean;
  certifiee: boolean;
}

/** Une boutique du héros ou de l'onglet Boutiques (35.5). */
export interface BoutiqueMarche extends CommerceCarte {
  activite: string;
  marche: string | null;
  couverture: string | null;
}

export interface ProduitTrouve {
  id: string;
  nom: string;
  prix: number;
  remise: Remise | null;
  prixRemise: number;
  /** 35.1 : présent seulement pour un produit à variantes (à choisir sur sa fiche). */
  aPartirDe?: number;
  enRupture: boolean;
  photo: string | null;
  commerce: CommerceCarte;
}

/** Ce que l'acheteur a demandé (35.6) ; les autres filtres viendront en 35.7. */
export interface CriteresMarche {
  q?: string;
  /** Rayon = type d'activité du commerce. */
  rayon?: string;
}

export interface ResultatRecherche {
  page: number;
  suivante: boolean;
  /** Nombre de produits et de boutiques pour les onglets. */
  total: number;
  totalBoutiques: number;
  produits: ProduitTrouve[];
}

export interface ResultatBoutiques {
  page: number;
  suivante: boolean;
  total: number;
  boutiques: BoutiqueMarche[];
}

export interface AccueilMarche {
  rayons: { code: string; produits: number }[];
  misesEnAvant: BoutiqueMarche[];
}

function parametres(c: CriteresMarche, page: number): HttpParams {
  let p = new HttpParams().set('page', page);
  if (c.q) p = p.set('q', c.q);
  if (c.rayon) p = p.set('rayon', c.rayon);
  return p;
}

/** La part d'un commerce ; le serveur relit prix, zone et frais. */
export interface PartDemande {
  merchantId: string;
  lignes: { produitId: string; quantite: number }[];
  mode: ModeCommande;
  zone?: string;
  fraisAttendus?: number;
}

export interface DemandePanier {
  nom: string;
  telephone: string;
  adresse?: string;
  /** 28.20 : un seul destinataire pour tout le panier. */
  nomDestinataire?: string;
  telephoneDestinataire?: string;
  parts: PartDemande[];
  cleIdempotence: string;
}

/** Le panier payé en une fois : une commande par commerce. `id` = lien de suivi. */
export interface PanierPaye {
  id: string;
  reference: string;
  statut: StatutCommande;
  montant: number;
  paymentUrl: string | null;
  message: string | null;
  commandes: (Commande & { commerce: string })[];
}

/** Seul endroit qui connaît les routes publiques `merchants/marche/…` (28.19). */
@Injectable({ providedIn: 'root' })
export class MarcheApi {
  private readonly http = inject(HttpClient);

  rechercher(c: CriteresMarche, page: number): Observable<ResultatRecherche> {
    return this.http
      .get<Enveloppe<ResultatRecherche>>(`${API}/merchants/marche/produits`, { params: parametres(c, page) })
      .pipe(map((r) => r.data));
  }

  boutiques(c: CriteresMarche, page: number): Observable<ResultatBoutiques> {
    return this.http
      .get<Enveloppe<ResultatBoutiques>>(`${API}/merchants/marche/boutiques`, { params: parametres(c, page) })
      .pipe(map((r) => r.data));
  }

  accueil(): Observable<AccueilMarche> {
    return this.http.get<Enveloppe<AccueilMarche>>(`${API}/merchants/marche/accueil`).pipe(map((r) => r.data));
  }

  commander(d: DemandePanier): Observable<PanierPaye> {
    return this.http
      .post<Enveloppe<PanierPaye>>(`${API}/merchants/marche/paniers`, d)
      .pipe(map((r) => r.data));
  }

  suivre(id: string): Observable<PanierPaye> {
    return this.http
      .get<Enveloppe<PanierPaye>>(`${API}/merchants/marche/paniers/${encodeURIComponent(id)}`)
      .pipe(map((r) => r.data));
  }
}
