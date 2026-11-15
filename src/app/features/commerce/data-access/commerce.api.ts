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

  /** Série de photos qui attend un agent ou a été refusée ; `null` sinon (`GET merchants/dossier`). */
  lirePhotosEnAttente(): Observable<PhotosEnAttente | null> {
    return this.http
      .get<Enveloppe<{ commerce: { nouvellesPhotos?: PhotosEnAttente | null } | null }>>(`${API}/merchants/dossier`)
      .pipe(map((r) => r.data.commerce?.nouvellesPhotos ?? null));
  }

  /** URL signée pour déposer un fichier sous `kyc/<userId>/…` ; la clé rendue est celle à envoyer. */
  urlDepot(filename: string, contentType: string): Observable<{ url: string; key: string }> {
    return this.http
      .post<Enveloppe<{ url: string; key: string }>>(`${API}/kyc/presigned-url`, { filename, contentType })
      .pipe(map((r) => r.data));
  }

  /** Dépôt direct sur le stockage ; le chiffrement serveur est signé dans l'URL, l'en-tête doit le redire. */
  deposer(url: string, fichier: File): Observable<unknown> {
    return this.http.put(url, fichier, {
      headers: { 'Content-Type': fichier.type, 'x-amz-server-side-encryption': 'AES256' },
    });
  }

  envoyerPhotos(cles: string[]): Observable<unknown> {
    return this.http.post(`${API}/merchants/photos/web`, { photos: cles.map((url) => ({ url })) });
  }
}

export interface PhotosEnAttente {
  id: string;
  statut: string;
  motif: string | null;
  envoyeLe: string;
}
