import { describe, expect, it } from 'vitest';
import { estPageCommerce, filtrerGroupes } from './espace-coque';

describe('menu Mon commerce (30.17)', () => {
  it('reconnaît les pages du commerce, sous-pages, requête et ancre comprises', () => {
    expect(estPageCommerce('/espace/commerce')).toBe(true);
    expect(estPageCommerce('/espace/catalogue/12?onglet=stats')).toBe(true);
    expect(estPageCommerce('/espace/ventes#export')).toBe(true);
  });

  it('ne confond pas un préfixe de chemin avec une page du commerce', () => {
    expect(estPageCommerce('/espace')).toBe(false);
    expect(estPageCommerce('/espace/solde')).toBe(false);
    expect(estPageCommerce('/espace/profil')).toBe(false); // commence par « /espace/pro »
    expect(estPageCommerce('/espace/commerces')).toBe(false);
  });

  it('filtre sans tenir compte des accents ni de la casse et retire les groupes vides', () => {
    const r = filtrerGroupes('  RECLAM ');
    expect(r.map((g) => g.titre)).toEqual(['Clients']);
    expect(r[0].entrees.map((e) => e.libelle)).toEqual(['Réclamations']);
  });

  it('rend tous les groupes quand la recherche est vide et aucun quand rien ne correspond', () => {
    expect(filtrerGroupes('').map((g) => g.entrees.length)).toEqual([4, 4, 3]);
    expect(filtrerGroupes('zzz')).toEqual([]);
  });

  it('suit l’ordre du PRD (35.8) : Notifications fusionnée dans Alertes', () => {
    expect(filtrerGroupes('').map((g) => [g.titre, g.entrees.map((e) => e.libelle)])).toEqual([
      ['Vente', ['Mon commerce', 'Mon catalogue', 'Commandes', 'Mes ventes']],
      ['Clients', ['Fichier clients', 'Avis', 'Réclamations', 'Fidélité']],
      ['Compte', ['Mon dossier', 'Pro', 'Alertes']],
    ]);
  });
});
