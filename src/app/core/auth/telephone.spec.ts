import { describe, expect, it } from 'vitest';
import { chiffresNationaux, grouperTelephone, identifiantNormalise, normaliserTelephone } from './telephone';

describe('numéro guinéen', () => {
  it('les trois façons de taper un numéro donnent le même identifiant', () => {
    for (const s of ['622 11 22 33', '622112233', '+224622112233', '+224 622 11 22 33', '00224622112233', '224622112233']) {
      expect(normaliserTelephone(s)).toBe('+224622112233');
    }
  });

  it('8 ou 10 chiffres sont refusés', () => {
    expect(normaliserTelephone('62211223')).toBeNull();
    expect(normaliserTelephone('6221122334')).toBeNull();
    expect(normaliserTelephone('+2246221122334')).toBeNull();
    expect(normaliserTelephone('')).toBeNull();
  });

  it('9 chiffres d\'un préfixe non attribué (règle du serveur) sont refusés', () => {
    for (const s of ['640252532', '672112233', '690112233', '122112233']) {
      expect(normaliserTelephone(s)).toBeNull();
    }
    for (const s of ['602112233', '610112233', '630112233', '655112233', '664112233']) {
      expect(normaliserTelephone(s)).toBe('+224' + s);
    }
  });

  it('un numéro national qui commence par 224 garde ses chiffres', () => {
    expect(chiffresNationaux('224112233')).toBe('224112233');
  });

  it('groupe les chiffres en 6XX XX XX XX pendant la frappe', () => {
    expect(grouperTelephone('')).toBe('');
    expect(grouperTelephone('62')).toBe('62');
    expect(grouperTelephone('6221')).toBe('622 1');
    expect(grouperTelephone('622112233')).toBe('622 11 22 33');
  });

  it('connexion : un e-mail passe tel quel, un numéro est normalisé ou refusé', () => {
    expect(identifiantNormalise('  awa@exemple.gn ')).toBe('awa@exemple.gn');
    expect(identifiantNormalise('622 11 22 33')).toBe('+224622112233');
    expect(identifiantNormalise('622 11 22 3')).toBeNull();
  });
});
