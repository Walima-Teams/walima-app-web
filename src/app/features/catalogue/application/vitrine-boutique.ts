import { CataloguePublic, CouleurPublique, ProduitPublic, Remise, VariantePublique } from '../data-access/catalogue.api';

/** Logique de la page publique (28.21c), sans Angular : filtres, tri, pages, pastilles. */

export type Tri = 'recents' | 'prix-croissant' | 'prix-decroissant' | 'nom';

export const TRIS: { valeur: Tri; nom: string }[] = [
  { valeur: 'recents', nom: 'Les plus récents' },
  { valeur: 'prix-croissant', nom: 'Prix croissant' },
  { valeur: 'prix-decroissant', nom: 'Prix décroissant' },
  { valeur: 'nom', nom: 'Nom (A à Z)' },
];

export const PAR_PAGE = [9, 18, 36];

export interface Filtres {
  /** `null` = toutes les catégories. */
  categorieId: string | null;
  prixMin: number | null;
  prixMax: number | null;
}

/** Un produit créé il y a moins de 14 jours porte la pastille NOUVEAU. */
export const JOURS_NOUVEAU = 14;

export function estNouveau(creeLe: string, maintenant = Date.now()): boolean {
  const t = Date.parse(creeLe);
  return Number.isFinite(t) && maintenant - t < JOURS_NOUVEAU * 86_400_000;
}

/** Libellé court de la remise : « -15 % » ou « -500 GNF ». */
export function libelleRemise(r: Remise): string {
  return r.type === 'pourcentage' ? `-${r.valeur} %` : `-${r.valeur.toLocaleString('fr-FR').replace(/[  ]/g, ' ')} GNF`;
}

/**
 * Prix affiché en grand (cartes, filtres, tris) : le prix payé (remisé), ou
 * pour un produit à variantes le plus petit disponible (« à partir de », 35.3).
 */
export function prixAffiche(p: { prixRemise: number; aPartirDe?: number }): number {
  return p.aPartirDe ?? p.prixRemise;
}

/** 35.3 : un produit à tailles ou couleurs se choisit sur sa fiche. */
export function aDesVariantes(p: ProduitPublic): boolean {
  return !!(p.tailles?.length || p.couleurs?.length);
}

/** La combinaison d'une taille et d'une couleur (null = le produit n'a pas cet axe). */
export function varianteDe(p: ProduitPublic, tailleId: string | null, couleurId: string | null): VariantePublique | null {
  return p.variantes?.find((v) => v.tailleId === tailleId && v.couleurId === couleurId) ?? null;
}

/** Les couleurs proposées à l'acheteur : les désactivées sont gardées par le marchand, pas montrées. */
export function couleursVisibles(p: ProduitPublic): CouleurPublique[] {
  return (p.couleurs ?? []).filter((c) => c.active);
}

/** US-13 : la première couleur qui a une combinaison disponible, sinon la première montrée. */
export function couleurDeDepart(p: ProduitPublic): string | null {
  const visibles = couleursVisibles(p);
  return (visibles.find((c) => p.variantes?.some((v) => v.couleurId === c.id && v.disponible)) ?? visibles[0])?.id ?? null;
}

/** US-15 : une taille se choisit si sa combinaison avec la couleur est disponible. */
export function tailleChoisissable(p: ProduitPublic, tailleId: string, couleurId: string | null): boolean {
  return !!varianteDe(p, tailleId, couleurId)?.disponible;
}

/** Libellé de la combinaison, comme le serveur le fige sur la commande : « Taille 38 · Rouge ». */
export function libelleVariante(p: ProduitPublic, v: VariantePublique): string {
  const t = p.tailles?.find((x) => x.id === v.tailleId);
  const c = p.couleurs?.find((x) => x.id === v.couleurId);
  return [t && `Taille ${t.nom}`, c?.nom].filter(Boolean).join(' · ');
}

export function filtrer(produits: ProduitPublic[], f: Filtres): ProduitPublic[] {
  return produits.filter(
    (p) =>
      (f.categorieId === null || p.categorieId === f.categorieId) &&
      (f.prixMin === null || prixAffiche(p) >= f.prixMin) &&
      (f.prixMax === null || prixAffiche(p) <= f.prixMax),
  );
}

export function trier(produits: ProduitPublic[], tri: Tri): ProduitPublic[] {
  const copie = [...produits];
  switch (tri) {
    case 'prix-croissant':
      return copie.sort((a, b) => prixAffiche(a) - prixAffiche(b));
    case 'prix-decroissant':
      return copie.sort((a, b) => prixAffiche(b) - prixAffiche(a));
    case 'nom':
      return copie.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
    default:
      return copie.sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe));
  }
}

/** Page `n` (à partir de 1, ramenée dans les bornes) et nombre de pages (au moins 1). */
export function paginer<T>(liste: T[], parPage: number, n: number): { elements: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(liste.length / parPage));
  const page = Math.min(Math.max(1, Math.floor(n) || 1), pages);
  return { elements: liste.slice((page - 1) * parPage, page * parPage), page, pages };
}

/** Prix saisi par le client : entier positif, sinon pas de borne. */
export function lirePrix(texte: string): number | null {
  const n = Number(texte.replace(/\s/g, ''));
  return texte.trim() && Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

/** Les meilleures ventes encore au catalogue, dans l'ordre rendu par le serveur. */
export function meilleuresVentes(c: CataloguePublic): ProduitPublic[] {
  return c.meilleuresVentes
    .map((id) => c.produits.find((p) => p.id === id))
    .filter((p): p is ProduitPublic => !!p);
}

/** Jusqu'à `n` autres produits de la même catégorie (aucun si le produit n'en a pas). */
export function similaires(produits: ProduitPublic[], p: ProduitPublic, n = 4): ProduitPublic[] {
  if (!p.categorieId) return [];
  return produits.filter((x) => x.id !== p.id && x.categorieId === p.categorieId).slice(0, n);
}

/** « Marché Madina, Matam, Hamdallaye » : seulement ce que le marchand a renseigné. */
export function lieu(c: CataloguePublic['commerce']): string | null {
  return [c.marche, c.quartier, c.commune].filter((x) => x?.trim()).join(', ') || null;
}
