import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { FideliteStore } from './fidelite.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const carte = { id: 'c1', tampons: 10, cadeau: 'un pain', minimum: 0, active: true, gardeeJusquAu: null };

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(FideliteStore), http: TestBed.inject(HttpTestingController) };
}

function relire(http: HttpTestingController, pleines: unknown[] = []) {
  http.expectOne(`${API}/merchants/fidelite`).flush(env({ carte, clients: 4, pleines: pleines.length }));
  http.expectOne(`${API}/merchants/fidelite/pleines`).flush(env(pleines));
}

describe('FideliteStore', () => {
  it('charge la carte et les cartes pleines', async () => {
    const { store, http } = monter();
    const p = store.charger();
    relire(http, [{ clientId: 'u1', nom: 'Aïssatou Diallo', telephone: '•• 42', pleineLe: '2026-11-01T00:00:00Z' }]);
    await p;
    expect(store.etat()?.carte?.cadeau).toBe('un pain');
    expect(store.pleines()[0].clientId).toBe('u1');
  });

  it('refuse sans appel un article vide ou un nombre d’achats hors bornes', async () => {
    const { store, http } = monter();
    expect(await store.enregistrer({ tampons: 10, cadeau: ' ', minimum: 0 })).toBe(false);
    expect(store.erreur()).toBe("Écris l'article offert.");
    expect(await store.enregistrer({ tampons: 2, cadeau: 'un pain', minimum: 0 })).toBe(false);
    expect(await store.enregistrer({ tampons: 21, cadeau: 'un pain', minimum: 0 })).toBe(false);
    expect(await store.enregistrer({ tampons: 10, cadeau: 'un pain', minimum: -1 })).toBe(false);
    http.verify();
  });

  it('enregistre le réglage (article rogné) puis relit tout', async () => {
    const { store, http } = monter();
    const p = store.enregistrer({ tampons: 8, cadeau: '  un pain ', minimum: 5000 });
    const req = http.expectOne(`${API}/merchants/fidelite`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ tampons: 8, cadeau: 'un pain', minimum: 5000 });
    req.flush(env(carte));
    await Promise.resolve();
    await new Promise((r) => setTimeout(r));
    relire(http);
    expect(await p).toBe(true);
  });

  it('arrête la carte par POST fidelite/arreter', async () => {
    const { store, http } = monter();
    const p = store.arreter();
    const req = http.expectOne(`${API}/merchants/fidelite/arreter`);
    expect(req.request.method).toBe('POST');
    req.flush(env({ ...carte, active: false }));
    await new Promise((r) => setTimeout(r));
    relire(http);
    expect(await p).toBe(true);
  });

  it('remise : envoie le clientId, puis relit ; refus du serveur = motif gardé', async () => {
    const { store, http } = monter();
    const p = store.remettre('u1');
    const req = http.expectOne(`${API}/merchants/fidelite/remise`);
    expect(req.request.body).toEqual({ clientId: 'u1' });
    req.flush({ statusCode: 400, message: "La carte de ce client n'est pas pleine." }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toBe("La carte de ce client n'est pas pleine.");
    expect(store.occupe()).toBe(false);
    http.verify();
  });
});
