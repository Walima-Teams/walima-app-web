import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommerceApi } from '../../commerce/data-access/commerce.api';
import {
  CatalogueApi,
  CataloguePublic,
  Categorie,
  ChampsProduit,
  Couverture,
  Produit,
} from '../data-access/catalogue.api';

/** Lien public à partager : même origine que l'app web, route `/c/:id`. */
export function lienPublic(origine: string, merchantId: string): string {
  return `${origine}/c/${merchantId}`;
}

/** Mêmes limites que le back (28.21a) : 5 photos, JPEG/PNG/WebP, 5 Mo chacune. */
export const PHOTOS_MAX = 5;
export const POIDS_PHOTO_MAX = 5 * 1024 * 1024;
export const TYPES_PHOTO = ['image/jpeg', 'image/png', 'image/webp'];

/** Motif du refus d'une photo, ou `null` si elle est acceptable. */
export function refusPhoto(f: { name: string; type: string; size: number }): string | null {
  if (!TYPES_PHOTO.includes(f.type)) return `« ${f.name} » n'est pas une photo JPEG, PNG ou WebP.`;
  if (f.size > POIDS_PHOTO_MAX) return `« ${f.name} » dépasse 5 Mo.`;
  if (f.size === 0) return `« ${f.name} » est vide.`;
  return null;
}

/** Photo du panneau : déjà sur le stockage (clé) ou nouveau fichier à déposer à l'enregistrement. */
export type PhotoAEnregistrer = string | File;

/** Motif écrit pour le marchand : affiché tel quel (les autres erreurs passent par `messageDErreur`). */
class Refus extends Error {}

/** État du catalogue du marchand (écran privé) et du catalogue public (lien partagé). */
@Injectable({ providedIn: 'root' })
export class CatalogueStore {
  private readonly api = inject(CatalogueApi);
  private readonly stockage = inject(CommerceApi);
  private readonly _produits = signal<Produit[]>([]);
  private readonly _categories = signal<Categorie[]>([]);
  private readonly _commerceId = signal<string | null>(null);
  private readonly _public = signal<CataloguePublic | null>(null);
  private readonly _couverture = signal<Couverture>({ cle: null, url: null });
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _occupe = signal(false);

  readonly produits = this._produits.asReadonly();
  readonly categories = this._categories.asReadonly();
  readonly commerceId = this._commerceId.asReadonly();
  readonly catalogue = this._public.asReadonly();
  readonly couverture = this._couverture.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly lien = computed(() => {
    const id = this._commerceId();
    return id ? lienPublic(location.origin, id) : null;
  });

  charger(): Promise<void> {
    return this.executer(async () => {
      const [id, produits, categories, couverture] = await Promise.all([
        firstValueFrom(this.api.monCommerceId()),
        firstValueFrom(this.api.mesProduits()),
        firstValueFrom(this.api.mesCategories()),
        firstValueFrom(this.api.maCouverture()),
      ]);
      this._commerceId.set(id);
      this._produits.set(produits);
      this._categories.set(categories);
      this._couverture.set(couverture);
    });
  }

  /** Nouvelle couverture (déposée comme une photo de produit, mêmes limites) ou `null` pour la retirer. */
  changerCouverture(fichier: File | null): Promise<boolean> {
    let ok = false;
    return this.executer(async () => {
      if (fichier) {
        const refus = refusPhoto(fichier);
        if (refus) throw new Refus(refus);
      }
      const cle = fichier ? await this.deposer(fichier) : null;
      this._couverture.set(await firstValueFrom(this.api.changerCouverture(cle)));
      ok = true;
    }).then(() => ok);
  }

  /**
   * Crée (`id` nul) ou modifie un produit : dépose d'abord les nouveaux fichiers (en parallèle),
   * puis envoie les clés dans l'ordre affiché, la première étant la principale.
   */
  enregistrer(id: string | null, champs: Omit<ChampsProduit, 'photos'>, photos: PhotoAEnregistrer[]): Promise<boolean> {
    return this.ecrire(async () => {
      const refus = photos.filter((p): p is File => typeof p !== 'string').map(refusPhoto).find((r) => r);
      if (refus) throw new Refus(refus);
      if (photos.length > PHOTOS_MAX) throw new Refus(`${PHOTOS_MAX} photos au plus par produit.`);
      const cles = await Promise.all(photos.map((p) => (typeof p === 'string' ? p : this.deposer(p))));
      const envoi: ChampsProduit = { ...champs, photos: cles };
      await firstValueFrom(id ? this.api.modifier(id, envoi) : this.api.creer(envoi));
    });
  }

  modifier(id: string, champs: ChampsProduit): Promise<boolean> {
    return this.ecrire(() => firstValueFrom(this.api.modifier(id, champs)));
  }

  creerCategorie(nom: string): Promise<boolean> {
    return this.ecrireCategories(this.api.creerCategorie(nom.trim()), false);
  }

  renommerCategorie(id: string, nom: string): Promise<boolean> {
    return this.ecrireCategories(this.api.renommerCategorie(id, nom.trim()), false);
  }

  /** Les produits de la catégorie restent, sans catégorie : on les relit aussi. */
  supprimerCategorie(id: string): Promise<boolean> {
    return this.ecrireCategories(this.api.supprimerCategorie(id), true);
  }

  /** Déjà chargé pour ce commerce (passage de la grille à une fiche) : rien n'est relu. */
  chargerPublic(merchantId: string): Promise<void> {
    if (this._public()?.commerce.id === merchantId) return Promise.resolve();
    this._public.set(null);
    return this.executer(async () => this._public.set(await firstValueFrom(this.api.public(merchantId))));
  }

  /** 28.24c : relit la boutique sans la vider (zones et prix de livraison changés). */
  async relirePublic(merchantId: string): Promise<void> {
    this._public.set(await firstValueFrom(this.api.public(merchantId)));
  }

  private async deposer(f: File): Promise<string> {
    const { url, key } = await firstValueFrom(this.api.urlPhoto(f.type, f.size));
    try {
      await firstValueFrom(this.stockage.deposer(url, f));
    } catch {
      throw new Refus(`La photo « ${f.name} » n'a pas pu être envoyée. Vérifie la connexion et réessaie.`);
    }
    return key;
  }

  private async ecrire(action: () => Promise<unknown>): Promise<boolean> {
    let ok = false;
    await this.executer(async () => {
      await action();
      this._produits.set(await firstValueFrom(this.api.mesProduits()));
      ok = true;
    });
    return ok;
  }

  private async ecrireCategories(appel: Observable<unknown>, relireProduits: boolean): Promise<boolean> {
    let ok = false;
    await this.executer(async () => {
      await firstValueFrom(appel);
      const [categories, produits] = await Promise.all([
        firstValueFrom(this.api.mesCategories()),
        relireProduits ? firstValueFrom(this.api.mesProduits()) : Promise.resolve(this._produits()),
      ]);
      this._categories.set(categories);
      this._produits.set(produits);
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
      this._erreur.set(e instanceof Refus ? e.message : messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
