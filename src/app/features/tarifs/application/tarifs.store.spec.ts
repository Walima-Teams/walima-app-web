import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { TarifsAdmin } from '../data-access/tarif.model';
import { TarifsStore } from './tarifs.store';

const donnees: TarifsAdmin = {
  grille: [
    {
      cle: 'frais_x',
      libelle: 'Frais X',
      unite: 'pourcent',
      valeur: 1,
      aVenir: { id: 'h1', valeur: 2, effectifLe: '2026-12-01T00:00:00Z' },
    },
  ],
  historique: [],
};

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(TarifsStore), http: TestBed.inject(HttpTestingController) };
}

describe('TarifsStore', () => {
  it('charge la grille et expose la hausse annoncée', async () => {
    const { store, http } = monter();
    const p = store.charger();
    http.expectOne(`${API}/admin/tarifs`).flush({ statusCode: 200, message: 'ok', data: donnees });
    await p;
    expect(store.grille()[0].aVenir?.valeur).toBe(2);
  });

  it('refus du serveur (6 %) : motif gardé, grille inchangée, pas de relecture', async () => {
    const { store, http } = monter();
    const p = store.modifier('frais_x', 6);
    http
      .expectOne(`${API}/admin/tarifs/frais_x`)
      .flush({ statusCode: 400, message: 'Au-dessus du plafond.' }, { status: 400, statusText: 'Bad Request' });
    await p;
    expect(store.erreur()).toBe('Au-dessus du plafond.');
    expect(store.grille()).toEqual([]);
    http.verify();
  });

  it('annuler : appelle DELETE puis relit la grille', async () => {
    const { store, http } = monter();
    const p = store.annuler('h1');
    http.expectOne(`${API}/admin/tarifs/h1`).flush({});
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(`${API}/admin/tarifs`).flush({ statusCode: 200, message: 'ok', data: donnees });
    await p;
    expect(store.erreur()).toBeNull();
  });
});
