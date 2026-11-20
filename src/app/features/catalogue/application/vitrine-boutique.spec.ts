import { describe, expect, it } from 'vitest';
import { CataloguePublic, ProduitPublic } from '../data-access/catalogue.api';
import {
  couleurDeDepart,
  estNouveau,
  filtrer,
  libelleVariante,
  prixAffiche,
  tailleChoisissable,
  varianteDe,
  libelleRemise,
  lieu,
  lirePrix,
  meilleuresVentes,
  paginer,
  similaires,
  trier,
} from './vitrine-boutique';

const p = (id: string, nom: string, prix: number, categorieId: string | null, creeLe: string): ProduitPublic => ({
  id,
  nom,
  prix,
  prixRemise: prix,
  remise: null,
  enRupture: false,
  categorieId,
  creeLe,
  description: null,
  photos: [],
});

const riz = p('1', 'Riz', 150000, 'k1', '2026-11-01T00:00:00Z');
const sucre = p('2', 'sucre', 20000, 'k1', '2026-11-18T00:00:00Z');
const pagne = p('3', 'Pagne', 90000, 'k2', '2026-10-01T00:00:00Z');
const savon = p('4', 'Éponge', 5000, null, '2026-11-10T00:00:00Z');
const tous = [riz, sucre, pagne, savon];

describe('vitrine de la boutique (28.21c)', () => {
  it('filtre par catégorie et fourchette de prix (bornes comprises)', () => {
    expect(filtrer(tous, { categorieId: 'k1', prixMin: null, prixMax: null })).toEqual([riz, sucre]);
    expect(filtrer(tous, { categorieId: null, prixMin: 20000, prixMax: 90000 })).toEqual([sucre, pagne]);
    expect(filtrer(tous, { categorieId: 'k2', prixMin: 100000, prixMax: null })).toEqual([]);
  });

  it('trie sans modifier la liste reçue ; nom sans tenir compte des accents ni de la casse', () => {
    expect(trier(tous, 'prix-croissant').map((x) => x.id)).toEqual(['4', '2', '3', '1']);
    expect(trier(tous, 'prix-decroissant').map((x) => x.id)).toEqual(['1', '3', '2', '4']);
    expect(trier(tous, 'nom').map((x) => x.nom)).toEqual(['Éponge', 'Pagne', 'Riz', 'sucre']);
    expect(trier(tous, 'recents').map((x) => x.id)).toEqual(['2', '4', '1', '3']);
    expect(tous.map((x) => x.id)).toEqual(['1', '2', '3', '4']);
  });

  it('remise (28.22b) : filtre et tri sur le prix payé ; libellé court', () => {
    // Riz à 150 000 remisé à 10 000 : passe sous le sucre.
    const rizRemise = { ...riz, prixRemise: 10000, remise: { type: 'montant' as const, valeur: 140000 } };
    expect(trier([rizRemise, sucre], 'prix-croissant').map((x) => x.id)).toEqual(['1', '2']);
    expect(filtrer([rizRemise, sucre], { categorieId: null, prixMin: null, prixMax: 15000 })).toEqual([rizRemise]);
    expect(libelleRemise({ type: 'pourcentage', valeur: 15 })).toBe('-15 %');
    expect(libelleRemise({ type: 'montant', valeur: 140000 })).toBe('-140 000 GNF');
  });

  it('pages : bornées, au moins une', () => {
    expect(paginer(tous, 3, 2)).toEqual({ elements: [savon], page: 2, pages: 2 });
    expect(paginer(tous, 3, 9).page).toBe(2);
    expect(paginer(tous, 3, 0).page).toBe(1);
    expect(paginer([], 9, 1)).toEqual({ elements: [], page: 1, pages: 1 });
  });

  it('NOUVEAU : moins de 14 jours ; date illisible = non', () => {
    const maintenant = Date.parse('2026-11-19T00:00:00Z');
    expect(estNouveau(sucre.creeLe, maintenant)).toBe(true);
    expect(estNouveau('2026-11-05T00:00:01Z', maintenant)).toBe(true);
    expect(estNouveau('2026-11-05T00:00:00Z', maintenant)).toBe(false);
    expect(estNouveau('n’importe quoi', maintenant)).toBe(false);
  });

  it('prix saisi : entier positif ou pas de borne', () => {
    expect(lirePrix('20 000')).toBe(20000);
    expect(lirePrix('')).toBeNull();
    expect(lirePrix('-5')).toBeNull();
    expect(lirePrix('abc')).toBeNull();
  });

  it('meilleures ventes encore au catalogue, similaires de la même catégorie, lieu renseigné', () => {
    const c = {
      commerce: { marche: 'Marché Madina', quartier: ' ', commune: 'Matam' },
      produits: tous,
      meilleuresVentes: ['3', 'retire', '1'],
    } as unknown as CataloguePublic;
    expect(meilleuresVentes(c)).toEqual([pagne, riz]);
    expect(similaires(tous, riz)).toEqual([sucre]);
    expect(similaires(tous, savon)).toEqual([]);
    expect(lieu(c.commerce)).toBe('Marché Madina, Matam');
    expect(lieu({ ...c.commerce, marche: null, commune: null })).toBeNull();
  });

  it('35.3 : couleur de départ disponible, tailles épuisées, libellé, « à partir de »', () => {
    const robe: ProduitPublic = {
      ...p('r', 'Robe', 100000, null, '2026-01-01'),
      aPartirDe: 90000,
      tailles: [
        { id: 't38', nom: '38', active: true },
        { id: 't40', nom: '40', active: true },
      ],
      couleurs: [
        { id: 'noir', nom: 'Noir', teinte: '#000000', active: false, photos: [] },
        { id: 'rouge', nom: 'Rouge', teinte: '#c0392b', active: true, photos: [] },
        { id: 'wax', nom: 'Wax', teinte: null, active: true, photos: ['https://img/wax.jpg'] },
      ],
      variantes: [
        { id: 'a', tailleId: 't38', couleurId: 'rouge', prix: 100000, prixRemise: 100000, disponible: false },
        { id: 'b', tailleId: 't40', couleurId: 'rouge', prix: 100000, prixRemise: 100000, disponible: false },
        { id: 'c', tailleId: 't38', couleurId: 'wax', prix: 90000, prixRemise: 90000, disponible: true },
        { id: 'd', tailleId: 't40', couleurId: 'wax', prix: 95000, prixRemise: 95000, disponible: false },
      ],
    };
    // Rouge n'a plus rien : on ouvre sur Wax ; Noir (désactivé) n'est jamais proposé.
    expect(couleurDeDepart(robe)).toBe('wax');
    expect(tailleChoisissable(robe, 't38', 'wax')).toBe(true);
    expect(tailleChoisissable(robe, 't40', 'wax')).toBe(false);
    expect(varianteDe(robe, 't38', 'wax')?.prixRemise).toBe(90000);
    expect(libelleVariante(robe, varianteDe(robe, 't38', 'wax')!)).toBe('Taille 38 · Wax');
    expect(prixAffiche(robe)).toBe(90000);
    // Filtre et tri sur le prix affiché (« à partir de »).
    const pain = p('x', 'Pain', 95000, null, '2026-01-01');
    expect(trier([pain, robe], 'prix-croissant').map((x) => x.id)).toEqual(['r', 'x']);
    expect(filtrer([pain, robe], { categorieId: null, prixMin: null, prixMax: 92000 })).toEqual([robe]);
  });
});
