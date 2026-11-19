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

export interface DemandeCommande extends ChoixLivraison {
  nom: string;
  telephone: string;
  lignes: { produitId: string; quantite: number }[];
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
