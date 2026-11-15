import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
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
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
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

  it('pièce sans photo recto : message, aucun envoi', async () => {
    const page = await monter(dossier('active'));
    const http = TestBed.inject(HttpTestingController);
    const bouton = Array.from(page.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Envoyer')!;
    bouton.click();
    await attendre();
    http.verify();
    expect(page.textContent).toContain('Choisissez au moins la photo recto.');
  });
});
