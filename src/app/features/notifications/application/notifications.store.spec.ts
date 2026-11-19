import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { NotificationsStore } from './notifications.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const URL = `${API}/alertes-commerce/canaux`;
const emailOk = { canal: 'email', coordonnee: 'a@b.co', verifiee: true, alertes: ['reclamation', 'plafond'] };
const smsAttente = { canal: 'sms', coordonnee: '+224620000000', verifiee: false, alertes: ['reclamation', 'piece', 'pro', 'plafond'] };

async function charge(canaux: unknown[] = [emailOk, smsAttente]) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const store = TestBed.inject(NotificationsStore);
  const http = TestBed.inject(HttpTestingController);
  const p = store.charger();
  http.expectOne(URL).flush(env(canaux));
  await p;
  return { store, http };
}

const attendre = () => new Promise((r) => setTimeout(r));

describe('NotificationsStore', () => {
  it('une colonne par canal du serveur, jamais WhatsApp', async () => {
    const { store } = await charge([emailOk]);
    expect(store.parCanal().map((c) => c.canal)).toEqual(['email', 'sms']);
    expect(store.parCanal()[1].regle).toBeNull();
  });

  it('saisit la coordonnée par PUT puis relit', async () => {
    const { store, http } = await charge([]);
    const p = store.definir('sms', ' +224620000000 ');
    const req = http.expectOne(`${URL}/sms`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ coordonnee: '+224620000000' });
    req.flush(env({ canal: 'sms', coordonnee: '+224620000000', verifiee: false }));
    await attendre();
    http.expectOne(URL).flush(env([smsAttente]));
    expect(await p).toBe(true);
    expect(store.parCanal()[1].regle?.verifiee).toBe(false);
  });

  it('refuse un code qui n’a pas 6 chiffres sans appeler le serveur', async () => {
    const { store, http } = await charge();
    expect(await store.verifier('sms', '12a')).toBe(false);
    expect(store.erreur()).toContain('6 chiffres');
    http.expectNone(`${URL}/sms/verifier`);
  });

  it('confirme le code par POST verifier', async () => {
    const { store, http } = await charge();
    const p = store.verifier('sms', '123456');
    const req = http.expectOne(`${URL}/sms/verifier`);
    expect(req.request.body).toEqual({ code: '123456' });
    req.flush(env({ ...smsAttente, verifiee: true }));
    await attendre();
    http.expectOne(URL).flush(env([emailOk, { ...smsAttente, verifiee: true }]));
    expect(await p).toBe(true);
  });

  it('cocher envoie la liste complète dans l’ordre du serveur', async () => {
    const { store, http } = await charge();
    void store.basculer('email', 'piece');
    expect(http.expectOne(`${URL}/email/alertes`).request.body).toEqual({ alertes: ['reclamation', 'piece', 'plafond'] });
  });

  it('décocher retire l’alerte', async () => {
    const { store, http } = await charge();
    void store.basculer('email', 'reclamation');
    expect(http.expectOne(`${URL}/email/alertes`).request.body).toEqual({ alertes: ['plafond'] });
  });

  it('refuse la grille d’un canal non confirmé', async () => {
    const { store, http } = await charge();
    expect(await store.basculer('sms', 'pro')).toBe(false);
    http.expectNone(`${URL}/sms/alertes`);
    expect(store.erreur()).toContain('confirmez');
  });

  it('montre le motif du serveur (code incorrect)', async () => {
    const { store, http } = await charge();
    const p = store.verifier('sms', '000000');
    http.expectOne(`${URL}/sms/verifier`).flush({ message: 'Code incorrect.' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toContain('Code incorrect');
  });

  it('coupe un canal par DELETE', async () => {
    const { store, http } = await charge();
    void store.couper('email');
    expect(http.expectOne(`${URL}/email`).request.method).toBe('DELETE');
  });
});
