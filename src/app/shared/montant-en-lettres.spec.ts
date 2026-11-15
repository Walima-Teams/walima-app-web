import { describe, expect, it } from 'vitest';
import { enLettres, montantEnLettres } from './montant-en-lettres';

describe('enLettres', () => {
  it.each([
    [0, 'zéro'],
    [21, 'vingt et un'],
    [71, 'soixante et onze'],
    [80, 'quatre-vingts'],
    [91, 'quatre-vingt-onze'],
    [100, 'cent'],
    [200, 'deux cents'],
    [250, 'deux cent cinquante'],
    [1000, 'mille'],
    [25000, 'vingt-cinq mille'],
    [80000, 'quatre-vingt mille'],
    [200000, 'deux cent mille'],
    [1500000, 'un million cinq cent mille'],
    [2000000, 'deux millions'],
    [200000000, 'deux cents millions'],
    [80000000, 'quatre-vingts millions'],
  ])('%i → %s', (n, attendu) => expect(enLettres(n)).toBe(attendu));

  it('refuse ce qui n\'est pas un entier positif', () => {
    expect(enLettres(1.5)).toBe('');
    expect(enLettres(-3)).toBe('');
  });

  it('ajoute l\'unité monétaire', () => {
    expect(montantEnLettres(1)).toBe('un franc guinéen');
    expect(montantEnLettres(25000)).toBe('vingt-cinq mille francs guinéens');
  });
});
