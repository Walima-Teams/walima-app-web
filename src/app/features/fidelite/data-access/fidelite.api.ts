import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface CarteFidelite {
  id: string;
  tampons: number;
  cadeau: string;
  /** GNF ; 0 = un tampon par achat, quel que soit le montant. */
  minimum: number;
  active: boolean;
  gardeeJusquAu: string | null;
}

export interface MaCarte {
  carte: CarteFidelite | null;
  clients: number;
  pleines: number;
}

export interface ClientCartePleine {
  clientId: string;
  nom: string;
  telephone: string | null;
  pleineLe: string;
}

export interface ReglageCarte {
  tampons: number;
  cadeau: string;
  minimum: number;
}

/** Seul endroit qui connaît `merchants/fidelite*` : le back lit toujours le commerce du jeton. */
@Injectable({ providedIn: 'root' })
export class FideliteApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<MaCarte> {
    return this.http.get<Enveloppe<MaCarte>>(`${API}/merchants/fidelite`).pipe(map((r) => r.data));
  }

  enregistrer(reglage: ReglageCarte): Observable<CarteFidelite> {
    return this.http.put<Enveloppe<CarteFidelite>>(`${API}/merchants/fidelite`, reglage).pipe(map((r) => r.data));
  }

  arreter(): Observable<CarteFidelite> {
    return this.http.post<Enveloppe<CarteFidelite>>(`${API}/merchants/fidelite/arreter`, {}).pipe(map((r) => r.data));
  }

  pleines(): Observable<ClientCartePleine[]> {
    return this.http
      .get<Enveloppe<ClientCartePleine[]>>(`${API}/merchants/fidelite/pleines`)
      .pipe(map((r) => r.data));
  }

  remettre(clientId: string): Observable<unknown> {
    return this.http.post(`${API}/merchants/fidelite/remise`, { clientId });
  }
}
