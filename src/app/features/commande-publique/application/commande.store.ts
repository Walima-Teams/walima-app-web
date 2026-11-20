import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CatalogueStore } from '../../catalogue/application/catalogue.store';
import { ChoixLivraison, Commande, CommandeApi, Destinataire, LigneCommande, champsDestinataire } from '../data-access/commande.api';

/** Le serveur refuse au-delà de 99 par produit (`LigneCommandeDto`). */
export const QUANTITE_MAX = 99;

/** Ligne du panier : la photo sert seulement à l'affichage (28.23), elle ne part pas au serveur. */
export type LignePanier = LigneCommande & { photo: string | null };

/** Clé d'une ligne : le produit et, s'il en a, sa combinaison. */
export function cleLigne(l: { produitId: string; varianteId?: string }): string {
  return l.varianteId ?? l.produitId;
}

function memeLigne(l: LignePanier, produitId: string, varianteId?: string): boolean {
  return l.produitId === produitId && (l.varianteId ?? undefined) === (varianteId ?? undefined);
}

/**
 * Panier du catalogue public et suivi de la commande (sans compte).
 *
 * Clé d'idempotence : une par panier. Elle est gardée si l'envoi se perd
 * (réseau, erreur 5xx) : le réessai retombe sur la même commande, donc un seul
 * débit. Elle est jetée quand le panier change ou que le serveur refuse (4xx),
 * sinon le serveur rendrait l'ancienne commande au lieu de la nouvelle.
 */
@Injectable({ providedIn: 'root' })
export class CommandeStore {
  private readonly api = inject(CommandeApi);
  private readonly catalogue = inject(CatalogueStore);
  private readonly _lignes = signal<LignePanier[]>([]);
  private readonly _commande = signal<Commande | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);
  private merchantId: string | null = null;
  private cle: string | null = null;
  private empreinte: string | null = null;

  readonly lignes = this._lignes.asReadonly();
  readonly commande = this._commande.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly total = computed(() => this._lignes().reduce((s, l) => s + l.prix * l.quantite, 0));
  readonly nombre = computed(() => this._lignes().reduce((s, l) => s + l.quantite, 0));

  /** Un autre commerce = un autre panier. */
  ouvrir(merchantId: string): void {
    if (this.merchantId === merchantId) return;
    this.merchantId = merchantId;
    this.changerPanier([]);
  }

  /** 35.4 : une ligne par combinaison (deux tailles = deux lignes) ; sans `varianteId` = produit sans variante. */
  quantite(produitId: string, varianteId?: string): number {
    return this._lignes().find((l) => memeLigne(l, produitId, varianteId))?.quantite ?? 0;
  }

  /** Ajoute `combien` (1 par défaut, depuis la fiche produit) sans dépasser `QUANTITE_MAX`. */
  ajouter(
    p: { id: string; nom: string; prix: number; photo?: string | null; varianteId?: string; variante?: string },
    combien = 1,
  ): void {
    const n = this.quantite(p.id, p.varianteId);
    const q = Math.min(QUANTITE_MAX, n + Math.max(1, Math.floor(combien) || 1));
    if (q === n) return;
    const variante = p.varianteId ? { varianteId: p.varianteId, variante: p.variante } : {};
    this.changerPanier(
      n
        ? this._lignes().map((l) => (memeLigne(l, p.id, p.varianteId) ? { ...l, quantite: q } : l))
        : [...this._lignes(), { produitId: p.id, nom: p.nom, prix: p.prix, quantite: q, photo: p.photo ?? null, ...variante }],
    );
  }

  enlever(produitId: string, varianteId?: string): void {
    this.changerPanier(
      this._lignes()
        .map((l) => (memeLigne(l, produitId, varianteId) ? { ...l, quantite: l.quantite - 1 } : l))
        .filter((l) => l.quantite > 0),
    );
  }

  /** Rend l'id de la commande créée, ou null (message dans `erreur`). */
  async commander(
    nom: string,
    telephone: string,
    choix: ChoixLivraison = { mode: 'retrait' },
    destinataire: Destinataire | null = null,
  ): Promise<string | null> {
    const merchantId = this.merchantId;
    if (!merchantId || !this._lignes().length || this._occupe()) return null;
    const demande = {
      nom: nom.trim(),
      telephone: telephone.trim(),
      ...champsDestinataire(destinataire),
      lignes: this._lignes().map((l) => ({
        produitId: l.produitId,
        quantite: l.quantite,
        ...(l.varianteId ? { varianteId: l.varianteId } : {}),
      })),
      ...(choix.mode === 'livraison'
        ? { mode: choix.mode, zone: choix.zone, adresse: choix.adresse?.trim(), fraisAttendus: choix.fraisAttendus }
        : { mode: choix.mode }),
    };
    // Une autre demande (zone, adresse, numéro…) = une autre clé : sinon le
    // serveur rendrait l'ancienne commande, avec l'ancienne zone et ses frais.
    const empreinte = JSON.stringify(demande);
    if (empreinte !== this.empreinte) this.cle = null;
    this.empreinte = empreinte;
    this.cle ??= crypto.randomUUID();
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const c = await firstValueFrom(this.api.commander(merchantId, { ...demande, cleIdempotence: this.cle }));
      this._commande.set(c);
      this.changerPanier([]);
      return c.id;
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status >= 400 && e.status < 500) {
        this.cle = null;
        // Produit (ou variante, 35.4) retiré entre-temps : on l'ôte du panier, le client recommence.
        const retires: unknown = e.error?.produits;
        if (e.error?.code === 'PRODUIT_INDISPONIBLE' && Array.isArray(retires)) {
          this._lignes.set(this._lignes().filter((l) => !retires.includes(cleLigne(l))));
          this._erreur.set(
            "Un produit n'est plus disponible : il a été retiré de votre panier. Rien n'a été débité. Vérifiez le total et recommencez.",
          );
          return null;
        }
        // 28.24c : livraison changée par le marchand pendant que la boutique était ouverte :
        // on relit ses zones (le panier garde la zone si elle existe encore).
        const code: unknown = e.error?.code;
        if (code === 'FRAIS_CHANGES' || code === 'ZONE_INCONNUE' || code === 'LIVRAISON_INDISPONIBLE') {
          try {
            await this.catalogue.relirePublic(merchantId);
          } catch {
            // La boutique n'a pas pu être relue : le message du serveur suffit, rien n'a été débité.
          }
          this._erreur.set(
            code === 'FRAIS_CHANGES' ? 'Le prix de la livraison a changé : vérifiez le total. Rien n’a été débité.' : messageDErreur(e),
          );
          return null;
        }
      }
      this._erreur.set(
        e instanceof HttpErrorResponse && (e.status === 0 || e.status >= 500)
          ? "La commande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez : vous ne serez débité qu'une fois."
          : messageDErreur(e),
      );
      return null;
    } finally {
      this._occupe.set(false);
    }
  }

  /** Relit la commande (le serveur la passe à payée dès que le paiement est confirmé). */
  async suivre(id: string): Promise<void> {
    try {
      this._commande.set(await firstValueFrom(this.api.suivre(id)));
      this._erreur.set(null);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  private changerPanier(lignes: LignePanier[]): void {
    this._lignes.set(lignes);
    this.cle = null;
  }
}
