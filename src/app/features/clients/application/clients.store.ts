import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ClientsApi, PageClients } from '../data-access/clients.api';

/** Fichier clients du commerce : recherche et pages calculées par le serveur. */
@Injectable({ providedIn: 'root' })
export class ClientsStore {
  private readonly api = inject(ClientsApi);
  private readonly _donnees = signal<PageClients | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);
  private recherche = '';

  readonly donnees = this._donnees.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly pages = computed(() => {
    const d = this._donnees();
    return d ? Math.max(1, Math.ceil(d.nombre / d.limit)) : 1;
  });

  async charger(q = '', page = 1): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const recherche = q.trim();
      this._donnees.set(await firstValueFrom(this.api.lire(recherche, page)));
      this.recherche = recherche;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }

  /** Page voisine de la recherche affichée (pas celle en cours de saisie). */
  async aller(page: number): Promise<void> {
    if (page < 1 || page > this.pages()) return;
    await this.charger(this.recherche, page);
  }
}
