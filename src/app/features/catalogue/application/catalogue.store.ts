import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { CommerceApi } from '../../commerce/data-access/commerce.api';
import {
  Caracteristique,
  CatalogueApi,
  CataloguePublic,
  Categorie,
  ChampsProduit,
  ChampsVariantes,
  Couverture,
  FicheProduit,
  PhotoProduit,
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

/** Saisie de la fiche d'un produit en mode « Modifier » (28.22c) ; nombres tels que tapés. */
export interface SaisieFiche {
  nom: string;
  prix: string | number;
  /** Vide = stock non suivi. */
  stock: string | number;
  remiseType: 'aucune' | 'pourcentage' | 'montant';
  remiseValeur: string | number;
  description: string;
  categorieId: string | null;
  caracteristiques: Caracteristique[];
  pointsForts: string[];
}

/** Mêmes bornes que `ModifierProduitDto` du serveur. */
export const CARACTERISTIQUES_MAX = 6;
export const POINTS_FORTS_MAX = 10;
export const NOTE_MAX = 200;

/** Entier tapé entre `min` et `max`, sinon `null`. */
function entier(v: string | number, min: number, max: number): number | null {
  const t = String(v).trim();
  const n = Number(t);
  return t !== '' && Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/**
 * Champs à envoyer pour la saisie (lignes vides ignorées, textes nettoyés),
 * ou le motif du refus : les mêmes contrôles que le serveur, dits avant l'envoi.
 */
export function champsFiche(s: SaisieFiche): ChampsProduit | string {
  const nom = s.nom.trim();
  if (nom.length < 2 || nom.length > 80) return 'Le nom du produit fait de 2 à 80 caractères.';
  const prix = entier(s.prix, 1, 1_000_000_000);
  if (prix === null) return 'Le prix est un nombre entier de GNF, de 1 à 1 milliard.';
  const stockVide = String(s.stock).trim() === '';
  const stock = stockVide ? null : entier(s.stock, 0, 1_000_000);
  if (!stockVide && stock === null) return 'Le stock est un nombre entier d’unités, de 0 à 1 000 000 (vide = non suivi).';
  let remise: ChampsProduit['remise'] = null;
  if (s.remiseType === 'pourcentage') {
    const v = entier(s.remiseValeur, 1, 99);
    if (v === null) return 'La remise en pourcentage va de 1 à 99 %.';
    remise = { type: 'pourcentage', valeur: v };
  } else if (s.remiseType === 'montant') {
    const v = entier(s.remiseValeur, 1, prix - 1);
    if (v === null) return 'La remise est un montant entier de GNF, inférieur au prix du produit.';
    remise = { type: 'montant', valeur: v };
  }
  const description = s.description.trim();
  if (description.length > 500) return 'La description fait au plus 500 caractères.';
  const caracteristiques = s.caracteristiques
    .map((k) => ({ libelle: k.libelle.trim(), valeur: k.valeur.trim() }))
    .filter((k) => k.libelle || k.valeur);
  if (caracteristiques.some((k) => !k.libelle || !k.valeur)) return 'Chaque caractéristique a un libellé et une valeur.';
  if (caracteristiques.length > CARACTERISTIQUES_MAX) return `Au plus ${CARACTERISTIQUES_MAX} caractéristiques.`;
  if (caracteristiques.some((k) => k.libelle.length > 30 || k.valeur.length > 60)) {
    return 'Une caractéristique : 30 caractères au plus pour le libellé, 60 pour la valeur.';
  }
  const pointsForts = s.pointsForts.map((p) => p.trim()).filter(Boolean);
  if (pointsForts.length > POINTS_FORTS_MAX) return `Au plus ${POINTS_FORTS_MAX} points forts.`;
  if (pointsForts.some((p) => p.length > 80)) return 'Un point fort fait au plus 80 caractères.';
  return { nom, prix, stock, remise, description, categorieId: s.categorieId, caracteristiques, pointsForts };
}

/** 35.2 : mêmes plafonds que le back (`variantes.ts`). */
export const TAILLES_MAX = 20;
export const COULEURS_MAX = 12;

/** Grilles toutes faites (US-1) : on coche ce qu'on a. */
export const GRILLES_TAILLES: readonly { nom: string; tailles: readonly string[] }[] = [
  { nom: 'Vêtements', tailles: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { nom: 'Pointures', tailles: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'] },
  { nom: 'Enfants', tailles: ['2 ans', '4 ans', '6 ans', '8 ans', '10 ans', '12 ans', '14 ans'] },
];

/** Palette nommée (US-3), renommable une fois choisie ; teinte nulle = imprimé (la pastille montre la photo). */
export const PALETTE: readonly { nom: string; teinte: string | null }[] = [
  { nom: 'Noir', teinte: '#1A1A1A' },
  { nom: 'Blanc', teinte: '#FFFFFF' },
  { nom: 'Gris', teinte: '#9E9E9E' },
  { nom: 'Beige', teinte: '#D8C3A5' },
  { nom: 'Marron', teinte: '#795548' },
  { nom: 'Rouge', teinte: '#D32F2F' },
  { nom: 'Rose', teinte: '#EC6FA5' },
  { nom: 'Orange', teinte: '#F57C00' },
  { nom: 'Jaune', teinte: '#FBC02D' },
  { nom: 'Vert', teinte: '#388E3C' },
  { nom: 'Bleu', teinte: '#1E5BD8' },
  { nom: 'Bleu marine', teinte: '#1A237E' },
  { nom: 'Violet', teinte: '#7B1FA2' },
  { nom: 'Doré', teinte: '#C9A227' },
  { nom: 'Wax', teinte: null },
  { nom: 'Multicolore', teinte: null },
];

/** Une taille en cours de saisie : `cle` stable dans l'écran, `id` du serveur (nul = nouvelle). */
export interface SaisieTaille {
  cle: string;
  id: string | null;
  nom: string;
  active: boolean;
}

export interface SaisieCouleur<P> extends SaisieTaille {
  teinte: string | null;
  photos: P[];
}

/** Variantes en cours de saisie ; `P` = forme d'une photo (panneau à l'écran, clé ou fichier à l'envoi). */
export interface SaisieVariantes<P = PhotoAEnregistrer> {
  tailles: SaisieTaille[];
  couleurs: SaisieCouleur<P>[];
  prixParVariante: boolean;
  stockParVariante: boolean;
  /** Par `cleCase` ; vide = prix du produit, ou stock illimité. */
  cases: Record<string, { prix: string | number; stock: string | number }>;
}

/** Variantes prêtes à envoyer : photos des couleurs encore à déposer. */
export type VariantesAEnvoyer = Omit<ChampsVariantes, 'couleurs'> & {
  couleurs: (Omit<ChampsVariantes['couleurs'][number], 'photos'> & { photos: PhotoAEnregistrer[] })[];
};

export function cleCase(taille: string | null, couleur: string | null): string {
  return `${taille ?? ''}|${couleur ?? ''}`;
}

/** Les combinaisons dans l'ordre du serveur (tailles puis couleurs) ; un axe vide compte pour une case. */
export function combinaisons<P>(s: SaisieVariantes<P>): { cle: string; taille: SaisieTaille | null; couleur: SaisieCouleur<P> | null }[] {
  if (!s.tailles.length && !s.couleurs.length) return [];
  const ts = s.tailles.length ? s.tailles : [null];
  const cs = s.couleurs.length ? s.couleurs : [null];
  return ts.flatMap((taille) => cs.map((couleur) => ({ cle: cleCase(taille?.cle ?? null, couleur?.cle ?? null), taille, couleur })));
}

/** « M · Rouge », « M » ou « Rouge ». */
export function libelleVariante(taille: { nom: string } | null, couleur: { nom: string } | null): string {
  return [taille?.nom.trim(), couleur?.nom.trim()].filter(Boolean).join(' · ');
}

/**
 * La saisie d'un produit enregistré (clés = ids du serveur). Un prix de variante
 * égal à celui du produit revient vide : il suivra le prix du produit.
 */
export function saisieVariantes<P>(p: Produit | null, photos: (ph: PhotoProduit[]) => P[]): SaisieVariantes<P> {
  const cases: SaisieVariantes<P>['cases'] = {};
  for (const v of p?.variantes ?? []) {
    const prix = Number(v.prix);
    cases[cleCase(v.tailleId, v.couleurId)] = { prix: prix === Number(p?.prix) ? '' : prix, stock: v.stock ?? '' };
  }
  return {
    tailles: (p?.tailles ?? []).map((t) => ({ cle: t.id, id: t.id, nom: t.nom, active: t.active })),
    couleurs: (p?.couleurs ?? []).map((c) => ({ cle: c.id, id: c.id, nom: c.nom, active: c.active, teinte: c.teinte, photos: photos(c.photos) })),
    prixParVariante: !!p?.prixParVariante,
    stockParVariante: !!p?.stockParVariante,
    cases,
  };
}

/** Champs de variantes à envoyer, ou le motif du refus (mêmes contrôles que le serveur). */
export function champsVariantes(s: SaisieVariantes): VariantesAEnvoyer | string {
  if (s.tailles.length > TAILLES_MAX) return `Au plus ${TAILLES_MAX} tailles par produit.`;
  if (s.couleurs.length > COULEURS_MAX) return `Au plus ${COULEURS_MAX} couleurs par produit.`;
  for (const [liste, quoi, max] of [[s.tailles, 'taille', 20], [s.couleurs, 'couleur', 30]] as const) {
    const vus = new Set<string>();
    for (const x of liste) {
      const nom = x.nom.trim();
      if (!nom) return `Donnez un nom à chaque ${quoi}.`;
      if (nom.length > max) return `Le nom d’une ${quoi} fait au plus ${max} caractères (« ${nom} »).`;
      const cle = nom.toLocaleLowerCase('fr');
      if (vus.has(cle)) return `« ${nom} » figure deux fois.`;
      vus.add(cle);
    }
  }
  const tropDePhotos = s.couleurs.find((c) => c.photos.length > PHOTOS_MAX);
  if (tropDePhotos) return `${PHOTOS_MAX} photos au plus pour la couleur « ${tropDePhotos.nom.trim()} ».`;
  const axes = s.tailles.length > 0 || s.couleurs.length > 0;
  const prixPar = axes && s.prixParVariante;
  const stockPar = axes && s.stockParVariante;
  const champs: VariantesAEnvoyer = {
    tailles: s.tailles.map((t) => ({ ...(t.id ? { id: t.id } : {}), nom: t.nom.trim(), active: t.active })),
    couleurs: s.couleurs.map((c) => ({ ...(c.id ? { id: c.id } : {}), nom: c.nom.trim(), teinte: c.teinte, active: c.active, photos: c.photos })),
    prixParVariante: prixPar,
    stockParVariante: stockPar,
  };
  if (!prixPar && !stockPar) return champs;
  const variantes: NonNullable<VariantesAEnvoyer['variantes']> = [];
  for (const { cle, taille, couleur } of combinaisons(s)) {
    const saisie = s.cases[cle] ?? { prix: '', stock: '' };
    const v: (typeof variantes)[number] = { taille: taille?.nom.trim() ?? null, couleur: couleur?.nom.trim() ?? null };
    if (prixPar) {
      const vide = String(saisie.prix).trim() === '';
      v.prix = vide ? null : entier(saisie.prix, 1, 1_000_000_000);
      if (v.prix === null && !vide) return `Prix de « ${libelleVariante(taille, couleur)} » : un nombre entier de GNF, de 1 à 1 milliard (vide = prix du produit).`;
    }
    if (stockPar) {
      const vide = String(saisie.stock).trim() === '';
      v.stock = vide ? null : entier(saisie.stock, 0, 1_000_000);
      if (v.stock === null && !vide) return `Stock de « ${libelleVariante(taille, couleur)} » : un nombre entier d’unités, de 0 à 1 000 000 (vide = illimité).`;
    }
    variantes.push(v);
  }
  return { ...champs, variantes };
}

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
  private readonly _fiche = signal<FicheProduit | null>(null);

  readonly fiche = this._fiche.asReadonly();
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
  enregistrer(
    id: string | null,
    champs: Omit<ChampsProduit, 'photos'>,
    photos: PhotoAEnregistrer[],
    variantes?: VariantesAEnvoyer,
  ): Promise<boolean> {
    return this.ecrire(async () => {
      const [cles, v] = await Promise.all([this.deposerTout(photos), this.deposerVariantes(variantes)]);
      const envoi: ChampsProduit = { ...champs, ...v, photos: cles };
      await firstValueFrom(id ? this.api.modifier(id, envoi) : this.api.creer(envoi));
    });
  }

  /** Fiche d'un produit (28.22c), avec les catégories pour le nom et le choix. La fiche précédente n'est jamais montrée. */
  chargerFiche(id: string): Promise<void> {
    this._fiche.set(null);
    return this.executer(async () => {
      const [fiche, categories] = await Promise.all([
        firstValueFrom(this.api.fiche(id)),
        firstValueFrom(this.api.mesCategories()),
      ]);
      this._fiche.set(fiche);
      this._categories.set(categories);
    });
  }

  /**
   * Enregistre la fiche ouverte (nouvelles photos déposées d'abord, si `photos` est donné) ;
   * la fiche et la grille prennent le produit rendu par le serveur, sans relecture.
   */
  enregistrerFiche(champs: ChampsProduit, photos?: PhotoAEnregistrer[], variantes?: VariantesAEnvoyer): Promise<boolean> {
    const f = this._fiche();
    if (!f) return Promise.resolve(false);
    let ok = false;
    return this.executer(async () => {
      const [cles, v] = photos || variantes ? await Promise.all([photos && this.deposerTout(photos), this.deposerVariantes(variantes)]) : [];
      const envoi: ChampsProduit = { ...champs, ...v, ...(cles ? { photos: cles } : {}) };
      const p = await firstValueFrom(this.api.modifier(f.id, envoi));
      // Seuls les morceaux propres à la fiche sont gardés : un produit qui perd ses variantes n'en garde aucune trace.
      this._fiche.update((x) =>
        x?.id === p.id ? { ...p, statistiques: x.statistiques, dernieresCommandes: x.dernieresCommandes, notes: x.notes } : x,
      );
      this._produits.update((l) => l.map((q) => (q.id === p.id ? p : q)));
      ok = true;
    }).then(() => ok);
  }

  /** Rappel daté sur le produit ouvert ; `echeance` = date et heure choisies. */
  ajouterNote(texte: string, echeance: Date): Promise<boolean> {
    const f = this._fiche();
    if (!f) return Promise.resolve(false);
    let ok = false;
    return this.executer(async () => {
      const t = texte.trim();
      if (!t || t.length > NOTE_MAX) throw new Refus(`Le rappel fait de 1 à ${NOTE_MAX} caractères.`);
      if (Number.isNaN(echeance.getTime())) throw new Refus('Choisissez la date et l’heure du rappel.');
      const n = await firstValueFrom(this.api.ajouterNote(f.id, t, echeance.toISOString()));
      this._fiche.update((x) => (x?.id === f.id ? { ...x, notes: [...x.notes, n] } : x));
      ok = true;
    }).then(() => ok);
  }

  supprimerNote(noteId: string): Promise<boolean> {
    const f = this._fiche();
    if (!f) return Promise.resolve(false);
    let ok = false;
    return this.executer(async () => {
      await firstValueFrom(this.api.supprimerNote(f.id, noteId));
      this._fiche.update((x) => (x?.id === f.id ? { ...x, notes: x.notes.filter((n) => n.id !== noteId) } : x));
      ok = true;
    }).then(() => ok);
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

  /** Clés dans l'ordre donné : les fichiers sont vérifiés puis déposés en parallèle. */
  private deposerTout(photos: PhotoAEnregistrer[]): Promise<string[]> {
    const refus = photos.filter((p): p is File => typeof p !== 'string').map(refusPhoto).find((r) => r);
    if (refus) throw new Refus(refus);
    if (photos.length > PHOTOS_MAX) throw new Refus(`${PHOTOS_MAX} photos au plus par produit.`);
    return Promise.all(photos.map((p) => (typeof p === 'string' ? p : this.deposer(p))));
  }

  /** Les nouvelles photos des couleurs déposées (toutes en parallèle), remplacées par leurs clés. */
  private async deposerVariantes(v?: VariantesAEnvoyer): Promise<ChampsVariantes | undefined> {
    if (!v) return undefined;
    const couleurs = await Promise.all(v.couleurs.map(async (c) => ({ ...c, photos: await this.deposerTout(c.photos) })));
    return { ...v, couleurs };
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
