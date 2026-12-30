import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { describe, expect, it, vi } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { AssociationsAdminStore } from '../application/associations-admin.store';
import { DossierAssociationCarte } from './dossier-association';

const piece = (type: string, statut: string, extra = {}) => ({ type, libelle: type, statut, motif: null, expireLe: null, remplacement: null, ...extra });
const dossier = (extra = {}) => ({
  niveau: 'aucun',
  manques: ["le PV d'élection du bureau, validé"],
  pvARenouveler: false,
  sortiesOuvertes: false,
  finDeGrace: null,
  plafond: { mensuel: 15000000, utilise: 0, reste: 15000000 },
  pieces: [piece('pv_election', 'absent')],
  peutEnvoyer: true,
  bureau: [{ nom: 'Awa Camara', role: 'president', identiteVerifiee: true }],
  ...extra,
});
const attendre = () => new Promise((r) => setTimeout(r));

function preparer() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), MessageService] });
  vi.spyOn(TestBed.inject(MessageService), 'add');
  return TestBed.inject(HttpTestingController);
}

async function monter(data: unknown, status = 200) {
  const http = preparer();
  const fixture = TestBed.createComponent(DossierAssociationCarte);
  fixture.componentRef.setInput('orgId', 'o1');
  fixture.detectChanges();
  http
    .expectOne(`${API}/organisations/o1/dossier`)
    .flush(status === 200 ? { data } : { message: 'refus' }, { status, statusText: 'x' });
  await attendre();
  fixture.detectChanges();
  return { http, fixture, page: fixture.nativeElement as HTMLElement };
}

const bouton = (page: HTMLElement) => page.querySelector<HTMLButtonElement>('button[aria-label^="Envoyer"]');

describe('Dossier d’association (bureau)', () => {
  it('sans PV : dépenses bloquées, ce qui manque est écrit et annoncé', async () => {
    const { page } = await monter(dossier());
    expect(page.querySelector('.wl-erreur')?.textContent).toContain("le PV d'élection du bureau");
    expect(TestBed.inject(MessageService).add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('pendant les 30 jours : bannière avec la date', async () => {
    const { page } = await monter(dossier({ finDeGrace: '2027-01-29T12:00:00.000Z', sortiesOuvertes: true }));
    expect(page.querySelector('.wl-attention')?.textContent).toContain('29/01/2027');
    expect(page.querySelector('.wl-erreur')).toBeNull();
  });

  it('bureau changé : le PV validé est à renouveler et peut être envoyé', async () => {
    const { page } = await monter(dossier({ pvARenouveler: true, pieces: [piece('pv_election', 'valide')] }));
    expect(page.textContent).toContain('À renouveler');
    expect(bouton(page)).not.toBeNull();
  });

  it('pas d’envoi pour le secrétaire, ni quand une pièce attend déjà', async () => {
    const { page } = await monter(dossier({ peutEnvoyer: false }));
    expect(bouton(page)).toBeNull();
    TestBed.resetTestingModule();
    const attente = await monter(dossier({ pieces: [piece('pv_election', 'en_attente')] }));
    expect(bouton(attente.page)).toBeNull();
  });

  it('simple membre (403) : rien d’affiché, aucun message d’erreur', async () => {
    const { page } = await monter(null, 403);
    expect(page.textContent?.trim()).toBe('');
    expect(TestBed.inject(MessageService).add).not.toHaveBeenCalled();
  });

  it('dépose le fichier puis envoie la pièce avec sa clé', async () => {
    const { page, http } = await monter(dossier());
    const pdf = new File(['x'], 'pv.pdf', { type: 'application/pdf' });
    Object.defineProperty(page.querySelector('input[type=file]'), 'files', { value: [pdf] });
    bouton(page)!.click();
    http.expectOne(`${API}/kyc/presigned-url`).flush({ data: { url: 'https://seau/pv', key: 'kyc/u1/pv.pdf' } });
    await attendre();
    http.expectOne('https://seau/pv').flush(null);
    await attendre();
    const envoi = http.expectOne(`${API}/organisations/o1/dossier/pieces`);
    expect(envoi.request.body).toEqual({ type: 'pv_election', recto: 'kyc/u1/pv.pdf', verso: undefined });
  });

  it('sans fichier, ou ni photo ni PDF : aucun envoi', async () => {
    const { page, http } = await monter(dossier());
    bouton(page)!.click();
    Object.defineProperty(page.querySelector('input[type=file]'), 'files', { value: [new File(['x'], 'a.txt', { type: 'text/plain' })] });
    bouton(page)!.click();
    await attendre();
    http.verify();
  });
});

describe('Associations (agent)', () => {
  it('ne garde que les pièces d’association', async () => {
    const http = preparer();
    const store = TestBed.inject(AssociationsAdminStore);
    const p = store.charger();
    http.expectOne(`${API}/admin/marchands/pieces`).flush({ data: [{ id: 'a', association: { nom: 'Asso', bureau: [] } }, { id: 'b', association: null }] });
    http.expectOne(`${API}/admin/associations`).flush({ data: [] });
    await p;
    expect(store.pieces()?.map((x) => x.id)).toEqual(['a']);
  });

  it('refus sans motif, plafond sous 50 M ou vide : rien ne part', async () => {
    const http = preparer();
    const store = TestBed.inject(AssociationsAdminStore);
    expect(await store.refuser('a', ' ')).toBe(false);
    expect(await store.accorder('o1', 49_999_999, 'motif')).toBe(false);
    expect(await store.accorder('o1', NaN, 'motif')).toBe(false);
    http.verify();
  });
});
