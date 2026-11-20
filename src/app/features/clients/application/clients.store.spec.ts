import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { PageClients } from '../data-access/clients.api';
import { ClientsStore } from './clients.store';

const page = (n: number): PageClients => ({
  clients: [{ nom: 'Aïcha', telephone: '••••••• 45', nombre: 3, total: 67500, dernierAchat: '2026-11-09T10:00:00Z' }],
  nombre: 101,
  page: n,
  limit: 50,
});

function monter() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { store: TestBed.inject(ClientsStore), http: TestBed.inject(HttpTestingController) };
}

describe('ClientsStore', () => {
  it('cherche sans espaces autour, 3 pages pour 101 clients, la page suivante garde la recherche affichée', async () => {
    const { store, http } = monter();
    let p = store.charger('  aicha ');
    let r = http.expectOne((q) => q.url === `${API}/merchants/clients`);
    expect(r.request.params.get('q')).toBe('aicha');
    expect(r.request.params.get('page')).toBe('1');
    r.flush({ statusCode: 200, message: 'ok', data: page(1) });
    await p;
    expect(store.pages()).toBe(3);

    p = store.aller(2);
    r = http.expectOne((q) => q.url === `${API}/merchants/clients`);
    expect(r.request.params.get('q')).toBe('aicha');
    expect(r.request.params.get('page')).toBe('2');
    r.flush({ statusCode: 200, message: 'ok', data: page(2) });
    await p;
    expect(store.donnees()?.page).toBe(2);
  });

  it('sans recherche : aucun paramètre q ; une erreur devient un toast', async () => {
    const { store, http } = monter();
    const p = store.charger();
    const r = http.expectOne((q) => q.url === `${API}/merchants/clients`);
    expect(r.request.params.has('q')).toBe(false);
    r.flush({ message: 'Aucun commerce pour ce compte.' }, { status: 404, statusText: 'Not Found' });
    await p;
    expect(store.erreur()).toBe('Aucun commerce pour ce compte.');
    http.verify();
  });
});
