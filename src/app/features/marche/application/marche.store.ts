import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { QUANTITE_MAX } from '../../commande-publique/application/commande.store';
import { Destinataire, ModeCommande, champsDestinataire } from '../../commande-publique/data-access/commande.api';
import {
  AccueilMarche,
  BoutiqueMarche,
  CommerceMarche,
  CriteresMarche,
  MarcheApi,
  PanierPaye,
  PartDemande,
  ProduitTrouve,
  adresseDe,
} from '../data-access/marche.api';

/** Le serveur refuse au-delà (`MAX_COMMERCES_PANIER`). */
export const COMMERCES_MAX = 10;
export type OngletMarche = 'produits' | 'boutiques';
const CLE_STOCKAGE = 'walima_marche_panier';

export interface LigneMarche {
  produitId: string;
  nom: string;
  prix: number;
  quantite: number;
  /** Affichage seulement : ne part pas au serveur. */
  photo: string | null;
}

/** Les produits d'un commerce dans le panier. */
export interface PartPanier {
  commerce: CommerceMarche;
  lignes: LigneMarche[];
}

export interface ChoixPart {
  mode: ModeCommande;
  zone: string;
}

export const sousTotal = (p: PartPanier): number => p.lignes.reduce((s, l) => s + l.prix * l.quantite, 0);

/** Retrait si le commerce ne livre pas (ou plus), quel que soit le choix gardé. */
export function choixDe(p: PartPanier, choix: Record<string, ChoixPart>): ChoixPart {
  const c = choix[p.commerce.id];
  return p.commerce.livraison && c?.mode === 'livraison' ? c : { mode: 'retrait', zone: '' };
}

/** Prix de la zone choisie (indicatif : le serveur le relit et refuse s'il a changé). */
export function fraisDe(p: PartPanier, choix: Record<string, ChoixPart>): number {
  const c = choixDe(p, choix);
  if (c.mode !== 'livraison') return 0;
  return Number(p.commerce.livraison?.zones.find((z) => z.nom === c.zone)?.prix ?? 0);
}

/** Les parts envoyées au serveur : une par commerce, sans prix (relus côté serveur). */
export function partsDemande(parts: PartPanier[], choix: Record<string, ChoixPart>): PartDemande[] {
  return parts.map((p) => {
    const c = choixDe(p, choix);
    return {
      merchantId: p.commerce.id,
      lignes: p.lignes.map((l) => ({ produitId: l.produitId, quantite: l.quantite })),
      ...(c.mode === 'livraison'
        ? { mode: 'livraison' as const, zone: c.zone, fraisAttendus: fraisDe(p, choix) }
        : { mode: 'retrait' as const }),
    };
  });
}

/** Panier relu du navigateur : on écarte tout ce qui n'a pas la bonne forme. */
function relirePanier(): PartPanier[] {
  try {
    const brut: unknown = JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? '[]');
    if (!Array.isArray(brut)) return [];
    return brut
      .filter((p) => typeof p?.commerce?.id === 'string' && Array.isArray(p.lignes))
      .map((p) => ({
        commerce: p.commerce,
        lignes: p.lignes.filter(
          (l: LigneMarche) => typeof l?.produitId === 'string' && Number.isInteger(l.quantite) && l.quantite > 0 && l.quantite <= QUANTITE_MAX,
        ),
      }))
      .filter((p) => p.lignes.length)
      .slice(0, COMMERCES_MAX);
  } catch {
    return [];
  }
}

/**
 * Le marché (28.19) : chercher un produit entre les commerces, un panier à
 * plusieurs commerces (gardé dans le navigateur), payé en une fois.
 *
 * Clé d'idempotence comme `CommandeStore` : gardée si l'envoi se perd (réessai
 * = même panier, un seul débit), jetée si le panier ou la demande change ou si
 * le serveur refuse (4xx).
 */
@Injectable({ providedIn: 'root' })
export class MarcheStore {
  private readonly api = inject(MarcheApi);
  private readonly _criteres = signal<CriteresMarche>({});
  private readonly _onglet = signal<OngletMarche>('produits');
  private readonly _resultats = signal<ProduitTrouve[]>([]);
  private readonly _suivante = signal(false);
  private readonly _boutiques = signal<BoutiqueMarche[]>([]);
  private readonly _suivanteBoutiques = signal(false);
  private readonly _totaux = signal<{ produits: number; boutiques: number } | null>(null);
  private readonly _accueil = signal<AccueilMarche | null>(null);
  private readonly _enCours = signal(0);
  private readonly _parts = signal<PartPanier[]>(relirePanier());
  private readonly _choix = signal<Record<string, ChoixPart>>({});
  private readonly _panier = signal<PanierPaye | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);
  /** Dernière page reçue de chaque onglet (0 = rien encore). */
  private page = 0;
  private pageBoutiques = 0;
  private boutiquesDemandees = false;
  private accueilEnCours = false;
  /** Change à chaque nouvelle demande : une réponse d'une demande d'avant est jetée. */
  private generation = 0;
  private cle: string | null = null;
  private empreinte: string | null = null;

  readonly criteres = this._criteres.asReadonly();
  readonly onglet = this._onglet.asReadonly();
  readonly resultats = this._resultats.asReadonly();
  readonly suivante = this._suivante.asReadonly();
  readonly boutiques = this._boutiques.asReadonly();
  readonly suivanteBoutiques = this._suivanteBoutiques.asReadonly();
  readonly totaux = this._totaux.asReadonly();
  readonly accueil = this._accueil.asReadonly();
  readonly chargement = computed(() => this._enCours() > 0);
  /** Un critère qui réduit la liste (le tri seul ne compte pas). */
  readonly filtre = computed(() => Object.keys(adresseDe({ ...this._criteres(), tri: undefined })).length > 0);
  readonly parts = this._parts.asReadonly();
  readonly choix = this._choix.asReadonly();
  readonly panier = this._panier.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();
  readonly adresse = signal('');
  readonly nombre = computed(() => this._parts().reduce((s, p) => s + p.lignes.reduce((n, l) => n + l.quantite, 0), 0));
  readonly total = computed(() => this._parts().reduce((s, p) => s + sousTotal(p) + fraisDe(p, this._choix()), 0));
  /** Une adresse n'est demandée que si au moins un commerce livre. */
  readonly livraisonDemandee = computed(() => this._parts().some((p) => choixDe(p, this._choix()).mode === 'livraison'));

  /**
   * La page suit son adresse (35.7) : à l'arrivée et à chaque critère changé,
   * elle passe les critères lus. Rayons et mises en avant sont lus une fois ;
   * la liste n'est relue que si les critères changent (ou si rien n'est encore là).
   */
  async ouvrir(c: CriteresMarche = {}): Promise<void> {
    // Décidé avant de lancer : la lecture de l'accueil met déjà `chargement` à vrai.
    const change = JSON.stringify(adresseDe(c)) !== JSON.stringify(adresseDe(this._criteres()));
    const lister = change || (!this._totaux() && !this.chargement());
    if (change) this._criteres.set(c);
    await Promise.all([this._accueil() || this.accueilEnCours ? null : this.lireAccueil(), lister ? this.relancer() : null]);
  }

  /** Un filtre changé avant l'arrivée de l'accueil ne le redemande pas. */
  private async lireAccueil(): Promise<void> {
    this.accueilEnCours = true;
    try {
      await this.lire(null, this.api.accueil(), (a) => this._accueil.set(a));
    } finally {
      this.accueilEnCours = false;
    }
  }

  /** Message de la page (saisie refusée avant tout envoi). */
  signaler(message: string | null): void {
    this._erreur.set(message);
  }

  /** L'onglet Boutiques n'est lu qu'à sa première ouverture. */
  async changerOnglet(o: OngletMarche): Promise<void> {
    this._onglet.set(o);
    if (o === 'boutiques' && !this.boutiquesDemandees) await this.lireBoutiques(this.generation);
  }

  /** « Voir plus » : les 24 suivants de l'onglet ouvert, ajoutés en dessous. */
  async suite(): Promise<void> {
    if (this.chargement()) return;
    if (this._onglet() === 'produits') {
      if (this._suivante()) await this.lireProduits(this.generation);
    } else if (this._suivanteBoutiques()) {
      await this.lireBoutiques(this.generation);
    }
  }

  private async relancer(): Promise<void> {
    const gen = ++this.generation;
    this.page = 0;
    this.pageBoutiques = 0;
    this.boutiquesDemandees = false;
    this._resultats.set([]);
    this._boutiques.set([]);
    this._suivante.set(false);
    this._suivanteBoutiques.set(false);
    this._totaux.set(null);
    await Promise.all([this.lireProduits(gen), this._onglet() === 'boutiques' ? this.lireBoutiques(gen) : null]);
  }

  private async lireProduits(gen: number): Promise<void> {
    await this.lire(gen, this.api.rechercher(this._criteres(), this.page + 1), (r) => {
      this.page = r.page;
      this._resultats.update((l) => [...l, ...r.produits]);
      this._suivante.set(r.suivante);
      this._totaux.set({ produits: r.total, boutiques: r.totalBoutiques });
    });
  }

  private async lireBoutiques(gen: number): Promise<void> {
    this.boutiquesDemandees = true;
    const ok = await this.lire(gen, this.api.boutiques(this._criteres(), this.pageBoutiques + 1), (r) => {
      this.pageBoutiques = r.page;
      this._boutiques.update((l) => [...l, ...r.boutiques]);
      this._suivanteBoutiques.set(r.suivante);
    });
    // Première page perdue : rouvrir l'onglet la redemande.
    if (!ok) this.boutiquesDemandees = this.pageBoutiques > 0;
  }

  /**
   * Rend false seulement si la demande en cours a échoué (message dans `erreur`).
   * `gen` null : ne dépend pas des critères (accueil), jamais périmée.
   */
  private async lire<T>(gen: number | null, requete: Observable<T>, recu: (r: T) => void): Promise<boolean> {
    const aJour = () => gen === null || gen === this.generation;
    this._enCours.update((n) => n + 1);
    this._erreur.set(null);
    try {
      const r = await firstValueFrom(requete);
      if (aJour()) recu(r);
      return true;
    } catch (e) {
      if (!aJour()) return true;
      this._erreur.set(messageDErreur(e));
      return false;
    } finally {
      this._enCours.update((n) => n - 1);
    }
  }

  quantite(produitId: string): number {
    for (const p of this._parts()) {
      const l = p.lignes.find((x) => x.produitId === produitId);
      if (l) return l.quantite;
    }
    return 0;
  }

  /** Le panier ne garde du commerce que ce qu'il faut pour la livraison (pas la note). */
  ajouter(p: Omit<ProduitTrouve, 'commerce'> & { commerce: CommerceMarche }): void {
    const parts = this._parts();
    const part = parts.find((x) => x.commerce.id === p.commerce.id);
    if (!part && parts.length >= COMMERCES_MAX) {
      this._erreur.set(`Un panier compte au plus ${COMMERCES_MAX} commerces : payez celui-ci, puis commencez-en un autre.`);
      return;
    }
    const n = this.quantite(p.id);
    if (n >= QUANTITE_MAX) return;
    const ligne: LigneMarche = { produitId: p.id, nom: p.nom, prix: p.prixRemise, quantite: n + 1, photo: p.photo };
    this.changerPanier(
      part
        ? parts.map((x) =>
            x === part
              ? { commerce: p.commerce, lignes: n ? x.lignes.map((l) => (l.produitId === p.id ? ligne : l)) : [...x.lignes, ligne] }
              : x,
          )
        : [...parts, { commerce: p.commerce, lignes: [ligne] }],
    );
  }

  enlever(produitId: string): void {
    this.changerPanier(
      this._parts()
        .map((p) => ({
          ...p,
          lignes: p.lignes
            .map((l) => (l.produitId === produitId ? { ...l, quantite: l.quantite - 1 } : l))
            .filter((l) => l.quantite > 0),
        }))
        .filter((p) => p.lignes.length),
    );
  }

  choisir(merchantId: string, choix: Partial<ChoixPart>): void {
    const avant = this._choix()[merchantId] ?? { mode: 'retrait', zone: '' };
    this._choix.set({ ...this._choix(), [merchantId]: { ...avant, ...choix } });
  }

  /** Rend l'id du panier créé, ou null (message dans `erreur`). */
  async commander(nom: string, telephone: string, destinataire: Destinataire | null = null): Promise<string | null> {
    const parts = this._parts();
    if (!parts.length || this._occupe()) return null;
    const sansZone = parts.find((p) => choixDe(p, this._choix()).mode === 'livraison' && !choixDe(p, this._choix()).zone);
    if (sansZone) {
      this._erreur.set(`Choisissez la zone de livraison de « ${sansZone.commerce.nom} ».`);
      return null;
    }
    const livraison = this.livraisonDemandee();
    const demande = {
      nom: nom.trim(),
      telephone: telephone.trim(),
      ...champsDestinataire(destinataire),
      ...(livraison ? { adresse: this.adresse().trim() } : {}),
      parts: partsDemande(parts, this._choix()),
    };
    const empreinte = JSON.stringify(demande);
    if (empreinte !== this.empreinte) this.cle = null;
    this.empreinte = empreinte;
    this.cle ??= crypto.randomUUID();
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const panier = await firstValueFrom(this.api.commander({ ...demande, cleIdempotence: this.cle }));
      this._panier.set(panier);
      this.changerPanier([]);
      return panier.id;
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status >= 400 && e.status < 500) {
        this.cle = null;
        const code: unknown = e.error?.code;
        const retires: unknown = e.error?.produits;
        if (code === 'PRODUIT_INDISPONIBLE' && Array.isArray(retires)) {
          retires.forEach((id) => this.retirer(String(id)));
          this._erreur.set(
            "Un produit n'est plus disponible : il a été retiré de votre panier. Rien n'a été débité. Vérifiez le total et recommencez.",
          );
          return null;
        }
        // Le prix de la zone a changé chez le marchand : on prend le nouveau, le client revoit le total.
        if (code === 'FRAIS_CHANGES' && typeof e.error?.merchantId === 'string' && Number.isFinite(e.error?.prix)) {
          this.nouveauPrixDeZone(e.error.merchantId, Number(e.error.prix));
        }
      }
      this._erreur.set(
        e instanceof HttpErrorResponse && (e.status === 0 || e.status >= 500)
          ? "Le panier n'a pas pu être envoyé. Vérifiez votre connexion et réessayez : vous ne serez débité qu'une fois."
          : messageDErreur(e),
      );
      return null;
    } finally {
      this._occupe.set(false);
    }
  }

  /** Relit le panier payé (le serveur le passe à payé dès que le paiement est confirmé). */
  async suivre(id: string): Promise<void> {
    try {
      this._panier.set(await firstValueFrom(this.api.suivre(id)));
      this._erreur.set(null);
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  private retirer(produitId: string): void {
    this.changerPanier(
      this._parts()
        .map((p) => ({ ...p, lignes: p.lignes.filter((l) => l.produitId !== produitId) }))
        .filter((p) => p.lignes.length),
    );
  }

  private nouveauPrixDeZone(merchantId: string, prix: number): void {
    const zone = this._choix()[merchantId]?.zone;
    this._parts.set(
      this._parts().map((p) =>
        p.commerce.id === merchantId && p.commerce.livraison
          ? {
              ...p,
              commerce: {
                ...p.commerce,
                livraison: { zones: p.commerce.livraison.zones.map((z) => (z.nom === zone ? { ...z, prix } : z)) },
              },
            }
          : p,
      ),
    );
    this.garder();
  }

  private changerPanier(parts: PartPanier[]): void {
    this._parts.set(parts);
    this.cle = null;
    this.garder();
  }

  private garder(): void {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify(this._parts()));
    } catch {
      // Stockage plein ou refusé : le panier vit seulement dans la page.
    }
  }
}
