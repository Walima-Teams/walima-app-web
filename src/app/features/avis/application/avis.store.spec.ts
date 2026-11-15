import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { AvisStore } from './avis.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const liste = { reviews: [], total: 0, averageRating: null };
const attendre = () => new Promise((r) => setTimeout(r));

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(AvisStore), http: TestBed.inject(HttpTestingController) };
}

describe('AvisStore', () => {
  it('lecture : le profil donne l’identifiant du commerce', async () => {
    const { store, http } = monter();
    const p = store.charger();
    http.expectOne(`${API}/merchants/profile`).flush(env({ id: 'm1' }));
    await attendre();
    http.expectOne(`${API}/merchants/m1/reviews?limit=50`).flush(env(liste));
    await p;
    expect(store.avis()).toEqual(liste);
  });

  it('réponse vide : aucun appel', async () => {
    const { store, http } = monter();
    expect(await store.repondre('a1', '   ')).toBe(false);
    http.verify();
  });

  it('réponse : le texte part nettoyé, puis relecture', async () => {
    const { store, http } = monter();
    const p = store.repondre('a1', '  merci !  ');
    const req = http.expectOne(`${API}/merchants/reviews/a1/reponse`);
    expect(req.request.body).toEqual({ reponse: 'merci !' });
    req.flush(env({}));
    await attendre();
    http.expectOne(`${API}/merchants/profile`).flush(env({ id: 'm1' }));
    await attendre();
    http.expectOne(`${API}/merchants/m1/reviews?limit=50`).flush(env(liste));
    expect(await p).toBe(true);
    expect(store.info()).toBe('Réponse publiée.');
  });
});
