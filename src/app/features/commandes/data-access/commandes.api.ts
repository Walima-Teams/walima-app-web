import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { ZoneLivraison } from '../../catalogue/data-access/catalogue.api';
import { LigneCommande, ModeCommande, SuiviLivraison } from '../../commande-publique/data-access/commande.api';

/** Le marchand livre ou non, et ses zones avec leur prix (0 = offerte). */
export interface Livraison {
  active: boolean;
  zones: ZoneLivraison[];
}

/** Une commande payée vue par le marchand : il voit qui joindre et où livrer. */
export interface CommandeMarchand {
  id: string;
  reference: string;
  nomClient: string;
  telephoneClient: string;
  /** 28.20 : la commande est pour un proche ; null si le client reçoit lui-même. */
  nomDestinataire: string | null;
  telephoneDestinataire: string | null;
  lignes: LigneCommande[];
  /** Produits + frais de livraison. */
  montant: number;
  moyen: string | null;
  payeeLe: string | null;
  mode: ModeCommande;
  zoneLivraison: string | null;
  fraisLivraison: number;
  adresseLivraison: string | null;
  suivi: SuiviLivraison | null;
}

export interface PageCommandes {
  commandes: CommandeMarchand[];
  page: number;
  parPage: number;
  total: number;
}

/** Seul endroit qui connaît les routes `merchants/livraison` et `merchants/commandes` (28.24). */
@Injectable({ providedIn: 'root' })
export class CommandesApi {
  private readonly http = inject(HttpClient);

  livraison(): Observable<Livraison> {
    return this.http.get<Enveloppe<Livraison>>(`${API}/merchants/livraison`).pipe(map((r) => r.data));
  }

  changerLivraison(l: Livraison): Observable<Livraison> {
    return this.http.put<Enveloppe<Livraison>>(`${API}/merchants/livraison`, l).pipe(map((r) => r.data));
  }

  commandes(page: number): Observable<PageCommandes> {
    const params = new HttpParams().set('page', page);
    return this.http.get<Enveloppe<PageCommandes>>(`${API}/merchants/commandes`, { params }).pipe(map((r) => r.data));
  }

  avancer(id: string, suivi: 'en_livraison' | 'livree'): Observable<{ id: string; suivi: SuiviLivraison }> {
    return this.http
      .patch<Enveloppe<{ id: string; suivi: SuiviLivraison }>>(`${API}/merchants/commandes/${encodeURIComponent(id)}/suivi`, { suivi })
      .pipe(map((r) => r.data));
  }
}
