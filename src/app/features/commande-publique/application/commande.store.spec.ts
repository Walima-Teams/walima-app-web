import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { CatalogueStore } from '../../catalogue/application/catalogue.store';
import { CommandeStore } from './commande.store';

const env = (data: unknown) => ({ statusCode: 201, message: 'ok', data });
const URL = `${API}/merchants/catalogue/m1/commandes`;
const pain = { id: 'p1', nom: 'Pain', prix: 2500 };
const lait = { id: 'p2', nom: 'Lait', prix: 4000 };
const commande = { id: 'c1', reference: 'CMD_1', statut: 'en_attente', montant: 9000, lignes: [], paymentUrl: 'https://pay/1', message: null };

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const store = TestBed.inject(CommandeStore);
  store.ouvrir('m1');
  store.ajouter(pain);
  store.ajouter(pain);
  store.ajouter(lait);
  return { store, http: TestBed.inject(HttpTestingController) };
}

describe('CommandeStore', () => {
  it('additionne le panier et envoie les quantités, sans prix', async () => {
    const { store, http } = monter();
    expect(store.total()).toBe(9000);
    expect(store.nombre()).toBe(3);
    const p = store.commander(' Awa ', '622000000');
    const req = http.expectOne(URL);
    expect(req.request.body).toMatchObject({
      nom: 'Awa',
      telephone: '622000000',
      lignes: [{ produitId: 'p1', quantite: 2 }, { produitId: 'p2', quantite: 1 }],
    });
    expect(req.request.body.lignes[0].prix).toBeUndefined();
    req.flush(env(commande));
    expect(await p).toBe('c1');
    expect(store.nombre()).toBe(0);
  });

  it('35.4 : deux tailles = deux lignes, variante envoyée ; variante refusée ôtée seule', async () => {
    const { store, http } = monter();
    const robe = { id: 'p9', nom: 'Robe', photo: null };
    store.ajouter({ ...robe, prix: 108000, varianteId: 'v38', variante: 'Taille 38 · Rouge' }, 2);
    store.ajouter({ ...robe, prix: 90000, varianteId: 'v40', variante: 'Taille 40 · Rouge' });
    expect(store.quantite('p9', 'v38')).toBe(2);
    expect(store.quantite('p9', 'v40')).toBe(1);
    expect(store.quantite('p9')).toBe(0);
    expect(store.total()).toBe(9000 + 216000 + 90000);
    store.enlever('p9', 'v38');
    expect(store.quantite('p9', 'v38')).toBe(1);

    const p = store.commander('Awa', '622000000');
    const req = http.expectOne(URL);
    expect(req.request.body.lignes).toEqual([
      { produitId: 'p1', quantite: 2 },
      { produitId: 'p2', quantite: 1 },
      { produitId: 'p9', quantite: 1, varianteId: 'v38' },
      { produitId: 'p9', quantite: 1, varianteId: 'v40' },
    ]);
    req.flush({ code: 'PRODUIT_INDISPONIBLE', produits: ['v40'], message: 'x' }, { status: 400, statusText: 'Bad Request' });
    expect(await p).toBeNull();
    expect(store.lignes().map((l) => l.varianteId ?? l.produitId)).toEqual(['p1', 'p2', 'v38']);
  });

  it('envoi perdu puis réessai : même clé (un seul débit)', async () => {
    const { store, http } = monter();
    const p1 = store.commander('Awa', '622000000');
    const r1 = http.expectOne(URL);
    const cle = r1.request.body.cleIdempotence;
    r1.error(new ProgressEvent('error'), { status: 0 });
    expect(await p1).toBeNull();
    expect(store.erreur()).toContain("qu'une fois");
    const p2 = store.commander('Awa', '622000000');
    const r2 = http.expectOne(URL);
    expect(r2.request.body.cleIdempotence).toBe(cle);
    r2.flush(env(commande));
    expect(await p2).toBe('c1');
  });

  it('panier changé ou refus du serveur : nouvelle clé', async () => {
    const { store, http } = monter();
    const p1 = store.commander('Awa', '622000000');
    const r1 = http.expectOne(URL);
    const cle = r1.request.body.cleIdempotence;
    r1.flush({ message: 'Numéro de téléphone invalide.' }, { status: 400, statusText: 'Bad Request' });
    await p1;
    expect(store.erreur()).toBe('Numéro de téléphone invalide.');
    void store.commander('Awa', '622000001');
    const r2 = http.expectOne(URL);
    expect(r2.request.body.cleIdempotence).not.toBe(cle);
    r2.error(new ProgressEvent('error'), { status: 0 });
    await new Promise((r) => setTimeout(r));
    store.ajouter(lait);
    void store.commander('Awa', '622000001');
    expect(http.expectOne(URL).request.body.cleIdempotence).not.toBe(r2.request.body.cleIdempotence);
  });

  it('28.20 : proche envoyé nettoyé, absent sinon ; autre proche après un envoi perdu = nouvelle clé', async () => {
    const { store, http } = monter();
    const p1 = store.commander('Awa', '622000000', { mode: 'retrait' }, { nom: ' Mariama ', telephone: ' 628000001 ' });
    const r1 = http.expectOne(URL);
    expect(r1.request.body).toMatchObject({ nomDestinataire: 'Mariama', telephoneDestinataire: '628000001' });
    const cle = r1.request.body.cleIdempotence;
    r1.error(new ProgressEvent('error'), { status: 0 });
    await p1;
    void store.commander('Awa', '622000000', { mode: 'retrait' }, { nom: 'Mariama', telephone: '628000002' });
    const r2 = http.expectOne(URL);
    expect(r2.request.body.cleIdempotence).not.toBe(cle);
    r2.error(new ProgressEvent('error'), { status: 0 });
    await new Promise((r) => setTimeout(r));
    void store.commander('Awa', '622000000');
    expect(http.expectOne(URL).request.body).not.toHaveProperty('nomDestinataire');
  });

  it('livraison : zone et adresse envoyées sans prix ; autre zone après un envoi perdu = nouvelle clé', async () => {
    const { store, http } = monter();
    const p1 = store.commander('Awa', '622000000', { mode: 'livraison', zone: 'Kaloum', adresse: '  Boulbinet, près de la mosquée ' });
    const r1 = http.expectOne(URL);
    expect(r1.request.body).toMatchObject({ mode: 'livraison', zone: 'Kaloum', adresse: 'Boulbinet, près de la mosquée' });
    expect(r1.request.body.frais).toBeUndefined();
    const cle = r1.request.body.cleIdempotence;
    r1.error(new ProgressEvent('error'), { status: 0 });
    await p1;
    // Même demande : même clé (un seul débit).
    void store.commander('Awa', '622000000', { mode: 'livraison', zone: 'Kaloum', adresse: 'Boulbinet, près de la mosquée' });
    const r2 = http.expectOne(URL);
    expect(r2.request.body.cleIdempotence).toBe(cle);
    r2.error(new ProgressEvent('error'), { status: 0 });
    await new Promise((r) => setTimeout(r));
    // Autre zone : sinon le serveur rendrait l'ancienne commande et ses frais.
    void store.commander('Awa', '622000000', { mode: 'livraison', zone: 'Matam', adresse: 'Boulbinet, près de la mosquée' });
    expect(http.expectOne(URL).request.body.cleIdempotence).not.toBe(cle);
  });

  it('retrait : ni zone ni adresse envoyées', () => {
    const { store, http } = monter();
    void store.commander('Awa', '622000000');
    const body = http.expectOne(URL).request.body;
    expect(body.mode).toBe('retrait');
    expect(body).not.toHaveProperty('zone');
    expect(body).not.toHaveProperty('adresse');
  });

  it('produit plus disponible : retiré du panier, message du serveur', async () => {
    const { store, http } = monter();
    const p = store.commander('Awa', '622000000');
    http.expectOne(URL).flush(
      { code: 'PRODUIT_INDISPONIBLE', produits: ['p2'], message: "Un produit de votre panier n'est plus disponible." },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(await p).toBeNull();
    expect(store.lignes().map((l) => l.produitId)).toEqual(['p1']);
    expect(store.erreur()).toContain('retiré de votre panier');
  });

  it('28.24c : prix de zone changé → boutique relue, message, puis second envoi avec le nouveau prix et une nouvelle clé', async () => {
    const { store, http } = monter();
    const catalogue = TestBed.inject(CatalogueStore);
    const choix = { mode: 'livraison' as const, zone: 'Kaloum', adresse: 'Boulbinet' };
    const p = store.commander('Awa', '622000000', { ...choix, fraisAttendus: 5000 });
    const r1 = http.expectOne(URL);
    expect(r1.request.body.fraisAttendus).toBe(5000);
    r1.flush({ code: 'FRAIS_CHANGES', prix: 8000, message: 'Le prix a changé.' }, { status: 400, statusText: 'Bad Request' });
    await new Promise((r) => setTimeout(r));
    const boutique = { commerce: { id: 'm1', livraison: { zones: [{ nom: 'Kaloum', prix: 8000 }] } }, categories: [], produits: [], meilleuresVentes: [] };
    http.expectOne(`${API}/merchants/catalogue/m1`).flush(env(boutique));
    expect(await p).toBeNull();
    expect(store.erreur()).toContain('Le prix de la livraison a changé');
    expect(catalogue.catalogue()?.commerce.livraison?.zones[0].prix).toBe(8000);
    void store.commander('Awa', '622000000', { ...choix, fraisAttendus: 8000 });
    const r2 = http.expectOne(URL);
    expect(r2.request.body.fraisAttendus).toBe(8000);
    expect(r2.request.body.cleIdempotence).not.toBe(r1.request.body.cleIdempotence);
  });

  it('enlever jusqu’à zéro retire la ligne ; un autre commerce vide le panier', () => {
    const { store } = monter();
    store.enlever('p2');
    expect(store.lignes().map((l) => l.produitId)).toEqual(['p1']);
    store.ouvrir('m2');
    expect(store.nombre()).toBe(0);
  });

  it('ajouter plusieurs depuis la fiche : additionné, borné à 99, jamais moins de 1', () => {
    const { store } = monter();
    store.ajouter(pain, 5);
    expect(store.quantite('p1')).toBe(7);
    expect(store.total()).toBe(7 * 2500 + 4000);
    store.ajouter(lait, 500);
    expect(store.quantite('p2')).toBe(99);
    store.ajouter(lait, 3);
    expect(store.quantite('p2')).toBe(99);
    store.enlever('p1');
    store.ajouter(pain, 0);
    store.ajouter(pain, -4);
    expect(store.quantite('p1')).toBe(8);
  });

  it('garde la photo pour le panier (28.23) sans l\'envoyer au serveur', () => {
    const { store, http } = monter();
    store.ajouter({ id: 'p3', nom: 'Riz', prix: 1000, photo: 'https://img/riz.jpg' });
    store.ajouter({ id: 'p3', nom: 'Riz', prix: 1000 });
    expect(store.lignes().find((l) => l.produitId === 'p3')).toMatchObject({ quantite: 2, photo: 'https://img/riz.jpg' });
    expect(store.lignes().find((l) => l.produitId === 'p1')?.photo).toBeNull();
    void store.commander('Awa', '622000000');
    const req = http.expectOne(URL);
    expect(req.request.body.lignes.find((l: { produitId: string }) => l.produitId === 'p3')).toEqual({ produitId: 'p3', quantite: 2 });
    req.flush(env(commande));
  });
});
