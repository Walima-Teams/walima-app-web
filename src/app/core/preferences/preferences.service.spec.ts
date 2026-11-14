import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAR_DEFAUT, PreferencesService, assainir } from './preferences.service';

describe('preferences', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('retombe sur les valeurs par défaut quand le stockage est altéré', () => {
    expect(assainir({ menu: 'nimporte', accent: 42, animations: 'oui' })).toEqual(PAR_DEFAUT);
    expect(assainir(null)).toEqual(PAR_DEFAUT);
  });

  it('garde un choix valide et le relit au prochain chargement', () => {
    TestBed.inject(PreferencesService).modifier({ menu: 'repliee', theme: 'sombre' });
    TestBed.resetTestingModule();
    const relu = TestBed.inject(PreferencesService).prefs();
    expect(relu.menu).toBe('repliee');
    expect(relu.theme).toBe('sombre');
  });

  it('applique puis retire les réglages de la page', () => {
    const s = TestBed.inject(PreferencesService);
    s.modifier({ theme: 'sombre', accent: 'vert', texte: 'grand' });
    s.appliquer();
    expect(document.documentElement.dataset['theme']).toBe('sombre');
    expect(document.documentElement.style.getPropertyValue('--bleu')).toBe('#0f766e');
    s.retirer();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
    expect(document.documentElement.style.getPropertyValue('--bleu')).toBe('');
  });
});
