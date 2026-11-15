import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { DossierStore } from './dossier.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const dossier = { paliers: [], commerce: null, pieces: [], piecesEntreprise: [] };
const attendre = () => new Promise((r) => setTimeout(r));

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(DossierStore), http: TestBed.inject(HttpTestingController) };
}

describe('DossierStore', () => {
  it('contestation sans texte : aucun appel', async () => {
    const { store, http } = monter();
    expect(await store.contester('   ')).toBe(false);
    expect(store.erreur()).toBe('Explique pourquoi tu contestes la suspension.');
    http.verify();
  });

  it('contestation : le texte part nettoyé, puis relecture du dossier', async () => {
    const { store, http } = monter();
    const p = store.contester('  erreur de ma part  ');
    const req = http.expectOne(`${API}/merchants/contestation`);
    expect(req.request.body).toEqual({ texte: 'erreur de ma part' });
    req.flush(env({}));
    await attendre();
    http.expectOne(`${API}/merchants/dossier`).flush(env(dossier));
    expect(await p).toBe(true);
    expect(store.info()).toContain('Contestation envoyée');
  });

  it('palier : la demande part avec le code, le refus du serveur est affiché', async () => {
    const { store, http } = monter();
    const p = store.demanderPalier('enregistre');
    const req = http.expectOne(`${API}/merchants/palier`);
    expect(req.request.body).toEqual({ palier: 'enregistre' });
    req.flush({ message: 'Pour le palier « Commerce enregistré », il manque : RCCM.' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toContain('il manque : RCCM');
  });

  it('pièce : dépôt signé du recto et du verso, puis envoi des clés', async () => {
    const { store, http } = monter();
    const recto = new File(['a'], 'recto.png', { type: 'image/png' });
    const verso = new File(['b'], 'verso.png', { type: 'image/png' });
    const p = store.envoyerPiece({ type: 'rccm', numero: 'RC1', delivreLe: '2026-11-01' }, recto, verso);
    for (const cle of ['kyc/u/recto', 'kyc/u/verso']) {
      await attendre();
      http.expectOne(`${API}/kyc/presigned-url`).flush(env({ url: `https://s3.test/${cle}`, key: cle }));
      await attendre();
      http.expectOne(`https://s3.test/${cle}`).flush(null);
    }
    await attendre();
    const req = http.expectOne(`${API}/merchants/dossier/pieces`);
    expect(req.request.body).toEqual({
      type: 'rccm',
      numero: 'RC1',
      delivreLe: '2026-11-01',
      recto: 'kyc/u/recto',
      verso: 'kyc/u/verso',
    });
    req.flush({});
    await attendre();
    http.expectOne(`${API}/merchants/dossier`).flush(env(dossier));
    expect(await p).toBe(true);
  });
});
