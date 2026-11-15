import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export type TypeAlerte = 'reclamation' | 'piece' | 'pro' | 'plafond';

export interface Alerte {
  id: string;
  type: TypeAlerte;
  titre: string;
  message: string;
  luLe: string | null;
  createdAt: string;
}

export interface HistoriqueAlertes {
  alertes: Alerte[];
  nonLues: number;
}

export interface SeuilsPlafond {
  /** Pourcentages réglés par le marchand (le 100 % n'y figure pas). */
  seuils: number[];
  toujours: number;
  max: number;
}

/** Seul endroit qui connaît `alertes-commerce*` et `merchants/alertes-plafond`. */
@Injectable({ providedIn: 'root' })
export class AlertesApi {
  private readonly http = inject(HttpClient);

  lister(): Observable<HistoriqueAlertes> {
    return this.http.get<Enveloppe<HistoriqueAlertes>>(`${API}/alertes-commerce`).pipe(map((r) => r.data));
  }

  marquerLue(id: string): Observable<unknown> {
    return this.http.post(`${API}/alertes-commerce/${encodeURIComponent(id)}/lue`, {});
  }

  toutLire(): Observable<unknown> {
    return this.http.post(`${API}/alertes-commerce/lues`, {});
  }

  seuils(): Observable<SeuilsPlafond> {
    return this.http.get<Enveloppe<SeuilsPlafond>>(`${API}/merchants/alertes-plafond`).pipe(map((r) => r.data));
  }

  enregistrerSeuils(seuils: number[]): Observable<unknown> {
    return this.http.put(`${API}/merchants/alertes-plafond`, { seuils });
  }
}
