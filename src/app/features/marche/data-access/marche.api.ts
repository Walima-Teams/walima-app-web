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

/** Tris du serveur (`TRIS` de `marche.ts`, 35.5). */
export const TRIS = ['pertinence', 'nouveautes', 'prix_croissant', 'prix_decroissant'] as const;
export type TriMarche = (typeof TRIS)[number];
/** « Afficher » (35.6e) : liste fermée du serveur (`PAR_PAGES`) ; 24 par défaut. */
export const PAR_PAGES = [12, 24, 48] as const;
export type ParPage = (typeof PAR_PAGES)[number];
export const PAR_PAGE_DEFAUT: ParPage = 24;
/** Le serveur refuse une page au-delà (`RechercheProduitsDto.page`). */
export const PAGES_MAX = 50;

/** Ce que l'acheteur a demandé (35.6, filtres et tri 35.7). Mêmes noms que dans l'adresse et chez le serveur. */
export interface CriteresMarche {
  q?: string;
  /** Rayon = type d'activité du commerce. */
  rayon?: string;
  prixMin?: number;
  prixMax?: number;
  commune?: string;
  marche?: string;
  taille?: string;
  couleur?: string;
  /** « Livre chez moi » : le commerce a la livraison active. */
  livre?: boolean;
  promo?: boolean;
  tri?: TriMarche;
  /** 35.6e : pages numérotées ; absent = 1. */
  page?: number;
  /** Absent = `PAR_PAGE_DEFAUT`. */
  parPage?: ParPage;
}

/** Ce que la liste des boutiques accepte (`FiltresBoutiquesDto`) ; le serveur refuse tout autre champ. */
const CHAMPS_BOUTIQUES = ['q', 'rayon', 'commune', 'marche', 'livre'] as const;
/** Bornes du serveur (`RechercheProduitsDto`) : au-delà, il refuserait la demande. */
const PRIX_MAX = 1_000_000_000;
const LONGUEURS = { q: 60, commune: 100, marche: 100, taille: 30, couleur: 30 } as const;

/** Les critères dans un ordre fixe : sert à l'adresse ET à comparer deux demandes. */
export function adresseDe(c: CriteresMarche): Record<string, string> {
  const a: Record<string, string> = {};
  for (const k of ['q', 'rayon', 'prixMin', 'prixMax', 'commune', 'marche', 'taille', 'couleur', 'tri'] as const) {
    const v = c[k];
    if (v != null && v !== '') a[k] = String(v);
  }
  if (c.livre) a['livre'] = '1';
  if (c.promo) a['promo'] = '1';
  // Les valeurs par défaut restent hors de l'adresse : « page 1 » et « rien » sont la même demande.
  if (c.parPage && c.parPage !== PAR_PAGE_DEFAUT) a['parPage'] = String(c.parPage);
  if (c.page && c.page > 1) a['page'] = String(c.page);
  return a;
}

/**
 * Lien partagé ou modifié à la main : on ne garde que ce que le serveur
 * accepte (sinon toute la liste tomberait en erreur).
 */
export function criteresDeAdresse(p: { get(k: string): string | null }, rayons: readonly string[]): CriteresMarche {
  const c: CriteresMarche = {};
  for (const k of Object.keys(LONGUEURS) as (keyof typeof LONGUEURS)[]) {
    const v = p.get(k)?.trim().replace(/\s+/g, ' ');
    if (v && v.length <= LONGUEURS[k] && (k !== 'q' || v.length >= 2)) c[k] = v;
  }
  const rayon = p.get('rayon');
  if (rayon && rayons.includes(rayon)) c.rayon = rayon;
  for (const k of ['prixMin', 'prixMax'] as const) {
    const v = p.get(k);
    if (v && /^\d{1,10}$/.test(v) && Number(v) <= PRIX_MAX) c[k] = Number(v);
  }
  if (p.get('livre') === '1') c.livre = true;
  if (p.get('promo') === '1') c.promo = true;
  const tri = p.get('tri') as TriMarche | null;
  if (tri && TRIS.includes(tri)) c.tri = tri;
  const parPage = Number(p.get('parPage'));
  if (PAR_PAGES.includes(parPage as ParPage) && parPage !== PAR_PAGE_DEFAUT) c.parPage = parPage as ParPage;
  const page = p.get('page');
  if (page && /^\d{1,2}$/.test(page) && +page > 1 && +page <= PAGES_MAX) c.page = +page;
  return c;
}

/** Ce qui vaut aussi pour les boutiques : le lieu, le rayon, la livraison, la recherche. */
export function lieuDe(c: CriteresMarche): CriteresMarche {
  return Object.fromEntries(CHAMPS_BOUTIQUES.filter((k) => c[k] != null).map((k) => [k, c[k]]));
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
  /** 35.6e : boutiques visibles au marché (héros). */
  boutiques: number;
  rayons: { code: string; produits: number }[];
  misesEnAvant: BoutiqueMarche[];
}

function parametres(c: CriteresMarche, page: number): HttpParams {
  return new HttpParams({ fromObject: { ...adresseDe(c), page } });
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

  /** La page demandée et le nombre par page viennent des critères (35.6e). */
  rechercher(c: CriteresMarche): Observable<ResultatRecherche> {
    return this.http
      .get<Enveloppe<ResultatRecherche>>(`${API}/merchants/marche/produits`, { params: parametres(c, c.page ?? 1) })
      .pipe(map((r) => r.data));
  }

  boutiques(c: CriteresMarche, page: number): Observable<ResultatBoutiques> {
    return this.http
      .get<Enveloppe<ResultatBoutiques>>(`${API}/merchants/marche/boutiques`, { params: parametres(lieuDe(c), page) })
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
