/** Types d'activité du back (`MerchantActivityType`) et leur libellé. */
export const ACTIVITES = [
  { code: 'alimentation', nom: 'Alimentation' },
  { code: 'textile', nom: 'Textile' },
  { code: 'electronique', nom: 'Électronique' },
  { code: 'pharmacie', nom: 'Pharmacie' },
  { code: 'transport', nom: 'Transport' },
  { code: 'services', nom: 'Services' },
  { code: 'ecole', nom: 'École' },
  { code: 'autre', nom: 'Autre' },
];

export function libelleActivite(code: string | null | undefined): string | null {
  return ACTIVITES.find((a) => a.code === code)?.nom ?? null;
}
