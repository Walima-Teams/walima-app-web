import { GroupeComplet } from '../data-access/tontines.api';
import { enLigne } from './tontines.store';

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

describe('enLigne', () => {
  it('montre ma cotisation due, montant converti en nombre', () => {
    const l = enLigne(groupe(['pending']), 'moi');
    expect(l.due).toEqual({ montant: 50000, echeance: '2026-12-01T00:00:00.000Z' });
    expect(l.montant).toBe(50000);
    expect(l.beneficiaire).toBe('Awa');
  });

  it("ne montre rien de dû si j'ai payé ou si la cotisation est celle d'un autre", () => {
    expect(enLigne(groupe(['paid', 'pending']), 'moi').due).toBeNull();
  });

  it('accepte un groupe sans tour en cours', () => {
    const l = enLigne({ groupe: groupe([]).groupe, tourEnCours: null }, 'moi');
    expect(l.tour).toBeNull();
    expect(l.due).toBeNull();
  });
});
