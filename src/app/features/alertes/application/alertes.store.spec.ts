import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { AlertesStore } from './alertes.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const alerte = { id: 'a1', type: 'plafond', titre: 'Plafond à 80 %', message: 'm', luLe: null, createdAt: '2026-11-01T10:00:00Z' };

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(AlertesStore), http: TestBed.inject(HttpTestingController) };
}

function relire(http: HttpTestingController, seuils: number[] = [80]) {
  http.expectOne(`${API}/alertes-commerce`).flush(env({ alertes: [alerte], nonLues: 1 }));
  http.expectOne(`${API}/merchants/alertes-plafond`).flush(env({ seuils, toujours: 100, max: 5 }));
}

async function charge(seuils: number[] = [80]) {
  const m = monter();
  const p = m.store.charger();
  relire(m.http, seuils);
  await p;
  return m;
}

const attendre = () => new Promise((r) => setTimeout(r));

describe('AlertesStore', () => {
  it("charge l'historique, les non lues et les seuils", async () => {
    const { store } = await charge();
    expect(store.historique().nonLues).toBe(1);
    expect(store.historique().alertes[0].id).toBe('a1');
    expect(store.seuils()?.seuils).toEqual([80]);
  });

  it('marque une alerte lue par POST :id/lue puis relit', async () => {
    const { store, http } = await charge();
    const p = store.marquerLue('a1');
    const req = http.expectOne(`${API}/alertes-commerce/a1/lue`);
    expect(req.request.method).toBe('POST');
    req.flush(env({ ok: true }));
    await attendre();
    relire(http);
    expect(await p).toBe(true);
  });

  it('tout marquer lu par POST lues', async () => {
    const { store, http } = await charge();
    const p = store.toutLire();
    http.expectOne(`${API}/alertes-commerce/lues`).flush(env({ ok: true }));
    await attendre();
    relire(http);
    expect(await p).toBe(true);
  });

  it('ajoute un seuil : liste complète triée envoyée en PUT', async () => {
    const { store, http } = await charge([80]);
    const p = store.ajouterSeuil(50);
    const req = http.expectOne(`${API}/merchants/alertes-plafond`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ seuils: [50, 80] });
    req.flush(env({}));
    await attendre();
    relire(http, [50, 80]);
    expect(await p).toBe(true);
  });

  it('refuse sans appel : hors bornes (dont 100), doublon, sixième seuil', async () => {
    const { store, http } = await charge([10, 20, 30, 40, 50]);
    expect(await store.ajouterSeuil(100)).toBe(false);
    expect(store.erreur()).toContain('100 % est toujours alerté');
    expect(await store.ajouterSeuil(0)).toBe(false);
    expect(await store.ajouterSeuil(12.5)).toBe(false);
    expect(await store.ajouterSeuil(30)).toBe(false);
    expect(store.erreur()).toBe('Le seuil de 30 % existe déjà.');
    expect(await store.ajouterSeuil(60)).toBe(false);
    expect(store.erreur()).toContain('Cinq seuils au plus');
    expect(await store.modifierSeuil(10, 20)).toBe(false);
    http.verify();
  });

  it('modifie un seuil en remplaçant l’ancien', async () => {
    const { store, http } = await charge([50, 80]);
    const p = store.modifierSeuil(80, 90);
    const req = http.expectOne(`${API}/merchants/alertes-plafond`);
    expect(req.request.body).toEqual({ seuils: [50, 90] });
    req.flush(env({}));
    await attendre();
    relire(http, [50, 90]);
    expect(await p).toBe(true);
  });

  it('supprime un seuil ; peut tout supprimer (le 100 % reste côté serveur)', async () => {
    const { store, http } = await charge([80]);
    const p = store.supprimerSeuil(80);
    const req = http.expectOne(`${API}/merchants/alertes-plafond`);
    expect(req.request.body).toEqual({ seuils: [] });
    req.flush(env({}));
    await attendre();
    relire(http, []);
    expect(await p).toBe(true);
  });

  it('refus du serveur : motif gardé, plus occupé', async () => {
    const { store, http } = await charge();
    const p = store.supprimerSeuil(80);
    http
      .expectOne(`${API}/merchants/alertes-plafond`)
      .flush({ statusCode: 400, message: 'Seuils invalides.' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBe(false);
    expect(store.erreur()).toBe('Seuils invalides.');
    expect(store.occupe()).toBe(false);
    http.verify();
  });
});
