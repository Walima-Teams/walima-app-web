import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { TableauStore } from './tableau.store';

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(TableauStore), http: TestBed.inject(HttpTestingController) };
}

const enveloppe = (data: unknown) => ({ statusCode: 200, message: 'ok', data });

describe('TableauStore', () => {
  it('calcule la part des actifs, les files triées et le total à traiter', async () => {
    const { store, http } = monter();
    const p = store.charger();
    http.expectOne(`${API}/admin/stats`).flush(
      enveloppe({
        totalUsers: 8,
        activeUsers: 2,
        pendingKycUsers: 1,
        totalTransactions: 0,
        totalGroups: 0,
        totalSavingsPlans: 0,
      }),
    );
    http.expectOne(`${API}/admin/a-traiter`).flush(
      enveloppe({ compteurs: { kyc: 2, alertes: 4, inconnu: 0 }, rapportNuit: null }),
    );
    await p;
    expect(store.partActifs()).toBe(25);
    expect(store.files().map((f) => [f.cle, f.nombre, f.part])).toEqual([
      ['alertes', 4, 100],
      ['kyc', 2, 50],
      ['inconnu', 0, 0],
    ]);
    expect(store.files()[0].libelle).toBe('Alertes ouvertes');
    expect(store.totalATraiter()).toBe(6);
    expect(store.groupes().map((g) => [g.titre, g.total])).toEqual([
      ['Vérifications', 2],
      ['Risques et paiements', 4],
      ['Autres', 0],
    ]);
  });

  it('sans utilisateur, la part des actifs vaut 0 (pas de division par zéro)', () => {
    const { store } = monter();
    expect(store.partActifs()).toBe(0);
  });

  it('erreur serveur : le motif est gardé', async () => {
    const { store, http } = monter();
    const p = store.charger();
    http
      .expectOne(`${API}/admin/stats`)
      .flush({ message: 'Accès refusé.' }, { status: 403, statusText: 'Forbidden' });
    http.expectOne(`${API}/admin/a-traiter`).flush(enveloppe({ compteurs: {} }));
    await p;
    expect(store.erreur()).toBe('Accès refusé.');
  });
});
