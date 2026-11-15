import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { ProStore } from './pro.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const inactif = { actif: false, expireLe: null, arretDemande: false, prochainPrelevement: null, prix: 50000 };

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(ProStore), http: TestBed.inject(HttpTestingController) };
}

const attendre = () => new Promise((r) => setTimeout(r));

describe('ProStore', () => {
  it('sans PIN à 4 chiffres : aucun appel, ni abonnement ni arrêt', async () => {
    const { store, http } = monter();
    expect(await store.souscrire('')).toBe(false);
    expect(await store.souscrire('12a4')).toBe(false);
    expect(await store.arreter('123')).toBe(false);
    expect(store.erreur()).toBe('Saisis ton code PIN à 4 chiffres.');
    http.verify();
  });

  it('abonnement : le PIN part dans le corps, puis relecture', async () => {
    const { store, http } = monter();
    const p = store.souscrire('1234');
    const req = http.expectOne(`${API}/merchants/subscribe-pro`);
    expect(req.request.body).toEqual({ pin: '1234' });
    req.flush(env({ message: 'Pro activé.', expiresAt: '2026-12-15T00:00:00Z', fee: 50000 }));
    await attendre();
    http.expectOne(`${API}/merchants/pro`).flush(env({ ...inactif, actif: true, expireLe: '2026-12-15T00:00:00Z' }));
    await attendre();
    http.expectOne(`${API}/merchants/pro/promotions`).flush(env({ derniere: null, prochaineLe: null, clients: 3 }));
    expect(await p).toBe(true);
    expect(store.etat()?.actif).toBe(true);
    expect(store.info()).toContain('premier mois');
  });

  it('solde insuffisant : le message dit quoi faire', async () => {
    const { store, http } = monter();
    const p = store.souscrire('1234');
    http
      .expectOne(`${API}/merchants/subscribe-pro`)
      .flush({ statusCode: 400, message: 'Solde insuffisant : Pro coûte 50 000 GNF par mois.' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toContain('Recharge ton portefeuille');
    http.verify();
  });

  it('PIN refusé par le serveur : motif gardé, rien ne change', async () => {
    const { store, http } = monter();
    const p = store.arreter('0000');
    const req = http.expectOne(`${API}/merchants/pro/arreter`);
    expect(req.request.body).toEqual({ pin: '0000' });
    req.flush({ statusCode: 400, message: 'PIN incorrect.' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toBe('PIN incorrect.');
    http.verify();
  });

  it('promotion trop courte : refusée sans appel', async () => {
    const { store, http } = monter();
    expect(await store.envoyerPromotion(' abc ')).toBe(false);
    http.verify();
  });

  it('attestation : refuse une période hors 1 à 12, sinon garde le résultat', async () => {
    const { store, http } = monter();
    expect(await store.demanderAttestation(13)).toBe(false);
    http.verify();
    const p = store.demanderAttestation(3);
    const req = http.expectOne(`${API}/merchants/pro/attestation`);
    expect(req.request.body).toEqual({ mois: 3 });
    req.flush(env({ reference: 'WP-ABC', commerce: 'Boutique', titulaire: 'A B', palier: 'P1', mois: 3, du: '2026-08-15', au: '2026-11-15', total: 900000, nombre: 12, emiseLe: '2026-11-15' }));
    await attendre();
    http.expectOne(`${API}/merchants/pro`).flush(env(inactif));
    expect(await p).toBe(true);
    expect(store.attestation()?.reference).toBe('WP-ABC');
  });
});
