import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CatalogueApi, CataloguePublic, Produit } from '../data-access/catalogue.api';

/** Lien public à partager : même origine que l'app web, route `/c/:id`. */
export function lienPublic(origine: string, merchantId: string): string {
  return `${origine}/c/${merchantId}`;
}

/** État du catalogue du marchand (écran privé) et du catalogue public (lien partagé). */
@Injectable({ providedIn: 'root' })
export class CatalogueStore {
  private readonly api = inject(CatalogueApi);
  private readonly _produits = signal<Produit[]>([]);
  private readonly _commerceId = signal<string | null>(null);
  private readonly _public = signal<CataloguePublic | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly produits = this._produits.asReadonly();
  readonly commerceId = this._commerceId.asReadonly();
  readonly catalogue = this._public.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly lien = computed(() => {
    const id = this._commerceId();
    return id ? lienPublic(location.origin, id) : null;
  });

  charger(): Promise<void> {
    return this.executer(async () => {
      this._commerceId.set(await firstValueFrom(this.api.monCommerceId()));
      this._produits.set(await firstValueFrom(this.api.mesProduits()));
    });
  }

  creer(nom: string, prix: number): Promise<boolean> {
    return this.ecrire(() => this.api.creer(nom.trim(), prix));
  }

  modifier(id: string, champs: { nom?: string; prix?: number; active?: boolean }): Promise<boolean> {
    return this.ecrire(() => this.api.modifier(id, champs));
  }

  chargerPublic(merchantId: string): Promise<void> {
    this._public.set(null);
    return this.executer(async () => this._public.set(await firstValueFrom(this.api.public(merchantId))));
  }

  private async ecrire(appel: () => ReturnType<CatalogueApi['creer']>): Promise<boolean> {
    let ok = false;
    await this.executer(async () => {
      await firstValueFrom(appel());
      this._produits.set(await firstValueFrom(this.api.mesProduits()));
      ok = true;
    });
    return ok;
  }

  private async executer(action: () => Promise<void>): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      await action();
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
