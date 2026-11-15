import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PortefeuilleApi } from '../../portefeuille/data-access/portefeuille.api';
import { Possibilites, RetraitApi } from '../data-access/retrait.api';
import { MESSAGE_PLAFOND, RetraitStore } from './retrait.store';

const verif = { titulaire: 'A', montant: 1, nomCanal: 'OM', numero: '1', frais: 0, debite: 1 };

function store(api: Partial<RetraitApi>): RetraitStore {
  TestBed.configureTestingModule({
    providers: [
      { provide: RetraitApi, useValue: api },
      { provide: PortefeuilleApi, useValue: { solde: () => of({ availableBalance: 9000, retirable: 4000 }) } },
    ],
  });
  return TestBed.inject(RetraitStore);
}

describe('RetraitStore', () => {
  it('le solde retirable est la part réelle, pas le disponible', async () => {
    const s = store({ possibilites: () => of({ ouvert: true } as unknown as Possibilites) });
    await s.charger();
    expect(s.disponible()).toBe(4000);
  });

  it('refuse 1 000 001 GNF sans appeler le serveur', async () => {
    const verifier = vi.fn(() => of(verif));
    const s = store({ verifier });
    expect(await s.verifier({ montant: 1_000_001, canal: 'om', numero: '620000000' })).toBe(false);
    expect(s.erreur()).toBe(MESSAGE_PLAFOND);
    expect(verifier).not.toHaveBeenCalled();
  });

  it('accepte 1 000 000 GNF et envoie le PIN seulement à la confirmation', async () => {
    const retirer = vi.fn(() => of({}));
    const s = store({
      verifier: () => of(verif),
      retirer,
      possibilites: () => of({ ouvert: true } as unknown as Possibilites),
    });
    const d = { montant: 1_000_000, canal: 'om', numero: '620000000' };
    expect(await s.verifier(d)).toBe(true);
    expect(await s.confirmer('1234')).toBe(true);
    expect(retirer).toHaveBeenCalledWith(d, '1234', expect.any(String));
    expect(s.fait()).toBe(1_000_000);
  });

  it('relance après coupure réseau ou 500 : même clé ; après refus 400 : nouvelle clé', async () => {
    const erreurs = [
      new HttpErrorResponse({ status: 0 }),
      new HttpErrorResponse({ status: 500 }),
      new HttpErrorResponse({ status: 400 }),
    ];
    let n = 0;
    const retirer = vi.fn(() => (n < erreurs.length ? throwError(() => erreurs[n++]) : of({})));
    const s = store({ verifier: () => of(verif), retirer, possibilites: () => of({} as Possibilites) });
    await s.verifier({ montant: 5000, canal: 'om', numero: '620000000' });
    await s.confirmer('1234');
    await s.confirmer('1234');
    await s.confirmer('1234');
    await s.confirmer('1234');
    const cles = retirer.mock.calls.map((a: unknown[]) => a[2]);
    expect(cles[1]).toBe(cles[0]);
    expect(cles[2]).toBe(cles[0]);
    expect(cles[3]).not.toBe(cles[0]);
  });

  it('PIN refusé par le serveur : erreur affichée, rien de lancé', async () => {
    const s = store({
      verifier: () => of(verif),
      retirer: () => throwError(() => new Error('PIN incorrect')),
    });
    await s.verifier({ montant: 5000, canal: 'om', numero: '620000000' });
    expect(await s.confirmer('0000')).toBe(false);
    expect(s.erreur()).toBeTruthy();
    expect(s.fait()).toBeNull();
  });
});
