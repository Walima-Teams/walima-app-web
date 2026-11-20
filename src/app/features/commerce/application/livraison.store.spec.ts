import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { LivraisonStore, refusLivraison } from './livraison.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(LivraisonStore), http: TestBed.inject(HttpTestingController) };
}

describe('refusLivraison', () => {
  it.each([
    [{ active: true, zones: [] }, 'au moins une zone'],
    [{ active: false, zones: [{ nom: '  ', prix: 0 }] }, 'a un nom'],
    [{ active: true, zones: [{ nom: 'Kaloum', prix: 0 }, { nom: ' kaloum ', prix: 5 }] }, 'en double'],
    [{ active: true, zones: [{ nom: 'Matam', prix: 2.5 }] }, 'nombre entier'],
    [{ active: true, zones: [{ nom: 'Matam', prix: -1 }] }, 'nombre entier'],
    [{ active: true, zones: [{ nom: 'Matam', prix: 1_000_001 }] }, 'nombre entier'],
  ])('refuse %j', (l, motif) => {
    expect(refusLivraison(l)).toContain(motif);
  });

  it('accepte la livraison coupée sans zone et une zone offerte', () => {
    expect(refusLivraison({ active: false, zones: [] })).toBeNull();
    expect(refusLivraison({ active: true, zones: [{ nom: 'Ratoma', prix: 0 }] })).toBeNull();
  });
});

describe('LivraisonStore', () => {
  it('charge la livraison seule (aucune lecture des commandes)', async () => {
    const { store, http } = monter();
    const p = store.charger();
    http.expectOne(`${API}/merchants/livraison`).flush(env({ active: true, zones: [{ nom: 'Kaloum', prix: 10000 }] }));
    await p;
    http.verify();
    expect(store.livraison()?.zones[0].nom).toBe('Kaloum');
  });

  it('enregistre les zones nettoyées ; un refus local n’envoie rien', async () => {
    const { store, http } = monter();
    expect(await store.enregistrer(true, [])).toBe(false);
    http.expectNone(`${API}/merchants/livraison`);
    expect(store.erreur()).toContain('au moins une zone');

    const p = store.enregistrer(true, [{ nom: '  Ratoma   Kipé ', prix: 5000 }]);
    const req = http.expectOne(`${API}/merchants/livraison`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ active: true, zones: [{ nom: 'Ratoma Kipé', prix: 5000 }] });
    req.flush(env(req.request.body));
    expect(await p).toBe(true);
    expect(store.livraison()?.zones[0].nom).toBe('Ratoma Kipé');
  });
});
