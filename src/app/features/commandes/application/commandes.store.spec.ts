import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { CommandesStore, refusLivraison } from './commandes.store';

const env = (data: unknown) => ({ statusCode: 200, message: 'ok', data });
const cmd = (id: string, suivi: string | null) => ({
  id, reference: `CMD_${id}`, nomClient: 'Awa', telephoneClient: '+224622000000', lignes: [], montant: 21500, moyen: 'om',
  payeeLe: '2026-11-19T10:00:00Z', mode: suivi ? 'livraison' : 'retrait', zoneLivraison: 'Kaloum', fraisLivraison: 10000,
  adresseLivraison: 'Boulbinet', suivi,
});

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(CommandesStore), http: TestBed.inject(HttpTestingController) };
}

async function charger(store: CommandesStore, http: HttpTestingController, commandes = [cmd('1', 'a_livrer')]) {
  const p = store.charger();
  http.expectOne(`${API}/merchants/livraison`).flush(env({ active: true, zones: [{ nom: 'Kaloum', prix: 10000 }] }));
  http.expectOne(`${API}/merchants/commandes?page=1`).flush(env({ commandes, page: 1, parPage: 20, total: 41 }));
  await p;
}

describe('refusLivraison', () => {
  it.each([
    [{ active: true, zones: [] }, 'au moins une zone'],
    [{ active: false, zones: [{ nom: '  ', prix: 0 }] }, 'a un nom'],
    [{ active: true, zones: [{ nom: 'Kaloum', prix: 0 }, { nom: ' kaloum ', prix: 5 }] }, 'en double'],
    [{ active: true, zones: [{ nom: 'Matam', prix: 2.5 }] }, 'nombre entier'],
    [{ active: true, zones: [{ nom: 'Matam', prix: -1 }] }, 'nombre entier'],
    [{ active: true, zones: [{ nom: 'Matam', prix: 1_000_001 }] }, 'nombre entier'],
  ])('refuse %j', (l, motif) => {
    expect(refusLivraison(l)).toContain(motif);
  });

  it('accepte la livraison coupée sans zone et une zone offerte', () => {
    expect(refusLivraison({ active: false, zones: [] })).toBeNull();
    expect(refusLivraison({ active: true, zones: [{ nom: 'Ratoma', prix: 0 }] })).toBeNull();
  });
});

describe('CommandesStore', () => {
  it('enregistre les zones nettoyées ; un refus local n’envoie rien', async () => {
    const { store, http } = monter();
    expect(await store.enregistrer(true, [])).toBe(false);
    http.expectNone(`${API}/merchants/livraison`);
    expect(store.erreur()).toContain('au moins une zone');

    const p = store.enregistrer(true, [{ nom: '  Ratoma   Kipé ', prix: 5000 }]);
    const req = http.expectOne(`${API}/merchants/livraison`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ active: true, zones: [{ nom: 'Ratoma Kipé', prix: 5000 }] });
    req.flush(env(req.request.body));
    expect(await p).toBe(true);
    expect(store.livraison()?.zones[0].nom).toBe('Ratoma Kipé');
  });

  it('avancer : la ligne prend l’étape rendue ; un refus relit la page', async () => {
    const { store, http } = monter();
    await charger(store, http);
    expect(store.pages()).toBe(3);

    const p1 = store.avancer('1', 'en_livraison');
    const r1 = http.expectOne(`${API}/merchants/commandes/1/suivi`);
    expect(r1.request.body).toEqual({ suivi: 'en_livraison' });
    r1.flush(env({ id: '1', suivi: 'en_livraison' }));
    await p1;
    expect(store.page()?.commandes[0].suivi).toBe('en_livraison');

    const p2 = store.avancer('1', 'en_livraison');
    http.expectOne(`${API}/merchants/commandes/1/suivi`).flush({ message: 'La livraison est déjà plus avancée.' }, { status: 409, statusText: 'Conflict' });
    await new Promise((r) => setTimeout(r));
    http.expectOne(`${API}/merchants/commandes?page=1`).flush(env({ commandes: [cmd('1', 'livree')], page: 1, parPage: 20, total: 41 }));
    await p2;
    expect(store.erreur()).toBe('La livraison est déjà plus avancée.');
    expect(store.page()?.commandes[0].suivi).toBe('livree');
  });
});
