import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { CatalogueStore, POIDS_PHOTO_MAX, refusPhoto } from './catalogue.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const attendre = () => new Promise((r) => setTimeout(r));
const photo = (nom: string, type = 'image/jpeg') => new File(['abc'], nom, { type });

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(CatalogueStore), http: TestBed.inject(HttpTestingController) };
}

describe('refusPhoto', () => {
  it('accepte JPEG, PNG, WebP jusqu’à 5 Mo', () => {
    expect(refusPhoto({ name: 'a.webp', type: 'image/webp', size: POIDS_PHOTO_MAX })).toBeNull();
  });

  it('refuse un autre type, un fichier trop lourd ou vide', () => {
    expect(refusPhoto({ name: 'a.gif', type: 'image/gif', size: 10 })).toContain('JPEG, PNG ou WebP');
    expect(refusPhoto({ name: 'a.png', type: 'image/png', size: POIDS_PHOTO_MAX + 1 })).toContain('5 Mo');
    expect(refusPhoto({ name: 'a.png', type: 'image/png', size: 0 })).toContain('vide');
  });
});

describe('CatalogueStore.enregistrer', () => {
  it('dépose les nouveaux fichiers puis envoie les clés dans l’ordre affiché', async () => {
    const { store, http } = monter();
    const p = store.enregistrer('p1', { nom: 'Pagne', prix: 50000 }, ['kyc/u/produits/ancienne.jpg', photo('neuve.jpg')]);
    await attendre();
    const signe = http.expectOne(`${API}/merchants/produits/photo-url`);
    expect(signe.request.body).toEqual({ contentType: 'image/jpeg', taille: 3 });
    signe.flush(env({ url: 'https://seau.example/depot', key: 'kyc/u/produits/neuve.jpg' }));
    await attendre();
    const depot = http.expectOne('https://seau.example/depot');
    expect(depot.request.method).toBe('PUT');
    expect(depot.request.headers.get('Authorization')).toBeNull();
    depot.flush(null);
    await attendre();
    const patch = http.expectOne(`${API}/merchants/produits/p1`);
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({
      nom: 'Pagne',
      prix: 50000,
      photos: ['kyc/u/produits/ancienne.jpg', 'kyc/u/produits/neuve.jpg'],
    });
    patch.flush(env({}));
    await attendre();
    http.expectOne(`${API}/merchants/produits`).flush(env([]));
    expect(await p).toBe(true);
  });

  it('crée par POST sans id', async () => {
    const { store, http } = monter();
    const p = store.enregistrer(null, { nom: 'Riz', prix: 1000 }, []);
    await attendre();
    const post = http.expectOne(`${API}/merchants/produits`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ nom: 'Riz', prix: 1000, photos: [] });
    post.flush(env({}));
    await attendre();
    http.expectOne(`${API}/merchants/produits`).flush(env([]));
    expect(await p).toBe(true);
  });

  it('refuse une photo invalide sans rien envoyer', async () => {
    const { store, http } = monter();
    expect(await store.enregistrer(null, { nom: 'Riz', prix: 1000 }, [photo('a.gif', 'image/gif')])).toBe(false);
    http.expectNone(() => true);
    expect(store.erreur()).toContain('JPEG, PNG ou WebP');
  });

  it('un dépôt refusé par le stockage n’enregistre pas le produit et le dit', async () => {
    const { store, http } = monter();
    const p = store.enregistrer(null, { nom: 'Riz', prix: 1000 }, [photo('a.png', 'image/png')]);
    await attendre();
    http.expectOne(`${API}/merchants/produits/photo-url`).flush(env({ url: 'https://seau.example/d', key: 'k' }));
    await attendre();
    http.expectOne('https://seau.example/d').flush('<Error/>', { status: 403, statusText: 'Forbidden' });
    expect(await p).toBe(false);
    http.expectNone(`${API}/merchants/produits`);
    expect(store.erreur()).toContain('« a.png » n\'a pas pu être envoyée');
  });
});

describe('CatalogueStore couverture et catalogue public (28.21c)', () => {
  it('nouvelle couverture : déposée comme une photo, puis la clé enregistrée', async () => {
    const { store, http } = monter();
    const p = store.changerCouverture(photo('couv.webp', 'image/webp'));
    await attendre();
    http.expectOne(`${API}/merchants/produits/photo-url`).flush(env({ url: 'https://seau.example/c', key: 'kyc/u/produits/c.webp' }));
    await attendre();
    http.expectOne('https://seau.example/c').flush(null);
    await attendre();
    const put = http.expectOne(`${API}/merchants/produits/couverture`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ cle: 'kyc/u/produits/c.webp' });
    put.flush(env({ cle: 'kyc/u/produits/c.webp', url: 'https://lecture/c' }));
    expect(await p).toBe(true);
    expect(store.couverture()).toEqual({ cle: 'kyc/u/produits/c.webp', url: 'https://lecture/c' });
  });

  it('retirer envoie null ; un mauvais fichier n’envoie rien', async () => {
    const { store, http } = monter();
    expect(await store.changerCouverture(photo('a.gif', 'image/gif'))).toBe(false);
    http.expectNone(() => true);
    const p = store.changerCouverture(null);
    await attendre();
    const put = http.expectOne(`${API}/merchants/produits/couverture`);
    expect(put.request.body).toEqual({ cle: null });
    put.flush(env({ cle: null, url: null }));
    expect(await p).toBe(true);
  });

  it('grille puis fiche du même commerce : le catalogue n’est lu qu’une fois', async () => {
    const { store, http } = monter();
    const c = { commerce: { id: 'm1' }, categories: [], produits: [], meilleuresVentes: [] };
    const p = store.chargerPublic('m1');
    http.expectOne(`${API}/merchants/catalogue/m1`).flush(env(c));
    await p;
    await store.chargerPublic('m1');
    http.expectNone(`${API}/merchants/catalogue/m1`);
    void store.chargerPublic('m2');
    http.expectOne(`${API}/merchants/catalogue/m2`);
  });
});

describe('CatalogueStore catégories', () => {
  it('supprimer relit les catégories et les produits', async () => {
    const { store, http } = monter();
    const p = store.supprimerCategorie('c1');
    const del = http.expectOne(`${API}/merchants/produits/categories/c1`);
    expect(del.request.method).toBe('DELETE');
    del.flush(env({ supprimee: true }));
    await attendre();
    http.expectOne(`${API}/merchants/produits/categories`).flush(env([]));
    http.expectOne(`${API}/merchants/produits`).flush(env([]));
    expect(await p).toBe(true);
  });
});
