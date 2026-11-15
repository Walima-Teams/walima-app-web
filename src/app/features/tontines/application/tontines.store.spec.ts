import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { GroupeComplet, RecuCotisation, TontinesApi } from '../data-access/tontines.api';
import { TontinesStore, enLigne, refusDeCreation } from './tontines.store';

const groupe = (statuts: string[], tourStatus = 'active'): GroupeComplet => ({
  groupe: {
    id: 'g1',
    name: 'Famille',
    amount: '50000' as unknown as number,
    frequency: 'mensuelle',
    members: [{ userId: 'u2', name: 'Awa' }],
  },
  tourEnCours: {
    cycleNumber: 2,
    beneficiary: 'u2',
    status: tourStatus,
    contributions: statuts.map((status, i) => ({
      userId: i === 0 ? 'moi' : 'u' + i,
      amount: '50000' as unknown as number,
      status,
      dueDate: '2026-12-01T00:00:00.000Z',
    })),
  },
});

describe('TontinesStore.cotiser', () => {
  const recu: RecuCotisation = {
    contribution: 50000,
    solidarityAmount: 0,
    amountDebited: 50000,
    penalty: 0,
    cycleNumber: 2,
  };
  let cotiser: ReturnType<typeof vi.fn>;
  let store: TontinesStore;

  const monter = (reponse: () => unknown) => {
    cotiser = vi.fn(reponse);
    TestBed.configureTestingModule({
      providers: [
        { provide: TontinesApi, useValue: { cotiser, mesGroupes: () => of([]) } },
        { provide: AuthService, useValue: { user: () => ({ userId: 'moi' }) } },
      ],
    });
    store = TestBed.inject(TontinesStore);
  };

  it('un double clic = un seul appel', async () => {
    const reponse = new Subject<RecuCotisation>();
    monter(() => reponse);
    const un = store.cotiser('g1', '1234');
    void store.cotiser('g1', '1234');
    reponse.next(recu);
    reponse.complete();
    await un;
    expect(cotiser).toHaveBeenCalledTimes(1);
    expect(store.recus()['g1']).toEqual(recu);
  });

  it('une relance après échec garde la même clé, une nouvelle intention en change', async () => {
    let n = 0;
    monter(() => (n++ === 0 ? throwError(() => new Error('réseau')) : of(recu)));
    await store.cotiser('g1', '1234');
    await store.cotiser('g1', '1234');
    await store.cotiser('g1', '1234');
    const cles = cotiser.mock.calls.map((a: unknown[]) => a[2]);
    expect(cles[1]).toBe(cles[0]);
    expect(cles[2]).not.toBe(cles[0]);
  });
});

describe('refusDeCreation', () => {
  it('ajoute les pièces manquantes au refus de vérification', () => {
    const e = new HttpErrorResponse({
      status: 403,
      error: {
        code: 'VERIFICATION_REQUIRED',
        message: 'Vérification requise pour « Créer une tontine ».',
        missingLabels: ['Pièce d’identité', 'Selfie'],
      },
    });
    expect(refusDeCreation(e)).toBe(
      'Vérification requise pour « Créer une tontine ». Il manque : Pièce d’identité, Selfie.',
    );
  });

  it('garde le motif du serveur pour un autre refus', () => {
    const e = new HttpErrorResponse({ status: 400, error: { message: 'Mise trop haute.' } });
    expect(refusDeCreation(e)).toBe('Mise trop haute.');
  });
});

describe('enLigne', () => {
  it('montre ma cotisation due, montant converti en nombre', () => {
    const l = enLigne(groupe(['pending']), 'moi');
    expect(l.due).toEqual({ montant: 50000, penalite: 0, echeance: '2026-12-01T00:00:00.000Z' });
    expect(l.montant).toBe(50000);
    expect(l.beneficiaire).toBe('Awa');
  });

  it("ne montre rien de dû si j'ai payé ou si la cotisation est celle d'un autre", () => {
    expect(enLigne(groupe(['paid', 'pending']), 'moi').due).toBeNull();
  });

  it('annonce ce que le serveur débite : cotisation + solidarité + pénalité de retard', () => {
    const g = groupe(['late']);
    g.groupe.solidarityAmount = '1000' as unknown as number;
    g.tourEnCours!.contributions[0].metadata = { penaltyAmount: '2500' };
    expect(enLigne(g, 'moi').due).toMatchObject({ montant: 53500, penalite: 2500 });
  });

  it('ignore une pénalité restée sur une cotisation qui n\'est plus en retard', () => {
    const g = groupe(['pending']);
    g.tourEnCours!.contributions[0].metadata = { penaltyAmount: 2500 };
    expect(enLigne(g, 'moi').due).toMatchObject({ montant: 50000, penalite: 0 });
  });

  it('accepte un groupe sans tour en cours', () => {
    const l = enLigne({ groupe: groupe([]).groupe, tourEnCours: null }, 'moi');
    expect(l.tour).toBeNull();
    expect(l.due).toBeNull();
  });
});
