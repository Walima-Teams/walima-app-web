export interface OrganisationResume {
  id: string;
  name: string;
}

/** Réponse de `GET /organisations/:orgId/mesures-succes`. */
export interface MesuresOrganisationReponse {
  mois: string;
  calculeLe: string;
  organisation: OrganisationResume;
  caisse: { solde: number; collecte: number; depense: number };
  recouvrement: { attendues: number; reglees: number; taux: number | null };
  membres: {
    total: number;
    aJour: number;
    enRetard: number;
    suspendus: number;
    resteADevoir: number;
  };
}
