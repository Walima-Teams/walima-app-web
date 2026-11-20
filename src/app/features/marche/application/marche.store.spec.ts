import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { HttpRequest } from '@angular/common/http';
import { BoutiqueMarche, CommerceCarte, CommerceMarche, ProduitTrouve } from '../data-access/marche.api';
import { COMMERCES_MAX, MarcheStore } from './marche.store';

const env = (data: unknown) => ({ statusCode: 201, message: 'ok', data });
const URL = `${API}/merchants/marche/paniers`;
const PRODUITS = `${API}/merchants/marche/produits`;
const BOUTIQUES = `${API}/merchants/marche/boutiques`;
const awa: CommerceCarte = { id: 'm1', nom: 'Boutique Awa', commune: null, quartier: null, livraison: null, note: 4.5, avis: 2, pro: true, certifiee: false };
const sow: CommerceCarte = { id: 'm2', nom: 'Épicerie Sow', commune: 'Kaloum', quartier: null, livraison: { zones: [{ nom: 'Kaloum', prix: 7777 }] }, note: 0, avis: 0, pro: false, certifiee: false };
const produit = (id: string, prix: number, commerce: CommerceMarche = awa): ProduitTrouve => ({
  id, nom: id, prix, remise: null, prixRemise: prix, enRupture: false, photo: null, commerce: { ...awa, ...commerce },
});
const boutique = (id: string): BoutiqueMarche => ({ ...awa, id, activite: 'textile', marche: null, couverture: null });
/** Une page de produits : `n` produits, `total` et `totalBoutiques` pour les onglets. */
const pageProduits = (page: number, ids: string[], total: number, suivante = false) =>
  env({ page, suivante, total, totalBoutiques: 3, produits: ids.map((id) => produit(id, 1000)) });
const vers = (url: string) => (r: HttpRequest<unknown>) => r.url === url;
const params = (r: HttpRequest<unknown>) => Object.fromEntries(r.params.keys().map((k) => [k, r.params.get(k)]));
const panier = { id: 'c1', reference: 'PAN_1', statut: 'en_attente', montant: 0, paymentUrl: 'https://pay/1', message: null, commandes: [] };

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const store = TestBed.inject(MarcheStore);
  // Awa : 2 pains à 2 500. Sow : 3 riz à 33 333.
  store.ajouter(produit('pain', 2500));
  store.ajouter(produit('pain', 2500));
  store.ajouter(produit('riz', 33_333, sow));
  store.ajouter(produit('riz', 33_333, sow));
  store.ajouter(produit('riz', 33_333, sow));
  return { store, http: TestBed.inject(HttpTestingController) };
}

describe('MarcheStore', () => {
  beforeEach(() => localStorage.clear());

  it('groupe par commerce ; le total compte la livraison de chaque commerce une fois', () => {
    const { store } = monter();
    expect(store.parts().map((p) => [p.commerce.id, p.lignes.length])).toEqual([['m1', 1], ['m2', 1]]);
    expect(store.nombre()).toBe(5);
    expect(store.total()).toBe(5000 + 99_999);
    store.choisir('m2', { mode: 'livraison', zone: 'Kaloum' });
    expect(store.total()).toBe(5000 + 99_999 + 7777);
    expect(store.livraisonDemandee()).toBe(true);
    // Un commerce qui ne livre pas reste en retrait, quoi qu'on choisisse.
    store.choisir('m1', { mode: 'livraison', zone: 'Kaloum' });
    expect(store.total()).toBe(5000 + 99_999 + 7777);
  });

  it('envoie une part par commerce, quantités sans prix, frais attendus, une adresse', async () => {
    const { store, http } = monter();
    store.choisir('m2', { mode: 'livraison', zone: 'Kaloum' });
    store.adresse.set(' Boulbinet ');
    const p = store.commander(' Fatou ', '622112233');
    const req = http.expectOne(URL);
    expect(req.request.body).toMatchObject({
      nom: 'Fatou',
      adresse: 'Boulbinet',
      parts: [
        { merchantId: 'm1', mode: 'retrait', lignes: [{ produitId: 'pain', quantite: 2 }] },
        { merchantId: 'm2', mode: 'livraison', zone: 'Kaloum', fraisAttendus: 7777, lignes: [{ produitId: 'riz', quantite: 3 }] },
      ],
    });
    expect(req.request.body.parts[0].lignes[0].prix).toBeUndefined();
    req.flush(env(panier));
    expect(await p).toBe('c1');
    expect(store.nombre()).toBe(0);
  });

  it('livraison sans zone : refus avant tout envoi', async () => {
    const { store, http } = monter();
    store.choisir('m2', { mode: 'livraison' });
    expect(await store.commander('Fatou', '622112233')).toBeNull();
    expect(store.erreur()).toContain('Épicerie Sow');
    http.expectNone(URL);
  });

  it('envoi perdu puis réessai : même clé ; panier changé : nouvelle clé', async () => {
    const { store, http } = monter();
    const p1 = store.commander('Fatou', '622112233');
    const r1 = http.expectOne(URL);
    const cle = r1.request.body.cleIdempotence;
    r1.error(new ProgressEvent('error'), { status: 0 });
    expect(await p1).toBeNull();
    const p2 = store.commander('Fatou', '622112233');
    const r2 = http.expectOne(URL);
    expect(r2.request.body.cleIdempotence).toBe(cle);
    r2.error(new ProgressEvent('error'), { status: 0 });
    await p2;
    store.ajouter(produit('pain', 2500));
    const p3 = store.commander('Fatou', '622112233');
    const r3 = http.expectOne(URL);
    expect(r3.request.body.cleIdempotence).not.toBe(cle);
    r3.flush(env(panier));
    await p3;
  });

  it('produit indisponible : retiré du panier ; frais changés : nouveau prix pris', async () => {
    const { store, http } = monter();
    store.choisir('m2', { mode: 'livraison', zone: 'Kaloum' });
    store.adresse.set('Boulbinet');
    const p1 = store.commander('Fatou', '622112233');
    http.expectOne(URL).flush({ code: 'PRODUIT_INDISPONIBLE', produits: ['pain'] }, { status: 400, statusText: 'Bad Request' });
    expect(await p1).toBeNull();
    expect(store.parts().map((p) => p.commerce.id)).toEqual(['m2']);

    const p2 = store.commander('Fatou', '622112233');
    http.expectOne(URL).flush({ code: 'FRAIS_CHANGES', prix: 9000, merchantId: 'm2', message: 'Le prix a changé' }, { status: 400, statusText: 'Bad Request' });
    expect(await p2).toBeNull();
    expect(store.total()).toBe(99_999 + 9000);
  });

  it('arrivée : rayons, mises en avant et nouveautés, lus une seule fois', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(MarcheStore);
    const http = TestBed.inject(HttpTestingController);
    const o = store.ouvrir();
    http.expectOne(`${API}/merchants/marche/accueil`).flush(env({ rayons: [{ code: 'textile', produits: 4 }], misesEnAvant: [boutique('b1')] }));
    const r = http.expectOne(vers(PRODUITS));
    expect(params(r.request)).toEqual({ page: '1' });
    r.flush(pageProduits(1, ['a', 'b'], 2));
    await o;
    expect(store.accueil()?.misesEnAvant.map((b) => b.id)).toEqual(['b1']);
    expect(store.totaux()).toEqual({ produits: 2, boutiques: 3 });
    expect(store.filtre()).toBe(false);
    await store.ouvrir();
    http.verify();
  });

  it('recherche « robe » : deux onglets comptés ; Voir plus ajoute ; Boutiques lu à la première ouverture', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(MarcheStore);
    const http = TestBed.inject(HttpTestingController);
    const c = store.ouvrir({ q: 'robe' });
    http.expectOne(`${API}/merchants/marche/accueil`).flush(env({ rayons: [], misesEnAvant: [] }));
    const r1 = http.expectOne(vers(PRODUITS));
    expect(params(r1.request)).toEqual({ q: 'robe', page: '1' });
    r1.flush(pageProduits(1, ['a', 'b'], 30, true));
    await c;
    expect(store.totaux()).toEqual({ produits: 30, boutiques: 3 });

    const s = store.suite();
    const r2 = http.expectOne(vers(PRODUITS));
    expect(params(r2.request)).toEqual({ q: 'robe', page: '2' });
    r2.flush(pageProduits(2, ['c'], 30));
    await s;
    expect(store.resultats().map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(store.suivante()).toBe(false);

    const o = store.changerOnglet('boutiques');
    const b1 = http.expectOne(vers(BOUTIQUES));
    expect(params(b1.request)).toEqual({ q: 'robe', page: '1' });
    b1.flush(env({ page: 1, suivante: true, total: 3, boutiques: [boutique('b1'), boutique('b2')] }));
    await o;
    await store.changerOnglet('produits');
    await store.changerOnglet('boutiques');
    http.expectNone(vers(BOUTIQUES));
    const s2 = store.suite();
    http.expectOne(vers(BOUTIQUES)).flush(env({ page: 2, suivante: false, total: 3, boutiques: [boutique('b3')] }));
    await s2;
    expect(store.boutiques().map((b) => b.id)).toEqual(['b1', 'b2', 'b3']);
  });

  it('critères changés : une réponse dépassée est jetée ; mêmes critères : rien relu ; tri seul = pas un filtre', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(MarcheStore);
    const http = TestBed.inject(HttpTestingController);
    const lente = store.ouvrir({ q: 'robe' });
    http.expectOne(`${API}/merchants/marche/accueil`).flush(env({ rayons: [], misesEnAvant: [] }));
    const ancienne = http.expectOne(vers(PRODUITS));
    const rayon = store.ouvrir({ q: 'robe', rayon: 'textile' });
    const neuve = http.expectOne(vers(PRODUITS));
    expect(params(neuve.request)).toEqual({ q: 'robe', rayon: 'textile', page: '1' });
    neuve.flush(pageProduits(1, ['neuf'], 1));
    ancienne.flush(pageProduits(1, ['vieux'], 9));
    await Promise.all([lente, rayon]);
    expect(store.resultats().map((p) => p.id)).toEqual(['neuf']);
    expect(store.totaux()?.produits).toBe(1);

    await store.ouvrir({ rayon: 'textile', q: 'robe' });
    http.expectNone(vers(PRODUITS));

    const t = store.ouvrir({ tri: 'prix_croissant' });
    http.expectOne(vers(PRODUITS)).flush(pageProduits(1, [], 0));
    await t;
    expect(store.filtre()).toBe(false);
    // L'accueil n'a été demandé qu'une fois.
    http.verify();
  });

  it('chaque filtre et le tri partent au serveur ; les boutiques ne reçoivent que lieu, rayon, livraison, recherche', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(MarcheStore);
    const http = TestBed.inject(HttpTestingController);
    const tout = {
      q: 'robe', rayon: 'textile', prixMin: 5000, prixMax: 90_000, commune: 'Kaloum', marche: 'Madina',
      taille: '38', couleur: 'Rouge', livre: true, promo: true, tri: 'prix_decroissant' as const,
    };
    const o = store.ouvrir(tout);
    http.expectOne(`${API}/merchants/marche/accueil`).flush(env({ rayons: [], misesEnAvant: [] }));
    const r = http.expectOne(vers(PRODUITS));
    expect(params(r.request)).toEqual({
      q: 'robe', rayon: 'textile', prixMin: '5000', prixMax: '90000', commune: 'Kaloum', marche: 'Madina',
      taille: '38', couleur: 'Rouge', livre: '1', promo: '1', tri: 'prix_decroissant', page: '1',
    });
    r.flush(pageProduits(1, ['a'], 1));
    await o;
    expect(store.filtre()).toBe(true);
    const b = store.changerOnglet('boutiques');
    const rb = http.expectOne(vers(BOUTIQUES));
    expect(params(rb.request)).toEqual({ q: 'robe', rayon: 'textile', commune: 'Kaloum', marche: 'Madina', livre: '1', page: '1' });
    rb.flush(env({ page: 1, suivante: false, total: 0, boutiques: [] }));
    await b;
  });

  it('première page des boutiques perdue : rouvrir l’onglet la redemande', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(MarcheStore);
    const http = TestBed.inject(HttpTestingController);
    const o = store.changerOnglet('boutiques');
    http.expectOne(vers(BOUTIQUES)).error(new ProgressEvent('error'), { status: 0 });
    await o;
    expect(store.erreur()).toBeTruthy();
    const o2 = store.changerOnglet('boutiques');
    http.expectOne(vers(BOUTIQUES)).flush(env({ page: 1, suivante: false, total: 1, boutiques: [boutique('b1')] }));
    await o2;
    expect(store.boutiques()).toHaveLength(1);
    expect(store.erreur()).toBeNull();
  });

  it('panier gardé dans le navigateur ; au plus 10 commerces', () => {
    const { store } = monter();
    const relu = JSON.parse(localStorage.getItem('walima_marche_panier')!);
    expect(relu.map((p: { commerce: { id: string } }) => p.commerce.id)).toEqual(['m1', 'm2']);
    for (let i = 3; i <= COMMERCES_MAX + 1; i++) {
      store.ajouter(produit(`x${i}`, 1000, { ...awa, id: `m${i}` }));
    }
    expect(store.parts()).toHaveLength(COMMERCES_MAX);
    expect(store.erreur()).toContain('au plus 10');
  });
});
