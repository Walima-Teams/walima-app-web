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

/** Ce que le serveur rend au client : jamais son nom ni son téléphone. */
export interface Commande {
  id: string;
  reference: string;
  statut: StatutCommande;
  montant: number;
  lignes: LigneCommande[];
  paymentUrl: string | null;
  message: string | null;
}

export interface DemandeCommande {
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
