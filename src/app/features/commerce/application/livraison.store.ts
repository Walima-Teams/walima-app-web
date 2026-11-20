import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { ZoneLivraison } from '../../catalogue/data-access/catalogue.api';
import { Livraison, LivraisonApi } from '../data-access/livraison.api';

/** Communes de Conakry proposées en un clic (décision du 19/11). */
export const COMMUNES_CONAKRY = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto'] as const;
/** Mêmes bornes que `LivraisonDto` du serveur. */
export const ZONES_MAX = 20;
export const PRIX_MAX = 1_000_000;
const NOM_MAX = 60;

const cle = (nom: string) => nom.trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');

/** Même contrôle que le serveur (`zonesValides`), pour dire le motif avant l'envoi. Null = valide. */
export function refusLivraison(l: Livraison): string | null {
  if (l.zones.length > ZONES_MAX) return `Au plus ${ZONES_MAX} zones de livraison.`;
  const vus = new Set<string>();
  for (const z of l.zones) {
    const nom = z.nom.trim();
    if (!nom) return 'Chaque zone a un nom.';
    if (nom.length > NOM_MAX) return `Le nom « ${nom.slice(0, 20)}… » dépasse ${NOM_MAX} caractères.`;
    if (vus.has(cle(nom))) return `La zone « ${nom} » est en double.`;
    vus.add(cle(nom));
    if (!Number.isInteger(z.prix) || z.prix < 0 || z.prix > PRIX_MAX) {
      return `Le prix de « ${nom} » doit être un nombre entier de GNF, de 0 à 1 000 000.`;
    }
  }
  if (l.active && !l.zones.length) return 'Ajoutez au moins une zone pour proposer la livraison.';
  return null;
}

/** Livraison du marchand : zones et prix (28.24c), réglée dans Mon commerce (35.8). */
@Injectable({ providedIn: 'root' })
export class LivraisonStore {
  private readonly api = inject(LivraisonApi);
  private readonly _livraison = signal<Livraison | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast
  private readonly _info = signal<string | null>(null, { equal: () => false });
  private readonly _occupe = signal(false);

  readonly livraison = this._livraison.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly info = this._info.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(): Promise<void> {
    await this.executer(async () => this._livraison.set(await firstValueFrom(this.api.lire())));
  }

  /** Enregistre la livraison telle que saisie (noms nettoyés). Rend vrai si c'est fait. */
  async enregistrer(active: boolean, zones: ZoneLivraison[]): Promise<boolean> {
    const l = { active, zones: zones.map((z) => ({ nom: z.nom.trim().replace(/\s+/g, ' '), prix: Number(z.prix) })) };
    const refus = refusLivraison(l);
    if (refus) {
      this._erreur.set(refus);
      return false;
    }
    return this.executer(async () => {
      this._livraison.set(await firstValueFrom(this.api.changer(l)));
      this._info.set(active ? 'Livraison enregistrée : vos clients la voient dans le panier.' : 'Livraison coupée : vos clients ne voient plus que le retrait.');
    });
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
