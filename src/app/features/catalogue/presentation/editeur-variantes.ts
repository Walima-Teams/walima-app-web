import { Component, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { annoncer } from '../../../shared/retours';
import {
  COULEURS_MAX,
  GRILLES_TAILLES,
  PALETTE,
  PHOTOS_MAX,
  SaisieTaille,
  SaisieVariantes,
  TAILLES_MAX,
  combinaisons,
  libelleVariante,
  refusPhoto,
  saisieVariantes,
} from '../application/catalogue.store';
import { Produit } from '../data-access/catalogue.api';
import { PhotoPanneau, libererApercus, photoNouvelle, photosAEditer, photosAEnregistrer } from './editeur-photos';

let suivant = 0;
const cleDe = (nom: string) => nom.trim().toLocaleLowerCase('fr');

/** Les variantes d'un produit enregistré, prêtes à éditer (photos des couleurs en panneaux). */
export function variantesAEditer(p: Produit | null): SaisieVariantes<PhotoPanneau> {
  return saisieVariantes(p, photosAEditer);
}

/** Ce que le store vérifie et dépose : fichiers nouveaux ou clés, dans l'ordre affiché. */
export function variantesAEnregistrer(s: SaisieVariantes<PhotoPanneau>): SaisieVariantes {
  return { ...s, couleurs: s.couleurs.map((c) => ({ ...c, photos: photosAEnregistrer(c.photos) })) };
}

/** Empreinte de la saisie (pour « rien n'a changé » et « abandonner ? »). */
export function empreinteVariantes(s: SaisieVariantes<PhotoPanneau>): string {
  return JSON.stringify({ ...s, couleurs: s.couleurs.map((c) => ({ ...c, photos: c.photos.map((ph) => ph.id) })) });
}

export function libererVariantes(s: SaisieVariantes<PhotoPanneau>): void {
  for (const c of s.couleurs) libererApercus(c.photos);
}

/**
 * Tailles et couleurs d'un produit (35.2, US-1 à US-10) : grilles toutes faites et tailles libres,
 * palette renommable, photos par couleur, désactivation, prix et stock par combinaison.
 */
@Component({
  selector: 'app-editeur-variantes',
  imports: [FormsModule, InputTextModule, ToggleSwitchModule],
  template: `
    <fieldset class="va-bloc">
      <legend class="wl-label">Tailles ({{ saisie().tailles.length }} sur {{ taillesMax }})</legend>
      <span class="wl-aide">Choisissez une grille et touchez les tailles que vous avez, ou ajoutez une taille libre.</span>
      <div class="va-onglets" role="group" aria-label="Grille de tailles">
        @for (g of grilles; track g.nom; let i = $index) {
          <button type="button" [attr.aria-pressed]="grille() === i" (click)="grille.set(i)">{{ g.nom }}</button>
        }
      </div>
      <div class="va-puces" role="group" [attr.aria-label]="'Tailles ' + grilles[grille()].nom">
        @for (nom of grilles[grille()].tailles; track nom) {
          <button type="button" class="va-puce" [attr.aria-pressed]="aTaille(nom)" (click)="basculerTailleGrille(nom)">{{ nom }}</button>
        }
      </div>
      <div class="va-libre">
        <input pInputText #libre maxlength="20" placeholder="Ex. Taille unique" aria-label="Taille libre" (keydown.enter)="$event.preventDefault(); ajouterTailleLibre(libre)" />
        <button type="button" class="va-lien" (click)="ajouterTailleLibre(libre)">Ajouter la taille</button>
      </div>
      @if (saisie().tailles.length) {
        <ul class="va-liste">
          @for (t of saisie().tailles; track t.cle) {
            <li class="va-ligne" [class.va-inactive]="!t.active">
              <input pInputText class="va-nom" maxlength="20" [attr.aria-label]="'Nom de la taille ' + t.nom" [value]="t.nom" (input)="renommer('tailles', t.cle, $event)" />
              <label class="va-actif">
                <p-toggleswitch [ngModel]="t.active" (ngModelChange)="activer('tailles', t.cle, $event)" [ariaLabel]="'Taille ' + t.nom + ' disponible'" />
                <span>{{ t.active ? 'Disponible' : 'Désactivée' }}</span>
              </label>
              <button type="button" class="va-icone" [attr.aria-label]="'Retirer la taille ' + t.nom" (click)="retirer('tailles', t.cle)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </li>
          }
        </ul>
      }
    </fieldset>

    <fieldset class="va-bloc">
      <legend class="wl-label">Couleurs ({{ saisie().couleurs.length }} sur {{ couleursMax }})</legend>
      <span class="wl-aide">Touchez une couleur pour l'ajouter ; vous pouvez ensuite la renommer et lui donner ses photos.</span>
      <div class="va-palette" role="group" aria-label="Palette de couleurs">
        @for (c of palette; track c.nom) {
          <button type="button" class="va-teinte" [attr.aria-pressed]="aCouleur(c.nom)" [attr.aria-label]="c.nom" [title]="c.nom" (click)="basculerCouleur(c)">
            <span class="va-rond" [class.va-imprime]="!c.teinte" [style.background-color]="c.teinte"></span>
            <span class="va-teinte-nom">{{ c.nom }}</span>
          </button>
        }
      </div>
      @if (saisie().couleurs.length) {
        <ul class="va-liste">
          @for (c of saisie().couleurs; track c.cle) {
            <li class="va-couleur" [class.va-inactive]="!c.active">
              <div class="va-ligne">
                <span class="va-rond" [class.va-imprime]="!c.teinte && !c.photos[0]?.apercu" [style.background-color]="c.teinte"
                      [style.background-image]="!c.teinte && c.photos[0]?.apercu ? 'url(' + c.photos[0].apercu + ')' : null" aria-hidden="true"></span>
                <input pInputText class="va-nom" maxlength="30" [attr.aria-label]="'Nom de la couleur ' + c.nom" [value]="c.nom" (input)="renommer('couleurs', c.cle, $event)" />
                <label class="va-actif">
                  <p-toggleswitch [ngModel]="c.active" (ngModelChange)="activer('couleurs', c.cle, $event)" [ariaLabel]="'Couleur ' + c.nom + ' disponible'" />
                  <span>{{ c.active ? 'Disponible' : 'Désactivée' }}</span>
                </label>
                <button type="button" class="va-icone" [attr.aria-label]="'Retirer la couleur ' + c.nom" (click)="retirer('couleurs', c.cle)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
              <ul class="va-photos" [attr.aria-label]="'Photos de la couleur ' + c.nom">
                @for (ph of c.photos; track ph.id; let i = $index) {
                  <li class="va-photo">
                    @if (ph.apercu) { <img [src]="ph.apercu" [alt]="c.nom + ', photo ' + (i + 1)" (error)="masquer($event)" /> }
                    <button type="button" [attr.aria-label]="'Retirer la photo ' + (i + 1) + ' de ' + c.nom" (click)="retirerPhoto(c.cle, i)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    </button>
                  </li>
                }
                @if (c.photos.length < photosMax) {
                  <li>
                    <label class="va-ajout-photo">
                      <input type="file" class="va-cache" accept="image/jpeg,image/png,image/webp" multiple (change)="ajouterPhotos(c.cle, $event)" />
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                      <span class="va-sr">Ajouter des photos pour {{ c.nom }}</span>
                    </label>
                  </li>
                }
              </ul>
            </li>
          }
        </ul>
      }
    </fieldset>

    @if (lignes().length) {
      <fieldset class="va-bloc">
        <legend class="wl-label">Prix et stock par variante</legend>
        <label class="va-interrupteur">
          <p-toggleswitch [ngModel]="saisie().prixParVariante" (ngModelChange)="regler('prixParVariante', $event)" ariaLabel="Prix différent selon la variante" />
          <span>Prix différent selon la variante</span>
        </label>
        <label class="va-interrupteur">
          <p-toggleswitch [ngModel]="saisie().stockParVariante" (ngModelChange)="regler('stockParVariante', $event)" ariaLabel="Compter le stock par variante" />
          <span>Compter le stock par variante</span>
        </label>
        @if (saisie().prixParVariante || saisie().stockParVariante) {
          <span class="wl-aide">
            @if (saisie().prixParVariante) { Prix vide = prix du produit{{ prixProduit() ? ' (' + gnf(prixProduit()!) + ' GNF)' : '' }}. }
            @if (saisie().stockParVariante) { Stock vide = illimité ; à 0, la variante n'est plus proposée. }
          </span>
          <table class="va-table">
            <thead>
              <tr>
                <th scope="col">Variante</th>
                @if (saisie().prixParVariante) { <th scope="col">Prix (GNF)</th> }
                @if (saisie().stockParVariante) { <th scope="col">Stock</th> }
              </tr>
            </thead>
            <tbody>
              @for (l of lignes(); track l.cle) {
                <tr [class.va-inactive]="!l.active">
                  <th scope="row"><span class="va-libelle">{{ l.libelle }}</span>@if (!l.active) { <span class="va-note">désactivée</span> }</th>
                  @if (saisie().prixParVariante) {
                    <td>
                      <input pInputText type="number" min="1" max="1000000000" step="1" inputmode="numeric" [placeholder]="prixProduit() ?? ''"
                             [attr.aria-label]="'Prix de ' + l.libelle" [value]="l.prix" (input)="changerCase(l.cle, 'prix', $event)" />
                      @if (lettres(l.prix); as t) { <span class="va-lettres">{{ t }}</span> }
                    </td>
                  }
                  @if (saisie().stockParVariante) {
                    <td>
                      <input pInputText type="number" min="0" max="1000000" step="1" inputmode="numeric" placeholder="Illimité"
                             [attr.aria-label]="'Stock de ' + l.libelle" [value]="l.stock" (input)="changerCase(l.cle, 'stock', $event)" />
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        }
      </fieldset>
    }
  `,
  styles: `
    :host { display: grid; gap: 1.1rem; min-width: 0; }
    .va-bloc { display: grid; gap: .6rem; min-width: 0; margin: 0; padding: 0; border: 0; }
    .va-onglets { display: inline-flex; flex-wrap: wrap; justify-self: start; padding: .2rem; background: var(--wl-fond); border-radius: 999px; }
    .va-onglets button { padding: .35rem .85rem; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-texte-doux); background: none; border: 0; border-radius: 999px; cursor: pointer; }
    .va-onglets button[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); }
    .va-puces { display: flex; flex-wrap: wrap; gap: .45rem; }
    .va-puce { min-width: 2.75rem; padding: .4rem .7rem; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-texte-doux); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .5rem; cursor: pointer; transition: color .2s, border-color .2s, background .2s; }
    .va-puce:hover { color: var(--wl-bleu); border-color: var(--wl-bleu-vif); }
    .va-puce[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); border-color: var(--wl-bleu); }
    .va-libre { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
    .va-libre input { flex: 1 1 10rem; min-width: 0; }
    .va-lien { padding: 0; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-bleu); background: none; border: 0; border-radius: .25rem; cursor: pointer; }
    .va-lien:hover { text-decoration: underline; }
    .va-liste { display: grid; gap: .5rem; margin: 0; padding: 0; list-style: none; }
    .va-ligne { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; min-width: 0; }
    .va-nom { flex: 1 1 7rem; min-width: 0; }
    .va-actif, .va-interrupteur { display: inline-flex; align-items: center; gap: .5rem; font-size: .8125rem; color: var(--wl-texte-doux); cursor: pointer; }
    .va-interrupteur { font-size: .875rem; font-weight: 600; color: var(--wl-texte); }
    .va-actif span { min-width: 5.5rem; }
    .va-inactive .va-nom, .va-inactive .va-libelle { color: var(--wl-discret); text-decoration: line-through; }
    .va-icone { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; color: var(--wl-texte-doux); background: transparent; border: 1px solid var(--wl-bordure); border-radius: .5rem; cursor: pointer; transition: color .2s, border-color .2s; }
    .va-icone:hover { color: var(--wl-danger); border-color: var(--wl-danger); }
    .va-icone svg { width: 1.05rem; height: 1.05rem; }
    .va-palette { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.6rem, 1fr)); gap: .4rem; }
    .va-teinte { display: grid; justify-items: center; gap: .3rem; padding: .45rem .25rem; font: inherit; background: none; border: 2px solid transparent; border-radius: .6rem; cursor: pointer; }
    .va-teinte:hover { background: var(--wl-fond); }
    .va-teinte[aria-pressed='true'] { background: var(--wl-fond-2); border-color: var(--wl-bleu); }
    .va-teinte-nom { font-size: .7rem; line-height: 1.2; text-align: center; color: var(--wl-texte-doux); }
    .va-rond { flex: none; width: 1.9rem; height: 1.9rem; background-position: center; background-size: cover; border: 1px solid var(--wl-bordure); border-radius: 999px; }
    /* Imprimé sans photo : motif de pagne (couleurs du produit, pas de l'interface). */
    .va-imprime { background-image: repeating-conic-gradient(#F57C00 0 25%, #1E5BD8 0 50%, #FBC02D 0 75%, #388E3C 0 100%); background-size: .8rem .8rem; }
    .va-couleur { display: grid; gap: .5rem; padding: .7rem; background: var(--wl-fond); border-radius: .75rem; }
    .va-photos { display: flex; flex-wrap: wrap; gap: .45rem; margin: 0; padding: 0; list-style: none; }
    .va-photo { position: relative; width: 3.5rem; height: 3.5rem; overflow: hidden; background: var(--wl-fond-2); border-radius: .5rem; }
    .va-photo img { width: 100%; height: 100%; object-fit: cover; }
    .va-photo button { position: absolute; right: .15rem; top: .15rem; display: grid; place-items: center; width: 1.4rem; height: 1.4rem; padding: 0; color: var(--wl-nuit); background: rgb(255 255 255 / .92); border: 0; border-radius: 999px; cursor: pointer; }
    .va-photo svg { width: .8rem; height: .8rem; }
    .va-ajout-photo { position: relative; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; box-sizing: border-box; color: var(--wl-texte-doux); background: var(--wl-surface); border: 2px dashed var(--wl-bordure); border-radius: .5rem; cursor: pointer; transition: color .2s, border-color .2s; }
    .va-ajout-photo:hover { color: var(--wl-bleu); border-color: var(--wl-bleu); }
    .va-ajout-photo:focus-within { box-shadow: var(--wl-focus); }
    .va-ajout-photo svg { width: 1.2rem; height: 1.2rem; }
    .va-cache { position: absolute; width: 1px; height: 1px; opacity: 0; }
    .va-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .va-table { width: 100%; border-collapse: collapse; font-size: .8125rem; }
    .va-table th, .va-table td { padding: .4rem .35rem; text-align: left; vertical-align: top; border-bottom: 1px solid var(--wl-bordure); }
    .va-table thead th { font-size: .7rem; font-weight: 700; text-transform: uppercase; color: var(--wl-discret); }
    .va-table tbody th { padding-top: .85rem; font-weight: 600; color: var(--wl-texte); overflow-wrap: anywhere; }
    .va-table input { width: 100%; min-width: 0; box-sizing: border-box; }
    .va-note { display: block; font-size: .7rem; font-weight: 400; text-decoration: none; color: var(--wl-discret); }
    .va-lettres { display: block; margin-top: .2rem; font-size: .7rem; line-height: 1.3; color: var(--wl-discret); }
    .va-onglets button:focus-visible, .va-puce:focus-visible, .va-lien:focus-visible, .va-icone:focus-visible, .va-teinte:focus-visible, .va-photo button:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    @media (prefers-reduced-motion: reduce) { .va-puce, .va-icone, .va-ajout-photo { transition: none; } }
  `,
})
export class EditeurVariantes {
  private readonly toast = inject(MessageService);
  readonly saisie = model.required<SaisieVariantes<PhotoPanneau>>();
  /** Prix du produit tapé (indication des prix vides), `null` s'il n'est pas valide. */
  readonly prixProduit = input<number | null>(null);

  protected readonly grilles = GRILLES_TAILLES;
  protected readonly palette = PALETTE;
  protected readonly taillesMax = TAILLES_MAX;
  protected readonly couleursMax = COULEURS_MAX;
  protected readonly photosMax = PHOTOS_MAX;
  protected readonly grille = signal(0);

  /** Les combinaisons à remplir, avec ce qui est tapé. */
  protected readonly lignes = computed(() => {
    const s = this.saisie();
    return combinaisons(s).map(({ cle, taille, couleur }) => ({
      cle,
      libelle: libelleVariante(taille, couleur),
      active: (taille?.active ?? true) && (couleur?.active ?? true),
      prix: s.cases[cle]?.prix ?? '',
      stock: s.cases[cle]?.stock ?? '',
    }));
  });

  protected gnf(n: number): string {
    return n.toLocaleString('fr-FR').replace(/[  ]/g, ' ');
  }

  protected lettres(v: string | number): string | null {
    const n = Number(v);
    return String(v).trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 1_000_000_000 ? montantEnLettres(n) : null;
  }

  protected masquer(e: Event): void {
    (e.target as HTMLImageElement).hidden = true;
  }

  protected aTaille(nom: string): boolean {
    return this.saisie().tailles.some((t) => cleDe(t.nom) === cleDe(nom));
  }

  protected aCouleur(nom: string): boolean {
    return this.saisie().couleurs.some((c) => cleDe(c.nom) === cleDe(nom));
  }

  /** Touchée : retirée si elle y est, sinon placée dans l'ordre de la grille (XS avant S…). */
  protected basculerTailleGrille(nom: string): void {
    const existante = this.saisie().tailles.find((t) => cleDe(t.nom) === cleDe(nom));
    if (existante) return this.retirer('tailles', existante.cle);
    if (!this.placeLibre('tailles')) return;
    const ordre = this.grilles[this.grille()].tailles.map(cleDe);
    const rang = ordre.indexOf(cleDe(nom));
    const tailles = [...this.saisie().tailles];
    const apres = tailles.findIndex((t) => ordre.indexOf(cleDe(t.nom)) > rang);
    tailles.splice(apres < 0 ? tailles.length : apres, 0, this.nouvelle(nom));
    this.saisie.update((s) => ({ ...s, tailles }));
  }

  protected ajouterTailleLibre(champ: HTMLInputElement): void {
    const nom = champ.value.trim();
    if (!nom) return annoncer(this.toast, 'warn', 'Écrivez la taille à ajouter.');
    if (this.aTaille(nom)) return annoncer(this.toast, 'warn', `La taille « ${nom} » y est déjà.`);
    if (!this.placeLibre('tailles')) return;
    this.saisie.update((s) => ({ ...s, tailles: [...s.tailles, this.nouvelle(nom)] }));
    champ.value = '';
  }

  protected basculerCouleur(c: { nom: string; teinte: string | null }): void {
    const existante = this.saisie().couleurs.find((x) => cleDe(x.nom) === cleDe(c.nom));
    if (existante) return this.retirer('couleurs', existante.cle);
    if (!this.placeLibre('couleurs')) return;
    this.saisie.update((s) => ({ ...s, couleurs: [...s.couleurs, { ...this.nouvelle(c.nom), teinte: c.teinte, photos: [] }] }));
  }

  protected renommer(axe: 'tailles' | 'couleurs', cle: string, e: Event): void {
    const nom = (e.target as HTMLInputElement).value;
    this.changer(axe, cle, { nom });
  }

  protected activer(axe: 'tailles' | 'couleurs', cle: string, active: boolean): void {
    this.changer(axe, cle, { active });
  }

  /** Une taille ou couleur déjà commandée n'est pas effacée : le serveur la garde, désactivée (US-11). */
  protected retirer(axe: 'tailles' | 'couleurs', cle: string): void {
    if (axe === 'couleurs') libererApercus(this.saisie().couleurs.find((c) => c.cle === cle)?.photos ?? []);
    this.saisie.update((s) => (axe === 'tailles' ? { ...s, tailles: s.tailles.filter((t) => t.cle !== cle) } : { ...s, couleurs: s.couleurs.filter((c) => c.cle !== cle) }));
  }

  protected regler(champ: 'prixParVariante' | 'stockParVariante', v: boolean): void {
    this.saisie.update((s) => ({ ...s, [champ]: v }));
  }

  protected changerCase(cle: string, champ: 'prix' | 'stock', e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.saisie.update((s) => ({ ...s, cases: { ...s.cases, [cle]: { ...(s.cases[cle] ?? { prix: '', stock: '' }), [champ]: v } } }));
  }

  protected ajouterPhotos(cle: string, e: Event): void {
    const champ = e.target as HTMLInputElement;
    const fichiers = Array.from(champ.files ?? []);
    champ.value = ''; // rechoisir le même fichier redéclenche `change`
    const couleur = this.saisie().couleurs.find((c) => c.cle === cle);
    if (!couleur) return;
    const photos = [...couleur.photos];
    for (const f of fichiers) {
      const refus = refusPhoto(f);
      if (refus) {
        annoncer(this.toast, 'warn', refus);
        continue;
      }
      if (photos.length >= PHOTOS_MAX) {
        annoncer(this.toast, 'warn', `${PHOTOS_MAX} photos au plus par couleur : les suivantes ne sont pas ajoutées.`);
        break;
      }
      photos.push(photoNouvelle(f));
    }
    this.saisie.update((s) => ({ ...s, couleurs: s.couleurs.map((c) => (c.cle === cle ? { ...c, photos } : c)) }));
  }

  protected retirerPhoto(cle: string, i: number): void {
    this.saisie.update((s) => ({
      ...s,
      couleurs: s.couleurs.map((c) => {
        if (c.cle !== cle) return c;
        const photos = [...c.photos];
        libererApercus(photos.splice(i, 1));
        return { ...c, photos };
      }),
    }));
  }

  private nouvelle(nom: string): SaisieTaille {
    return { cle: `n${suivant++}`, id: null, nom, active: true };
  }

  private placeLibre(axe: 'tailles' | 'couleurs'): boolean {
    const max = axe === 'tailles' ? TAILLES_MAX : COULEURS_MAX;
    if (this.saisie()[axe].length < max) return true;
    annoncer(this.toast, 'warn', `Au plus ${max} ${axe} par produit.`);
    return false;
  }

  private changer(axe: 'tailles' | 'couleurs', cle: string, champs: Partial<SaisieTaille>): void {
    this.saisie.update((s) =>
      axe === 'tailles'
        ? { ...s, tailles: s.tailles.map((t) => (t.cle === cle ? { ...t, ...champs } : t)) }
        : { ...s, couleurs: s.couleurs.map((c) => (c.cle === cle ? { ...c, ...champs } : c)) },
    );
  }
}
