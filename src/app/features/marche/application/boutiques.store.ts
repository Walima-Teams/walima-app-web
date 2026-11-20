import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { BoutiqueMarche, CriteresMarche, MarcheApi, adresseDe } from '../data-access/marche.api';

/**
 * « Toutes les boutiques » (35.7) : la liste publique des boutiques, Pro
 * d'abord, filtrée par lieu ; « Voir plus » ajoute la page suivante.
 * Fourni par la page : rien ne reste en mémoire quand on la quitte.
 */
@Injectable()
export class BoutiquesStore {
  private readonly api = inject(MarcheApi);
  private readonly _criteres = signal<CriteresMarche>({});
  private readonly _boutiques = signal<BoutiqueMarche[]>([]);
  private readonly _total = signal<number | null>(null);
  private readonly _suivante = signal(false);
  private readonly _chargement = signal(false);
  private readonly _erreur = signal<string | null>(null);
  private page = 0;
  /** Change à chaque nouvelle demande : une réponse d'une demande d'avant est jetée. */
  private generation = 0;

  readonly criteres = this._criteres.asReadonly();
  readonly boutiques = this._boutiques.asReadonly();
  readonly total = this._total.asReadonly();
  readonly suivante = this._suivante.asReadonly();
  readonly chargement = this._chargement.asReadonly();
  readonly erreur = this._erreur.asReadonly();

  /** Mêmes critères qu'avant et liste déjà lue : rien n'est relu. */
  async ouvrir(c: CriteresMarche): Promise<void> {
    if (this._total() !== null && JSON.stringify(adresseDe(c)) === JSON.stringify(adresseDe(this._criteres()))) return;
    this._criteres.set(c);
    this.page = 0;
    this._boutiques.set([]);
    this._total.set(null);
    this._suivante.set(false);
    await this.lire(++this.generation);
  }

  async suite(): Promise<void> {
    if (!this._chargement() && this._suivante()) await this.lire(this.generation);
  }

  private async lire(gen: number): Promise<void> {
    this._chargement.set(true);
    this._erreur.set(null);
    try {
      const r = await firstValueFrom(this.api.boutiques(this._criteres(), this.page + 1));
      if (gen !== this.generation) return;
      this.page = r.page;
      this._boutiques.update((l) => [...l, ...r.boutiques]);
      this._suivante.set(r.suivante);
      this._total.set(r.total);
    } catch (e) {
      if (gen === this.generation) this._erreur.set(messageDErreur(e));
    } finally {
      if (gen === this.generation) this._chargement.set(false);
    }
  }
}
