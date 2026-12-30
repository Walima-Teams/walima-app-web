import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

export type NiveauAssociation = 'aucun' | 'de_fait' | 'declaree';

export interface PieceAssociation {
  type: string;
  libelle: string;
  statut: 'absent' | 'en_attente' | 'valide' | 'refuse' | 'expire';
  motif?: string | null;
  expireLe?: string | null;
  /** L'envoi qui doit remplacer la pièce validée. */
  remplacement?: { statut: string; motif: string | null } | null;
}

/** Réponse de `GET organisations/:orgId/dossier` (bureau seulement). */
export interface DossierAssociation {
  niveau: NiveauAssociation;
  manques: string[];
  pvARenouveler: boolean;
  sortiesOuvertes: boolean;
  finDeGrace: string | null;
  plafond: { mensuel: number; utilise: number; reste: number };
  pieces: PieceAssociation[];
  peutEnvoyer: boolean;
  bureau: { nom: string; role: string; identiteVerifiee: boolean }[];
}

export interface EnvoiPieceAssociation {
  type: string;
  recto: string;
  verso?: string;
}

/** Une pièce de la file des agents (`GET admin/marchands/pieces`). */
export interface PieceAValider {
  id: string;
  libelle: string;
  fullName: string | null;
  phoneNumber: string | null;
  envoyeLe: string;
  association: { id: string; nom: string; bureau: { nom: string; role: string }[] } | null;
  recto: string | null;
  verso: string | null;
}

export interface AssociationDeclaree {
  id: string;
  nom: string;
  plafond: number;
  utilise: number;
}

export const ROLES_DU_BUREAU: Record<string, string> = {
  president: 'Président(e)',
  treasurer: 'Trésorier(ère)',
  secretary: 'Secrétaire',
};

/** Seul endroit qui connaît les routes du dossier d'association, côté bureau et côté agent. */
@Injectable({ providedIn: 'root' })
export class AssociationApi {
  private readonly http = inject(HttpClient);

  dossier(orgId: string): Observable<DossierAssociation> {
    return this.http
      .get<Enveloppe<DossierAssociation>>(`${API}/organisations/${orgId}/dossier`)
      .pipe(map((r) => r.data));
  }

  envoyerPiece(orgId: string, piece: EnvoiPieceAssociation): Observable<unknown> {
    return this.http.post(`${API}/organisations/${orgId}/dossier/pieces`, piece);
  }

  /** La file rend aussi les pièces des commerces, traitées dans l'application mobile. */
  piecesAValider(): Observable<PieceAValider[]> {
    return this.http
      .get<Enveloppe<PieceAValider[]>>(`${API}/admin/marchands/pieces`)
      .pipe(map((r) => r.data.filter((p) => p.association)));
  }

  trancher(
    pieceId: string,
    decision: { decision: 'valider' | 'refuser'; motif?: string; expireLe?: string },
  ): Observable<unknown> {
    return this.http.patch(`${API}/admin/marchands/pieces/${pieceId}`, decision);
  }

  declarees(): Observable<AssociationDeclaree[]> {
    return this.http
      .get<Enveloppe<AssociationDeclaree[]>>(`${API}/admin/associations`)
      .pipe(map((r) => r.data));
  }

  accorderPlafond(orgId: string, plafond: number, motif: string): Observable<unknown> {
    return this.http.patch(`${API}/admin/associations/${orgId}/plafond`, { plafond, motif });
  }
}
