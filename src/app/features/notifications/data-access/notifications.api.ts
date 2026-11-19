import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';
import { TypeAlerte } from '../../alertes/data-access/alertes.api';

/** Canaux que le serveur sait envoyer (30.11). WhatsApp viendra en 30.13 : pas de colonne avant. */
export type Canal = 'email' | 'sms';

export interface CanalRegle {
  canal: Canal;
  coordonnee: string;
  verifiee: boolean;
  alertes: TypeAlerte[];
}

/** Seul endroit qui connaît `alertes-commerce/canaux*`. */
@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly http = inject(HttpClient);

  lister(): Observable<CanalRegle[]> {
    return this.http.get<Enveloppe<CanalRegle[]>>(`${API}/alertes-commerce/canaux`).pipe(map((r) => r.data));
  }

  /** Saisit la coordonnée : le serveur envoie un code dessus. */
  definir(canal: Canal, coordonnee: string): Observable<unknown> {
    return this.http.put(`${API}/alertes-commerce/canaux/${canal}`, { coordonnee });
  }

  verifier(canal: Canal, code: string): Observable<unknown> {
    return this.http.post(`${API}/alertes-commerce/canaux/${canal}/verifier`, { code });
  }

  /** Liste complète des alertes envoyées sur ce canal. */
  regler(canal: Canal, alertes: TypeAlerte[]): Observable<unknown> {
    return this.http.put(`${API}/alertes-commerce/canaux/${canal}/alertes`, { alertes });
  }

  couper(canal: Canal): Observable<unknown> {
    return this.http.delete(`${API}/alertes-commerce/canaux/${canal}`);
  }
}
