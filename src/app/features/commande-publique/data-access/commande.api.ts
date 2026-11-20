import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export type StatutCommande = 'en_attente' | 'payee' | 'echouee' | 'annulee';

export interface LigneCommande {
  produitId: string;
  nom: string;
  prix: number;
  quantite: number;
  /** 35.4 : la combinaison choisie et son libellé figé (« Taille 38 · Rouge »). */
  varianteId?: string;
  variante?: string;
}

export type ModeCommande = 'retrait' | 'livraison';
/** 28.24 : avancé par le marchand seulement, jamais en arrière. */
export type SuiviLivraison = 'a_livrer' | 'en_livraison' | 'livree';

/** Ce que le serveur rend au client : jamais son nom, son téléphone ni son adresse. */
export interface Commande {
  id: string;
  reference: string;
  statut: StatutCommande;
  /** Produits + frais de livraison : la somme débitée. */
  montant: number;
  lignes: LigneCommande[];
  paymentUrl: string | null;
  message: string | null;
  mode: ModeCommande;
  zoneLivraison: string | null;
  fraisLivraison: number;
  suivi: SuiviLivraison | null;
}

/** Le choix du client ; le prix de la zone est relu par le serveur. */
export interface ChoixLivraison {
  mode: ModeCommande;
  zone?: string;
  adresse?: string;
  /** Prix de la zone affiché : s'il a changé, le serveur refuse (FRAIS_CHANGES) sans rien débiter. */
  fraisAttendus?: number;
}

/** 28.20 : la personne qui reçoit la commande, si ce n'est pas le client. */
export interface Destinataire {
  nom: string;
  telephone: string;
}

/** Les champs envoyés au serveur : rien si la commande n'est pas pour un proche. */
export function champsDestinataire(d: Destinataire | null): { nomDestinataire?: string; telephoneDestinataire?: string } {
  return d ? { nomDestinataire: d.nom.trim(), telephoneDestinataire: d.telephone.trim() } : {};
}

export interface DemandeCommande extends ChoixLivraison {
  nomDestinataire?: string;
  telephoneDestinataire?: string;
  nom: string;
  telephone: string;
  lignes: { produitId: string; quantite: number; varianteId?: string }[];
  cleIdempotence: string;
}

/** Seul endroit qui connaît les routes publiques `merchants/catalogue/…/commandes`. */
@Injectable({ providedIn: 'root' })
export class CommandeApi {
  private readonly http = inject(HttpClient);

  commander(merchantId: string, d: DemandeCommande): Observable<Commande> {
    return this.http
      .post<Enveloppe<Commande>>(`${API}/merchants/catalogue/${encodeURIComponent(merchantId)}/commandes`, d)
      .pipe(map((r) => r.data));
  }

  suivre(id: string): Observable<Commande> {
    return this.http
      .get<Enveloppe<Commande>>(`${API}/merchants/catalogue/commandes/${encodeURIComponent(id)}`)
      .pipe(map((r) => r.data));
  }
}
