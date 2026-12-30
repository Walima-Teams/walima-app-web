import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { MesuresOrganisationStore } from './mesures-organisation.store';

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(MesuresOrganisationStore), http: TestBed.inject(HttpTestingController) };
}

describe('MesuresOrganisationStore', () => {
  it('charge les organisations de l\'utilisateur', async () => {
    const { store, http } = monter();
    const p = store.chargerOrganisations();
    http
      .expectOne(`${API}/organisations`)
      .flush({ statusCode: 200, message: 'ok', data: [{ id: 'o1', name: 'Asso', niveau: 'de_fait', balance: 5 }] });
    await p;
    expect(store.organisations()).toEqual([{ id: 'o1', name: 'Asso', niveau: 'de_fait' }]);
  });

  it('lit les mesures de l\'organisation choisie, pour le mois demandé', async () => {
    const { store, http } = monter();
    const p = store.charger('o1', '2026-10');
    const req = http.expectOne((r) => r.url === `${API}/organisations/o1/mesures-succes`);
    expect(req.request.params.get('mois')).toBe('2026-10');
    req.flush({
      statusCode: 200,
      message: 'ok',
      data: {
        mois: '2026-10',
        calculeLe: '2026-11-01T08:30:00.000Z',
        organisation: { id: 'o1', name: 'Asso' },
        caisse: { solde: 5000, collecte: 3000, depense: 1000 },
        recouvrement: { attendues: 4, reglees: 3, taux: 75 },
        membres: { total: 4, aJour: 3, enRetard: 1, suspendus: 0, resteADevoir: 200 },
      },
    });
    await p;
    expect(store.mesures()?.caisse.solde).toBe(5000);
    expect(store.calculeLe()?.toISOString()).toBe('2026-11-01T08:30:00.000Z');
  });

  it('refus du serveur (pas du bureau) : message gardé, aucune mesure', async () => {
    const { store, http } = monter();
    const p = store.charger('o2', '2026-10');
    http
      .expectOne((r) => r.url === `${API}/organisations/o2/mesures-succes`)
      .flush(
        { statusCode: 403, message: "Réservé au bureau de l'organisation." },
        { status: 403, statusText: 'Forbidden' },
      );
    await p;
    expect(store.erreur()).toContain('bureau');
    expect(store.mesures()).toBeNull();
  });
});
