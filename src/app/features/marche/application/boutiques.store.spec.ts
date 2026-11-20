import { HttpRequest, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { BoutiqueMarche, adresseDe, criteresDeAdresse } from '../data-access/marche.api';
import { BoutiquesStore } from './boutiques.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const BOUTIQUES = `${API}/merchants/marche/boutiques`;
const vers = (r: HttpRequest<unknown>) => r.url === BOUTIQUES;
const params = (r: HttpRequest<unknown>) => Object.fromEntries(r.params.keys().map((k) => [k, r.params.get(k)]));
const boutique = (id: string): BoutiqueMarche => ({
  id, nom: id, commune: null, quartier: null, livraison: null, note: 0, avis: 0, pro: false, certifiee: false,
  activite: 'textile', marche: null, couverture: null,
});

describe('adresse du marché', () => {
  it('aller-retour : les critères écrits dans l’adresse se relisent à l’identique', () => {
    const c = {
      q: 'robe', rayon: 'textile', prixMin: 0, prixMax: 90_000, commune: 'Kaloum', marche: 'Madina',
      taille: '38', couleur: 'Rouge', livre: true, promo: true, tri: 'prix_croissant' as const,
      page: 3, parPage: 48 as const,
    };
    expect(criteresDeAdresse(convertToParamMap(adresseDe(c)), ['textile'])).toEqual(c);
    expect(adresseDe({})).toEqual({});
    // 35.6e : page 1 et 24 par page sont les valeurs par défaut, hors de l'adresse.
    expect(adresseDe({ page: 1, parPage: 24 })).toEqual({});
  });

  it('lien modifié à la main : ce que le serveur refuserait est écarté', () => {
    const p = convertToParamMap({
      q: 'r', rayon: 'inconnu', prixMin: '-5', prixMax: '2000000000', commune: '  Ratoma   Kipé ',
      taille: 'x'.repeat(31), livre: 'true', promo: '0', tri: 'au_hasard',
      page: '51', parPage: '13',
    });
    expect(criteresDeAdresse(convertToParamMap({ page: '0', parPage: '1000' }), [])).toEqual({});
    expect(criteresDeAdresse(convertToParamMap({ page: '2x' }), [])).toEqual({});
    expect(criteresDeAdresse(p, ['textile'])).toEqual({ commune: 'Ratoma Kipé' });
  });
});

describe('BoutiquesStore', () => {
  function monter() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), BoutiquesStore] });
    return { store: TestBed.inject(BoutiquesStore), http: TestBed.inject(HttpTestingController) };
  }

  it('filtres de lieu envoyés ; Voir plus ajoute ; mêmes critères : rien relu', async () => {
    const { store, http } = monter();
    const o = store.ouvrir({ commune: 'Kaloum', livre: true });
    const r1 = http.expectOne(vers);
    expect(params(r1.request)).toEqual({ commune: 'Kaloum', livre: '1', page: '1' });
    r1.flush(env({ page: 1, suivante: true, total: 3, boutiques: [boutique('b1'), boutique('b2')] }));
    await o;
    const s = store.suite();
    const r2 = http.expectOne(vers);
    expect(params(r2.request)).toEqual({ commune: 'Kaloum', livre: '1', page: '2' });
    r2.flush(env({ page: 2, suivante: false, total: 3, boutiques: [boutique('b3')] }));
    await s;
    expect(store.boutiques().map((b) => b.id)).toEqual(['b1', 'b2', 'b3']);
    await store.ouvrir({ livre: true, commune: 'Kaloum' });
    await store.suite();
    http.verify();
  });

  it('une réponse d’une demande d’avant est jetée ; une erreur est montrée', async () => {
    const { store, http } = monter();
    const lente = store.ouvrir({ commune: 'Kaloum' });
    const ancienne = http.expectOne(vers);
    const neuve = store.ouvrir({ marche: 'Madina' });
    const r = http.expectOne(vers);
    expect(params(r.request)).toEqual({ marche: 'Madina', page: '1' });
    r.flush(env({ page: 1, suivante: false, total: 1, boutiques: [boutique('neuve')] }));
    ancienne.flush(env({ page: 1, suivante: false, total: 9, boutiques: [boutique('vieille')] }));
    await Promise.all([lente, neuve]);
    expect(store.boutiques().map((b) => b.id)).toEqual(['neuve']);
    expect(store.total()).toBe(1);
    expect(store.chargement()).toBe(false);

    const e = store.ouvrir({});
    http.expectOne(vers).error(new ProgressEvent('error'), { status: 0 });
    await e;
    expect(store.erreur()).toBeTruthy();
    expect(store.chargement()).toBe(false);
  });
});
