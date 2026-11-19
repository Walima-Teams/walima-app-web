import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { FormatExport, PageVentes, VentesApi } from '../data-access/ventes.api';

export const PAR_PAGE = 20;

const JOUR = /^\d{4}-\d{2}-\d{2}$/;

/** Jour local AAAA-MM-JJ (pas toISOString : il passerait en UTC). */
export function jourLocal(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const j = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${j}`;
}

/** Une erreur d'export arrive en Blob : on relit le JSON pour garder le motif du serveur. */
async function motifExport(e: unknown): Promise<string> {
  if (e instanceof HttpErrorResponse && e.error instanceof Blob) {
    try {
      const m = JSON.parse(await e.error.text())?.message;
      if (Array.isArray(m)) return m.join(' ');
      if (typeof m === 'string') return m;
    } catch {
      /* corps illisible : message neutre ci-dessous */
    }
  }
  return messageDErreur(e);
}

/** Ventes du marchand sur une période : liste paginée et fichiers d'export. */
@Injectable({ providedIn: 'root' })
export class VentesStore {
  private readonly api = inject(VentesApi);
  private readonly _donnees = signal<PageVentes | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);
  private periode = { du: '', au: '' };

  readonly donnees = this._donnees.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly pages = computed(() => Math.max(1, Math.ceil((this._donnees()?.nombre ?? 0) / PAR_PAGE)));

  /** Charge une page ; refus local si la période est incomplète ou inversée. */
  async charger(du: string, au: string, page = 1): Promise<void> {
    if (!JOUR.test(du) || !JOUR.test(au)) return this.refuser('Choisissez les deux dates.');
    if (du > au) return this.refuser('La date de début doit précéder la date de fin.');
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      this._donnees.set(await firstValueFrom(this.api.lire(du, au, page, PAR_PAGE)));
      this.periode = { du, au };
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }

  /** Page voisine de la période affichée (pas celle en cours de saisie). */
  async aller(page: number): Promise<void> {
    if (page < 1 || page > this.pages()) return;
    await this.charger(this.periode.du, this.periode.au, page);
  }

  /** Télécharge la période AFFICHÉE : le total du fichier est celui de l'écran. */
  async exporter(format: FormatExport): Promise<Blob | null> {
    if (!this.periode.du) return null;
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      return await firstValueFrom(this.api.exporter(format, this.periode.du, this.periode.au));
    } catch (e) {
      this._erreur.set(await motifExport(e));
      return null;
    } finally {
      this._occupe.set(false);
    }
  }

  nomFichier(format: FormatExport): string {
    return `ventes-${this.periode.du}-${this.periode.au}.${format}`;
  }

  private refuser(message: string): void {
    this._erreur.set(message);
  }
}
