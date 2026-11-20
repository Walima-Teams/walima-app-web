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
  commerce: CommerceMarche;
}

export interface ResultatRecherche {
  page: number;
  suivante: boolean;
  produits: ProduitTrouve[];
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

  rechercher(q: string, page: number): Observable<ResultatRecherche> {
    const params = new HttpParams().set('q', q).set('page', page);
    return this.http
      .get<Enveloppe<ResultatRecherche>>(`${API}/merchants/marche/produits`, { params })
      .pipe(map((r) => r.data));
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
