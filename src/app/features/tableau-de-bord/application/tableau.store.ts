import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ATraiter, StatsPlateforme } from '../data-access/tableau.model';
import { TableauApi } from '../data-access/tableau.api';

const LIBELLES: Record<string, string> = {
  kyc: "Vérifications d'identité",
  commerces: 'Commerces à revoir',
  montees: 'Commerces montés',
  signales: 'Commerces signalés',
  alertes: 'Alertes ouvertes',
  paiementsMisDeCote: 'Paiements mis de côté',
  pieces: 'Pièces en attente',
  haussesPlafond: 'Hausses de plafond',
  documentsTontine: 'Documents de tontine',
  reclamations: 'Réclamations ouvertes',
};

const GROUPES = [
  { titre: 'Vérifications', cles: ['kyc', 'pieces', 'documentsTontine', 'haussesPlafond'] },
  { titre: 'Commerces', cles: ['commerces', 'montees', 'signales'] },
  { titre: 'Risques et paiements', cles: ['alertes', 'paiementsMisDeCote'] },
  { titre: 'Support', cles: ['reclamations'] },
];

export interface GroupeATraiter {
  titre: string;
  items: FileATraiter[];
  total: number;
}

export interface FileATraiter {
  cle: string;
  libelle: string;
  nombre: number;
  /** Part de la plus longue file, de 0 à 100, pour la barre. */
  part: number;
}

/** Couche applicative : charge les deux sources et prépare ce que la page affiche. */
@Injectable({ providedIn: 'root' })
export class TableauStore {
  private readonly api = inject(TableauApi);
  private readonly _stats = signal<StatsPlateforme | null>(null);
  private readonly _aTraiter = signal<ATraiter | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _charge = signal(false);

  readonly stats = this._stats.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly charge = this._charge.asReadonly();
  readonly rapportNuit = computed(() => this._aTraiter()?.rapportNuit ?? null);

  /** Part des comptes actifs, en pourcentage entier ; 0 sans compte. */
  readonly partActifs = computed(() => {
    const s = this._stats();
    return s && s.totalUsers > 0 ? Math.round((s.activeUsers / s.totalUsers) * 100) : 0;
  });

  readonly files = computed<FileATraiter[]>(() => {
    const compteurs = this._aTraiter()?.compteurs ?? {};
    const max = Math.max(1, ...Object.values(compteurs));
    return Object.entries(compteurs)
      .map(([cle, nombre]) => ({
        cle,
        libelle: LIBELLES[cle] ?? cle,
        nombre,
        part: Math.round((nombre / max) * 100),
      }))
      .sort((a, b) => b.nombre - a.nombre);
  });

  /** Les files rangées par domaine ; un domaine sans file pour ce rôle disparaît. */
  readonly groupes = computed<GroupeATraiter[]>(() => {
    const files = this.files();
    const rangees = new Set<string>();
    const groupes = GROUPES.map((g) => {
      const items = g.cles
        .map((cle) => files.find((f) => f.cle === cle))
        .filter((f): f is FileATraiter => !!f);
      items.forEach((f) => rangees.add(f.cle));
      return { titre: g.titre, items, total: items.reduce((s, f) => s + f.nombre, 0) };
    });
    const autres = files.filter((f) => !rangees.has(f.cle));
    if (autres.length) {
      groupes.push({ titre: 'Autres', items: autres, total: autres.reduce((s, f) => s + f.nombre, 0) });
    }
    return groupes.filter((g) => g.items.length > 0);
  });

  readonly totalATraiter = computed(() => this.files().reduce((somme, f) => somme + f.nombre, 0));

  async charger(): Promise<void> {
    this._charge.set(true);
    this._erreur.set(null);
    try {
      const [stats, aTraiter] = await Promise.all([
        firstValueFrom(this.api.stats()),
        firstValueFrom(this.api.aTraiter()),
      ]);
      this._stats.set(stats);
      this._aTraiter.set(aTraiter);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._charge.set(false);
    }
  }
}
