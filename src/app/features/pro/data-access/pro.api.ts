import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface EtatPro {
  actif: boolean;
  expireLe: string | null;
  arretDemande: boolean;
  prochainPrelevement: string | null;
  /** GNF par mois, prix du palier. */
  prix: number;
}

export interface EtatPromotions {
  derniere: { texte: string; envoyeeLe: string; destinataires: number } | null;
  prochaineLe: string | null;
  clients: number;
}

export interface Attestation {
  reference: string;
  commerce: string;
  titulaire: string;
  palier: string;
  mois: number;
  du: string;
  au: string;
  total: number;
  nombre: number;
  emiseLe: string;
}

/** Seul endroit qui connaît les routes Pro (`merchants/pro*`, `subscribe-pro`) ; le PIN part dans le corps. */
@Injectable({ providedIn: 'root' })
export class ProApi {
  private readonly http = inject(HttpClient);

  etat(): Observable<EtatPro> {
    return this.http.get<Enveloppe<EtatPro>>(`${API}/merchants/pro`).pipe(map((r) => r.data));
  }

  souscrire(pin: string): Observable<{ message: string; expiresAt: string; fee: number }> {
    return this.http
      .post<Enveloppe<{ message: string; expiresAt: string; fee: number }>>(`${API}/merchants/subscribe-pro`, { pin })
      .pipe(map((r) => r.data));
  }

  arreter(pin: string): Observable<{ finLe: string }> {
    return this.http
      .post<Enveloppe<{ finLe: string }>>(`${API}/merchants/pro/arreter`, { pin })
      .pipe(map((r) => r.data));
  }

  promotions(): Observable<EtatPromotions> {
    return this.http.get<Enveloppe<EtatPromotions>>(`${API}/merchants/pro/promotions`).pipe(map((r) => r.data));
  }

  envoyerPromotion(texte: string): Observable<{ destinataires: number; prochaineLe: string }> {
    return this.http
      .post<Enveloppe<{ destinataires: number; prochaineLe: string }>>(`${API}/merchants/pro/promotions`, { texte })
      .pipe(map((r) => r.data));
  }

  attestation(mois: number): Observable<Attestation> {
    return this.http.post<Enveloppe<Attestation>>(`${API}/merchants/pro/attestation`, { mois }).pipe(map((r) => r.data));
  }
}
