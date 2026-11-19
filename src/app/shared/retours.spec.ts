import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { describe, expect, it, vi } from 'vitest';
import { Etat, annoncerEtat, toasterRetours } from './retours';

// Signaux « store » : comme dans les stores de l'espace, chaque set notifie même à valeur égale.
const erreur = signal<string | null>(null, { equal: () => false });
const info = signal<string | null>(null, { equal: () => false });
const etat = signal<Etat | null>(null);

@Component({ template: '' })
class Page {
  constructor() {
    toasterRetours(erreur, info);
    annoncerEtat(etat);
  }
}

function monter() {
  TestBed.configureTestingModule({ providers: [MessageService] });
  const add = vi.spyOn(TestBed.inject(MessageService), 'add');
  const fixture = TestBed.createComponent(Page);
  fixture.detectChanges();
  const tick = () => fixture.detectChanges();
  return { add, tick };
}

describe('retours en toasts', () => {
  it('ne rejoue pas le message laissé par une visite précédente, puis toaste chaque nouveau retour', () => {
    erreur.set('Ancienne erreur');
    info.set(null);
    etat.set(null);
    const { add, tick } = monter();
    expect(add).not.toHaveBeenCalled();

    erreur.set('Solde insuffisant.');
    tick();
    erreur.set('Solde insuffisant.'); // même motif redit : nouveau toast
    tick();
    info.set('Enregistré.');
    tick();
    expect(add.mock.calls.map(([m]) => [m.severity, m.detail])).toEqual([
      ['error', 'Solde insuffisant.'],
      ['error', 'Solde insuffisant.'],
      ['success', 'Enregistré.'],
    ]);
  });

  it('état durable : annoncé à l’arrivée, pas rejoué au rechargement du même texte', () => {
    erreur.set(null);
    etat.set({ gravite: 'warn', texte: 'Le retrait est fermé.' });
    const { add, tick } = monter();
    etat.set(null); // rechargement
    tick();
    etat.set({ gravite: 'warn', texte: 'Le retrait est fermé.' });
    tick();
    expect(add).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'warn', detail: 'Le retrait est fermé.' }));
  });
});
