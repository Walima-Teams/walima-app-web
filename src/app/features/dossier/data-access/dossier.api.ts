import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export type EtatElement = 'valide' | 'en_attente' | 'a_corriger' | 'refuse' | 'a_fournir' | 'expire';

export interface ElementDossier {
  code: string;
  libelle: string;
  etat: EtatElement;
  motif?: string | null;
}

export interface PalierDossier {
  code: string;
  libelle: string;
  pour: string;
  pieces: string[];
  plafondMensuel: number | null;
  plafondParPaiement: number | null;
  ouvert: boolean;
}

export interface PieceEntreprise {
  type: string;
  libelle: string;
  statut: 'absent' | 'en_attente' | 'valide' | 'refuse' | 'expire' | 'remplace';
  expireLe: string | null;
  motif: string | null;
}

export interface CommerceDossier {
  status: string;
  palier: string;
  palierDemande: string | null;
  motifStatut: string | null;
  aCorriger: string[];
  piecesExpirees: { type: string; libelle: string; expireLe: string }[];
}

/** Réponse de `GET merchants/dossier` (seuls les champs affichés sont typés). */
export interface Dossier {
  paliers: PalierDossier[];
  commerce: CommerceDossier | null;
  pieces: ElementDossier[];
  piecesEntreprise: PieceEntreprise[];
}

export interface NouvellePiece {
  type: string;
  numero?: string;
  delivreLe?: string;
  recto: string;
  verso?: string;
}

/** Seul endroit qui connaît les routes du dossier (`merchants/dossier*`, `palier`, `contestation`). */
@Injectable({ providedIn: 'root' })
export class DossierApi {
  private readonly http = inject(HttpClient);

  lire(): Observable<Dossier> {
    return this.http.get<Enveloppe<Dossier>>(`${API}/merchants/dossier`).pipe(map((r) => r.data));
  }

  envoyerPiece(piece: NouvellePiece): Observable<unknown> {
    return this.http.post(`${API}/merchants/dossier/pieces`, piece);
  }

  demanderPalier(palier: string): Observable<unknown> {
    return this.http.post(`${API}/merchants/palier`, { palier });
  }

  contester(texte: string): Observable<unknown> {
    return this.http.post(`${API}/merchants/contestation`, { texte });
  }
}
