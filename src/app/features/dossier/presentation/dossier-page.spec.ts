import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { describe, expect, it, vi } from 'vitest';
import { API } from '../../../core/auth/auth.service';
import { DossierPage } from './dossier-page';

const paliers = [
  { code: 'petit_commerce', libelle: 'Petit commerce', pour: 'Étal', pieces: [], plafondMensuel: 15000000, plafondParPaiement: 2000000, ouvert: true },
  { code: 'enregistre', libelle: 'Commerce enregistré', pour: 'Boutique', pieces: ['RCCM'], plafondMensuel: 50000000, plafondParPaiement: 10000000, ouvert: true },
];
const commerce = (status: string, palier = 'petit_commerce') => ({
  status, palier, palierDemande: null, motifStatut: 'Doute sur les ventes', aCorriger: [], piecesExpirees: [],
});
const dossier = (status: string) => ({
  paliers,
  commerce: commerce(status),
  pieces: [{ code: 'identite', libelle: 'Pièce d’identité', etat: 'valide' }],
  piecesEntreprise: [{ type: 'rccm', libelle: 'RCCM', statut: 'absent', expireLe: null, motif: null }],
});
const attendre = () => new Promise((r) => setTimeout(r));

async function monter(data: unknown) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), MessageService] });
  vi.spyOn(TestBed.inject(MessageService), 'add');
  const fixture = TestBed.createComponent(DossierPage);
  fixture.detectChanges();
  TestBed.inject(HttpTestingController).expectOne(`${API}/merchants/dossier`).flush({ statusCode: 200, message: 'ok', data });
  await attendre();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('DossierPage', () => {
  it('commerce actif : pièces, palier plus haut proposé, pas de contestation', async () => {
    const page = await monter(dossier('active'));
    expect(page.textContent).toContain('Pièce d’identité');
    expect(page.textContent).toContain('Demander Commerce enregistré');
    expect(page.textContent).not.toContain('Contester la suspension');
  });

  it('commerce suspendu : motif et contestation, aucune demande de palier', async () => {
    const page = await monter(dossier('suspended'));
    expect(page.textContent).toContain('Doute sur les ventes');
    expect(page.textContent).toContain('Contester la suspension');
    expect(page.textContent).not.toContain('Demander Commerce enregistré');
  });

  it('pièce sans photo recto : toast rouge, aucun envoi', async () => {
    const page = await monter(dossier('active'));
    const http = TestBed.inject(HttpTestingController);
    const bouton = Array.from(page.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Envoyer')!;
    bouton.click();
    await attendre();
    http.verify();
    expect(TestBed.inject(MessageService).add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'Choisissez au moins la photo recto.' }),
    );
  });

  it('pièce expirée : encart dans la page et toast orange à l’arrivée', async () => {
    const d = dossier('active');
    d.commerce.piecesExpirees = [{ type: 'rccm', libelle: 'RCCM', expireLe: '2026-10-01' }] as never;
    const page = await monter(d);
    expect(page.querySelector('.wl-attention')?.textContent).toBe('RCCM expirée le 01/10/2026 : renvoyez-la.');
    expect(TestBed.inject(MessageService).add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'warn', detail: 'RCCM expirée le 01/10/2026 : renvoyez-la.' }),
    );
  });
});
