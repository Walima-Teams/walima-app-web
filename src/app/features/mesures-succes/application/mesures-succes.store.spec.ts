import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { MesuresSuccesReponse } from '../data-access/mesures-succes.model';
import { MesuresSuccesStore } from './mesures-succes.store';

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(MesuresSuccesStore), http: TestBed.inject(HttpTestingController) };
}

function reponse(r: Partial<MesuresSuccesReponse> = {}): MesuresSuccesReponse {
  return {
    mois: '2026-10',
    calculeLe: '2026-11-01T08:30:00.000Z',
    invitesAvecDossier: { invites: 4, avecDossier: 1, pourcent: 25, cible: 25 },
    encaissementsRedepenses: { encaisse: 1000000, depense: 300000, pourcent: 30, cible: 40 },
    ...r,
  };
}

describe('MesuresSuccesStore', () => {
  it('atteint à la cible, non atteint en dessous', async () => {
    const { store, http } = monter();
    const p = store.charger('2026-10');
    const req = http.expectOne((r) => r.url === `${API}/admin/mesures-succes`);
    expect(req.request.params.get('mois')).toBe('2026-10');
    req.flush({ statusCode: 200, message: 'ok', data: reponse() });
    await p;
    expect(store.mesures().map((m) => m.atteinte)).toEqual([true, false]);
    expect(store.calculeLe()?.toISOString()).toBe('2026-11-01T08:30:00.000Z');
  });

  it('sans base de calcul : indisponible, jamais atteint', async () => {
    const { store, http } = monter();
    const p = store.charger('2026-12');
    http.expectOne((r) => r.url === `${API}/admin/mesures-succes`).flush({
      statusCode: 200,
      message: 'ok',
      data: reponse({
        invitesAvecDossier: { invites: 0, avecDossier: 0, pourcent: null, cible: 25 },
      }),
    });
    await p;
    const m = store.mesures()[0];
    expect(m.pourcent).toBeNull();
    expect(m.atteinte).toBe(false);
    expect(m.motifIndisponible).toContain('Indisponible');
  });

  it('erreur du serveur : message gardé, pas de mesure affichée', async () => {
    const { store, http } = monter();
    const p = store.charger('2026-13');
    http
      .expectOne((r) => r.url === `${API}/admin/mesures-succes`)
      .flush({ statusCode: 400, message: 'Mois attendu : AAAA-MM.' }, { status: 400, statusText: 'Bad Request' });
    await p;
    expect(store.erreur()).toContain('Mois attendu');
    expect(store.mesures()).toEqual([]);
  });
});
