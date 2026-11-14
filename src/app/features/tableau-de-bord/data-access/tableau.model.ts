export interface StatsPlateforme {
  totalUsers: number;
  activeUsers: number;
  pendingKycUsers: number;
  totalTransactions: number;
  totalGroups: number;
  totalSavingsPlans: number;
}

export interface RapportNuit {
  id: string;
  le: string;
  comptesEnEcart: number;
  ecartTotal: number;
  ecartSequestre: number | null;
  ok: boolean;
}

export interface ATraiter {
  compteurs: Record<string, number>;
  rapportNuit?: RapportNuit | null;
}
