import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { EpargneApi } from '../data-access/epargne.api';
import { EpargneStore } from './epargne.store';

describe('EpargneStore.deposer', () => {
  it('une relance après échec garde la même clé, un nouveau dépôt en change', async () => {
    let n = 0;
    const deposer = vi.fn(() => (n++ === 0 ? throwError(() => new Error('réseau')) : of({})));
    TestBed.configureTestingModule({
      providers: [{ provide: EpargneApi, useValue: { deposer, mesObjectifs: () => of([]) } }],
    });
    const store = TestBed.inject(EpargneStore);
    expect(await store.deposer('p1', 5000)).toBe(false);
    expect(await store.deposer('p1', 5000)).toBe(true);
    await store.deposer('p1', 5000);
    const cles = deposer.mock.calls.map((a: unknown[]) => a[2]);
    expect(cles[1]).toBe(cles[0]);
    expect(cles[2]).not.toBe(cles[0]);
    expect(store.depots()['p1']).toBe(5000);
  });

  it('convertit les montants texte du serveur en nombres', async () => {
    const objectif = { id: 'p1', name: 'Fête', currentAmount: '1000', targetAmount: '9000' };
    TestBed.configureTestingModule({
      providers: [{ provide: EpargneApi, useValue: { mesObjectifs: () => of([objectif]) } }],
    });
    const store = TestBed.inject(EpargneStore);
    await store.charger();
    expect(store.objectifs()[0].currentAmount).toBe(1000);
    expect(store.objectifs()[0].targetAmount).toBe(9000);
  });
});
