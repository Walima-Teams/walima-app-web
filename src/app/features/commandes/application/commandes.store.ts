import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommandesApi, PageCommandes } from '../data-access/commandes.api';

/** Commandes payées du marchand, avec leur suivi (28.24c ; la livraison est dans `LivraisonStore` depuis 35.8). */
@Injectable({ providedIn: 'root' })
export class CommandesStore {
  private readonly api = inject(CommandesApi);
  private readonly _page = signal<PageCommandes | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false });
  private readonly _occupe = signal(false);

  readonly page = this._page.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly pages = computed(() => {
    const p = this._page();
    return p ? Math.max(1, Math.ceil(p.total / p.parPage)) : 1;
  });

  async charger(page = 1): Promise<void> {
    await this.executer(async () => this._page.set(await firstValueFrom(this.api.commandes(page))));
  }

  async aller(page: number): Promise<void> {
    if (page < 1 || page > this.pages()) return;
    await this.executer(async () => this._page.set(await firstValueFrom(this.api.commandes(page))));
  }

  /** Fait avancer le suivi d'une commande à livrer ; la ligne prend l'étape rendue par le serveur. */
  async avancer(id: string, suivi: 'en_livraison' | 'livree'): Promise<void> {
    if (this._occupe()) return;
    const fait = await this.executer(async () => {
      const r = await firstValueFrom(this.api.avancer(id, suivi));
      const p = this._page();
      if (p) this._page.set({ ...p, commandes: p.commandes.map((c) => (c.id === id ? { ...c, suivi: r.suivi } : c)) });
      this._info.set(r.suivi === 'livree' ? 'Commande marquée livrée.' : 'Commande marquée en livraison.');
    });
    // Refus (déjà plus avancée, ailleurs) : relire la page pour montrer l'étape réelle.
    const p = this._page();
    if (!fait && p) {
      await this.executer(async () => this._page.set(await firstValueFrom(this.api.commandes(p.page))));
    }
  }

  private async executer(f: () => Promise<void>): Promise<boolean> {
    if (this._occupe()) return false;
    this._occupe.set(true);
    try {
      await f();
      return true;
    } catch (e) {
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._occupe.set(false);
    }
  }
}
