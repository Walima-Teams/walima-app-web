export type UniteTarif = 'pourcent' | 'gnf';

export interface HausseAnnoncee {
  id: string;
  valeur: number;
  effectifLe: string;
}

export interface LigneGrille {
  cle: string;
  libelle: string;
  unite: UniteTarif;
  valeur: number;
  aVenir: HausseAnnoncee | null;
}

export interface LigneHistorique {
  id: string;
  cle: string;
  valeur: number;
  effectifLe: string;
  auteurNom: string | null;
  annuleLe: string | null;
  createdAt: string;
}

export interface TarifsAdmin {
  grille: LigneGrille[];
  historique: LigneHistorique[];
}
