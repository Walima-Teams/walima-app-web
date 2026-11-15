import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export interface ProfilCommerce {
  id: string;
  status: string;
  businessName: string;
  activityType: string;
  marketName?: string | null;
  commune?: string | null;
  quartier?: string | null;
  standNumber?: string | null;
  mobileMoneyNumber: string;
  photoUrl?: string | null;
  metadata?: { description?: string; horaires?: string } | null;
}

export type ChampsCommerce = Partial<
  Pick<
    ProfilCommerce,
    'businessName' | 'activityType' | 'marketName' | 'commune' | 'quartier' | 'standNumber' | 'mobileMoneyNumber'
  > & { description: string; horaires: string }
>;

/** Seul endroit qui connaît `GET/PUT merchants/profile` pour cet écran : le back lit toujours le commerce du jeton. */
@Injectable({ providedIn: 'root' })
export class CommerceApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<ProfilCommerce> {
    return this.http.get<Enveloppe<ProfilCommerce>>(`${API}/merchants/profile`).pipe(map((r) => r.data));
  }

  modifier(champs: ChampsCommerce): Observable<ProfilCommerce> {
    return this.http
      .put<Enveloppe<ProfilCommerce>>(`${API}/merchants/profile`, champs)
      .pipe(map((r) => r.data));
  }
}
