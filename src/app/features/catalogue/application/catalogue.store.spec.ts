import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import {
  CatalogueStore,
  POIDS_PHOTO_MAX,
  SaisieFiche,
  SaisieVariantes,
  champsFiche,
  champsVariantes,
  cleCase,
  combinaisons,
  refusPhoto,
  saisieVariantes,
} from './catalogue.store';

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

describe('champsFiche (28.22c)', () => {
  const saisie = (s: Partial<SaisieFiche> = {}): SaisieFiche => ({
    nom: ' Riz local ', prix: '25000', stock: '', remiseType: 'aucune', remiseValeur: '', description: ' Sac de 5 kg ',
    categorieId: null, caracteristiques: [], pointsForts: [], ...s,
  });

  it('nettoie la saisie : stock vide = non suivi, lignes vides ignorées', () => {
    expect(champsFiche(saisie({
      caracteristiques: [{ libelle: ' Poids ', valeur: ' 5 kg ' }, { libelle: ' ', valeur: '' }],
      pointsForts: [' Cultivé à Kindia ', '  '],
    }))).toEqual({
      nom: 'Riz local', prix: 25000, stock: null, remise: null, description: 'Sac de 5 kg', categorieId: null,
      caracteristiques: [{ libelle: 'Poids', valeur: '5 kg' }], pointsForts: ['Cultivé à Kindia'],
    });
  });

  it('garde stock 0 et les remises valides', () => {
    expect(champsFiche(saisie({ stock: 0, remiseType: 'pourcentage', remiseValeur: '10' }))).toMatchObject({ stock: 0, remise: { type: 'pourcentage', valeur: 10 } });
    expect(champsFiche(saisie({ remiseType: 'montant', remiseValeur: 24999 }))).toMatchObject({ remise: { type: 'montant', valeur: 24999 } });
  });

  it.each([
    [{ nom: 'R' }, '2 à 80'],
    [{ prix: '0' }, 'prix'],
    [{ prix: '12.5' }, 'prix'],
    [{ stock: '-1' }, 'stock'],
    [{ stock: '1000001' }, 'stock'],
    [{ remiseType: 'pourcentage', remiseValeur: '100' }, '1 à 99'],
    [{ remiseType: 'pourcentage', remiseValeur: '' }, '1 à 99'],
    [{ remiseType: 'montant', remiseValeur: '25000' }, 'inférieur au prix'],
    [{ caracteristiques: [{ libelle: 'Poids', valeur: ' ' }] }, 'libellé et une valeur'],
    [{ caracteristiques: Array.from({ length: 7 }, (_, i) => ({ libelle: `L${i}`, valeur: 'v' })) }, 'Au plus 6'],
    [{ caracteristiques: [{ libelle: 'x'.repeat(31), valeur: 'v' }] }, '30 caractères'],
    [{ pointsForts: Array.from({ length: 11 }, (_, i) => `P${i}`) }, 'Au plus 10'],
    [{ pointsForts: ['x'.repeat(81)] }, '80 caractères'],
    [{ description: 'x'.repeat(501) }, '500'],
  ] as [Partial<SaisieFiche>, string][])('refuse %j', (s, motif) => {
    expect(champsFiche(saisie(s))).toContain(motif);
  });
});

describe('variantes (35.2)', () => {
  const t = (cle: string, nom: string, id: string | null = null, active = true) => ({ cle, id, nom, active });
  const c = (cle: string, nom: string, photos: (string | File)[] = [], id: string | null = null) => ({ cle, id, nom, active: true, teinte: null, photos });
  const vide = (s: Partial<SaisieVariantes> = {}): SaisieVariantes => ({ tailles: [], couleurs: [], prixParVariante: false, stockParVariante: false, cases: {}, ...s });

  it('combinaisons : tailles puis couleurs, un axe vide compte pour une case, rien sans axe', () => {
    expect(combinaisons(vide())).toEqual([]);
    const s = vide({ tailles: [t('a', 'M'), t('b', 'L')], couleurs: [c('x', 'Rouge')] });
    expect(combinaisons(s).map((l) => l.cle)).toEqual(['a|x', 'b|x']);
    expect(combinaisons(vide({ couleurs: [c('x', 'Rouge')] })).map((l) => l.cle)).toEqual(['|x']);
  });

  it('relit un produit : ids gardés, prix égal à celui du produit = vide (il le suit), stock nul = vide', () => {
    const s = saisieVariantes(
      {
        prix: 5000,
        tailles: [{ id: 't1', nom: 'M', active: false }],
        couleurs: [{ id: 'c1', nom: 'Wax', active: true, teinte: null, photos: [{ cle: 'k1', url: 'u1' }] }],
        prixParVariante: true,
        stockParVariante: true,
        variantes: [{ id: 'v1', tailleId: 't1', couleurId: 'c1', prix: 5000, stock: null, disponible: false }],
      } as never,
      (ph) => ph.map((x) => x.cle),
    );
    expect(s).toEqual({
      tailles: [{ cle: 't1', id: 't1', nom: 'M', active: false }],
      couleurs: [{ cle: 'c1', id: 'c1', nom: 'Wax', active: true, teinte: null, photos: ['k1'] }],
      prixParVariante: true,
      stockParVariante: true,
      cases: { [cleCase('t1', 'c1')]: { prix: '', stock: '' } },
    });
  });

  it('envoie les noms nettoyés, les ids existants, et chaque combinaison (vide = null)', () => {
    const s = vide({
      tailles: [t('t1', ' M ', 't1'), t('n1', '46')],
      couleurs: [c('n2', 'Rouge vif', ['kyc/a.jpg'])],
      prixParVariante: true,
      stockParVariante: true,
      cases: { [cleCase('t1', 'n2')]: { prix: '7000', stock: 0 }, [cleCase('n1', 'n2')]: { prix: ' ', stock: '' } },
    });
    expect(champsVariantes(s)).toEqual({
      tailles: [{ id: 't1', nom: 'M', active: true }, { nom: '46', active: true }],
      couleurs: [{ nom: 'Rouge vif', teinte: null, active: true, photos: ['kyc/a.jpg'] }],
      prixParVariante: true,
      stockParVariante: true,
      variantes: [
        { taille: 'M', couleur: 'Rouge vif', prix: 7000, stock: 0 },
        { taille: '46', couleur: 'Rouge vif', prix: null, stock: null },
      ],
    });
  });

  it('interrupteurs coupés : aucune combinaison envoyée ; sans axe, interrupteurs forcés à faux', () => {
    expect(champsVariantes(vide({ tailles: [t('a', 'M')] }))).not.toHaveProperty('variantes');
    expect(champsVariantes(vide({ prixParVariante: true, stockParVariante: true }))).toEqual({
      tailles: [], couleurs: [], prixParVariante: false, stockParVariante: false,
    });
  });

  it('seul le champ de l’interrupteur mis part', () => {
    const s = champsVariantes(vide({ tailles: [t('a', 'M')], stockParVariante: true, cases: { 'a|': { prix: '9000', stock: '4' } } }));
    expect(s).toMatchObject({ variantes: [{ taille: 'M', couleur: null, stock: 4 }] });
    expect((s as { variantes: object[] }).variantes[0]).not.toHaveProperty('prix');
  });

  it.each([
    [{ tailles: [t('a', ' ')] }, 'Donnez un nom à chaque taille'],
    [{ tailles: [t('a', 'M'), t('b', 'm ')] }, '« m » figure deux fois'],
    [{ tailles: [t('a', 'x'.repeat(21))] }, '20 caractères'],
    [{ couleurs: [c('a', 'x'.repeat(31))] }, '30 caractères'],
    [{ tailles: Array.from({ length: 21 }, (_, i) => t(`k${i}`, `T${i}`)) }, 'Au plus 20 tailles'],
    [{ couleurs: Array.from({ length: 13 }, (_, i) => c(`k${i}`, `C${i}`)) }, 'Au plus 12 couleurs'],
    [{ couleurs: [c('a', 'Wax', ['1', '2', '3', '4', '5', '6'])] }, '5 photos au plus pour la couleur « Wax »'],
    [{ tailles: [t('a', 'M')], prixParVariante: true, cases: { 'a|': { prix: '0', stock: '' } } }, 'Prix de « M »'],
    [{ tailles: [t('a', 'M')], couleurs: [c('b', 'Rouge')], stockParVariante: true, cases: { 'a|b': { prix: '', stock: '-1' } } }, 'Stock de « M · Rouge »'],
  ] as [Partial<SaisieVariantes>, string][])('refuse %#', (s, motif) => {
    expect(champsVariantes(vide(s))).toContain(motif);
  });
});

describe('CatalogueStore : fiche d’un produit (28.22c)', () => {
  const produit = { id: 'p1', nom: 'Riz', prix: 25000, prixRemise: 25000, remise: null, stock: 3, description: null, categorieId: null, photos: [], active: true, caracteristiques: [], pointsForts: [] };
  const fiche = {
    ...produit,
    statistiques: { mois: [{ mois: '2026-11', montant: 50000, unites: 2 }], montant: 50000, unites: 2 },
    dernieresCommandes: [],
    notes: [{ id: 'n1', texte: 'Recommander', echeance: '2026-12-01T09:00:00.000Z' }],
  };

  async function ouvrir() {
    const m = monter();
    const p = m.store.chargerFiche('p1');
    m.http.expectOne(`${API}/merchants/produits/p1`).flush(env(fiche));
    m.http.expectOne(`${API}/merchants/produits/categories`).flush(env([]));
    await p;
    return m;
  }

  it('enregistre sans photos ni relecture : la fiche garde ses statistiques et prend le produit rendu', async () => {
    const { store, http } = await ouvrir();
    const p = store.enregistrerFiche({ stock: 0, remise: { type: 'pourcentage', valeur: 10 } });
    const req = http.expectOne(`${API}/merchants/produits/p1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ stock: 0, remise: { type: 'pourcentage', valeur: 10 } });
    req.flush(env({ ...produit, stock: 0, remise: { type: 'pourcentage', valeur: 10 }, prixRemise: 22500 }));
    expect(await p).toBe(true);
    http.verify(); // aucune relecture
    expect(store.fiche()).toMatchObject({ stock: 0, prixRemise: 22500, statistiques: { montant: 50000 }, notes: [{ id: 'n1' }] });
  });

  it('variantes : photo de couleur déposée puis sa clé envoyée ; un produit qui perd ses variantes n’en garde pas trace', async () => {
    const { store, http } = await ouvrir();
    const v = { tailles: [], couleurs: [{ nom: 'Rouge', teinte: '#D32F2F', active: true, photos: [photo('rouge.jpg')] }], prixParVariante: false, stockParVariante: false };
    const p = store.enregistrerFiche({ nom: 'Riz' }, undefined, v);
    await attendre();
    http.expectOne(`${API}/merchants/produits/photo-url`).flush(env({ url: 'https://seau.example/r', key: 'kyc/u/produits/rouge.jpg' }));
    await attendre();
    http.expectOne('https://seau.example/r').flush(null);
    await attendre();
    const req = http.expectOne(`${API}/merchants/produits/p1`);
    expect(req.request.body).toEqual({ nom: 'Riz', ...v, couleurs: [{ ...v.couleurs[0], photos: ['kyc/u/produits/rouge.jpg'] }] });
    req.flush(env({ ...produit, couleurs: [{ id: 'c1', nom: 'Rouge', teinte: '#D32F2F', active: true, photos: [] }], variantes: [] }));
    expect(await p).toBe(true);
    expect(store.fiche()?.couleurs?.[0].id).toBe('c1');

    const q = store.enregistrerFiche({}, undefined, { tailles: [], couleurs: [], prixParVariante: false, stockParVariante: false });
    await attendre();
    http.expectOne(`${API}/merchants/produits/p1`).flush(env(produit));
    expect(await q).toBe(true);
    expect(store.fiche()).not.toHaveProperty('couleurs');
    expect(store.fiche()).toMatchObject({ notes: [{ id: 'n1' }] });
  });

  it('ajoute et supprime une note ; un rappel vide n’envoie rien', async () => {
    const { store, http } = await ouvrir();
    expect(await store.ajouterNote('  ', new Date())).toBe(false);
    expect(store.erreur()).toContain('1 à 200');
    const p = store.ajouterNote(' Payer le fournisseur ', new Date('2026-12-05T10:30:00Z'));
    const req = http.expectOne(`${API}/merchants/produits/p1/notes`);
    expect(req.request.body).toEqual({ texte: 'Payer le fournisseur', echeance: '2026-12-05T10:30:00.000Z' });
    req.flush(env({ id: 'n2', texte: 'Payer le fournisseur', echeance: '2026-12-05T10:30:00.000Z' }));
    expect(await p).toBe(true);
    expect(store.fiche()?.notes.map((n) => n.id)).toEqual(['n1', 'n2']);

    const s = store.supprimerNote('n1');
    const del = http.expectOne(`${API}/merchants/produits/p1/notes/n1`);
    expect(del.request.method).toBe('DELETE');
    del.flush(env({ supprimee: true }));
    expect(await s).toBe(true);
    expect(store.fiche()?.notes.map((n) => n.id)).toEqual(['n2']);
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
