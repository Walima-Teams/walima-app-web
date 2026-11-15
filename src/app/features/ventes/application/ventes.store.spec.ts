import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { PageVentes } from '../data-access/ventes.api';
import { VentesStore, jourLocal } from './ventes.store';

const page: PageVentes = {
  ventes: [{ code: 'WP1', date: '2026-11-02T10:00:00Z', client: 'Awa D.', montant: 15000 }],
  total: 45000,
  nombre: 41,
  page: 1,
  limit: 20,
  message: null,
};

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(VentesStore), http: TestBed.inject(HttpTestingController) };
}

describe('VentesStore', () => {
  it('jourLocal : AAAA-MM-JJ sur le jour local', () => {
    expect(jourLocal(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('charge la période : total de toute la période, 3 pages pour 41 ventes', async () => {
    const { store, http } = monter();
    const p = store.charger('2026-11-01', '2026-11-15');
    const r = http.expectOne((q) => q.url === `${API}/merchants/ventes`);
    expect(r.request.params.get('du')).toBe('2026-11-01');
    expect(r.request.params.get('limit')).toBe('20');
    r.flush({ statusCode: 200, message: 'ok', data: page });
    await p;
    expect(store.donnees()?.total).toBe(45000);
    expect(store.pages()).toBe(3);
  });

  it('période inversée : refus local, aucun appel', async () => {
    const { store, http } = monter();
    await store.charger('2026-11-15', '2026-11-01');
    expect(store.erreur()).toBe('La date de début doit précéder la date de fin.');
    http.verify();
  });

  it('export : demande la période affichée, pas celle en cours de saisie', async () => {
    const { store, http } = monter();
    const c = store.charger('2026-11-01', '2026-11-15');
    http.expectOne((q) => q.url === `${API}/merchants/ventes`).flush({ statusCode: 200, message: 'ok', data: page });
    await c;
    const e = store.exporter('csv');
    const r = http.expectOne((q) => q.url === `${API}/merchants/ventes/export.csv`);
    expect(r.request.params.get('au')).toBe('2026-11-15');
    r.flush(new Blob(['x']));
    expect(await e).toBeInstanceOf(Blob);
    expect(store.nomFichier('csv')).toBe('ventes-2026-11-01-2026-11-15.csv');
  });

  it('export refusé (404) : le motif du serveur, lu dans le Blob, est gardé', async () => {
    const { store, http } = monter();
    const c = store.charger('2026-11-01', '2026-11-15');
    http.expectOne((q) => q.url === `${API}/merchants/ventes`).flush({ statusCode: 200, message: 'ok', data: page });
    await c;
    const e = store.exporter('pdf');
    http
      .expectOne((q) => q.url === `${API}/merchants/ventes/export.pdf`)
      .flush(new Blob([JSON.stringify({ message: 'Aucune vente sur cette période : rien à exporter.' })]), {
        status: 404,
        statusText: 'Not Found',
      });
    expect(await e).toBeNull();
    expect(store.erreur()).toBe('Aucune vente sur cette période : rien à exporter.');
  });
});
