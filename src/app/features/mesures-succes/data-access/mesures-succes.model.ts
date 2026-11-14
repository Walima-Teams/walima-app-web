/** Réponse de `GET /admin/mesures-succes?mois=AAAA-MM` (tableau-admin.service.ts). */
export interface MesuresSuccesReponse {
  mois: string;
  /** Instant du calcul, fixé par le serveur. */
  calculeLe: string;
  invitesAvecDossier: { invites: number; avecDossier: number; pourcent: number | null; cible: number };
  encaissementsRedepenses: { encaisse: number; depense: number; pourcent: number | null; cible: number };
}

/** Une mesure prête à afficher. `pourcent` null = indisponible (aucune base de calcul). */
export interface Mesure {
  cle: string;
  libelle: string;
  detail: string;
  pourcent: number | null;
  cible: number;
  atteinte: boolean;
  /** Pourquoi la mesure est indisponible (jamais un chiffre à la place). */
  motifIndisponible: string;
}

export interface MesuresDuMois {
  mois: string;
  /** Instant du calcul, donné par le serveur. */
  calculeLe: Date;
  mesures: Mesure[];
}
