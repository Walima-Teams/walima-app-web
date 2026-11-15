import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { ReclamationsStore } from './reclamations.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const attendre = () => new Promise((r) => setTimeout(r));

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(ReclamationsStore), http: TestBed.inject(HttpTestingController) };
}

describe('ReclamationsStore', () => {
  it('réponse trop courte : aucun appel', async () => {
    const { store, http } = monter();
    expect(await store.repondre('r1', '  ok ')).toBe(false);
    expect(store.erreur()).toContain('cinq caractères');
    http.verify();
  });

  it('réponse : le texte part nettoyé, puis relecture de la liste', async () => {
    const { store, http } = monter();
    const p = store.repondre('r1', '  le client a bien reçu la marchandise  ');
    const req = http.expectOne(`${API}/reclamations/r1/repondre`);
    expect(req.request.body).toEqual({ reponse: 'le client a bien reçu la marchandise' });
    req.flush(env({}));
    await attendre();
    http.expectOne(`${API}/reclamations/recues`).flush(env([]));
    expect(await p).toBe(true);
    expect(store.info()).toContain('Réponse envoyée');
  });

  it('déjà répondu : le message du serveur est affiché', async () => {
    const { store, http } = monter();
    const p = store.repondre('r1', 'ma version des faits');
    http.expectOne(`${API}/reclamations/r1/repondre`).flush(
      { message: 'Tu as déjà répondu à cette réclamation.' },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(await p).toBe(false);
    expect(store.erreur()).toContain('déjà répondu');
  });
});
