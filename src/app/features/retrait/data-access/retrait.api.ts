import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface Possibilites {
  ouvert: boolean;
  canaux: { code: string; nom: string }[];
  montantMinimal: number;
  numeroParDefaut: string | null;
  raisonFermeture: string | null;
  resteDuMois: { plafond: number | null; utilise: number; reste: number | null } | null;
}

export interface DemandeRetrait {
  montant: number;
  canal: string;
  numero: string;
}

export interface VerificationRetrait {
  titulaire: string | null;
  montant: number;
  nomCanal: string;
  numero: string;
  frais: number;
  debite: number;
}

/** Seul endroit qui connaît les routes `payments/retrait…` de l'espace. */
@Injectable({ providedIn: 'root' })
export class RetraitApi {
  private readonly http = inject(HttpClient);

  possibilites(): Observable<Possibilites> {
    return this.http
      .get<Enveloppe<Possibilites>>(`${API}/payments/retrait/possibilites`)
      .pipe(map((r) => r.data));
  }

  verifier(d: DemandeRetrait): Observable<VerificationRetrait> {
    return this.http
      .post<Enveloppe<VerificationRetrait>>(`${API}/payments/retrait/verifier`, d)
      .pipe(map((r) => r.data));
  }

  retirer(d: DemandeRetrait, pin: string, cleIdempotence: string): Observable<unknown> {
    return this.http
      .post<Enveloppe<unknown>>(`${API}/payments/retrait`, { ...d, pin, cleIdempotence })
      .pipe(map((r) => r.data));
  }
}
