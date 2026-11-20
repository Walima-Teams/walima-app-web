import { Component, inject, model, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { annoncer } from '../../../shared/retours';
import { PHOTOS_MAX, PhotoAEnregistrer, refusPhoto } from '../application/catalogue.store';
import { PhotoProduit } from '../data-access/catalogue.api';

/** Photo en cours d'édition : déjà enregistrée (`cle`) ou nouveau fichier (`fichier`, aperçu local). */
export interface PhotoPanneau {
  id: number;
  cle: string | null;
  fichier: File | null;
  apercu: string | null;
}

let suivant = 0;

/** Les photos enregistrées d'un produit, prêtes à éditer. */
export function photosAEditer(photos: PhotoProduit[]): PhotoPanneau[] {
  return photos.map((ph) => ({ id: suivant++, cle: ph.cle, fichier: null, apercu: ph.url }));
}

/** Un fichier choisi, avec son aperçu local (à libérer par `libererApercus`). */
export function photoNouvelle(f: File): PhotoPanneau {
  return { id: suivant++, cle: null, fichier: f, apercu: URL.createObjectURL(f) };
}

/** Ce que le store dépose puis envoie, dans l'ordre affiché. */
export function photosAEnregistrer(photos: PhotoPanneau[]): PhotoAEnregistrer[] {
  return photos.map((ph) => ph.fichier ?? (ph.cle as string));
}

/** Libère les aperçus locaux (les adresses du stockage n'en ont pas besoin). */
export function libererApercus(photos: PhotoPanneau[]): void {
  for (const ph of photos) if (ph.fichier && ph.apercu) URL.revokeObjectURL(ph.apercu);
}

/** Photos d'un produit à éditer : ajout (choix ou glisser), ordre, retrait ; la première est la principale (28.21b, 28.22c). */
@Component({
  selector: 'app-editeur-photos',
  template: `
    <div class="wl-champ">
      <span class="wl-label" id="lib-photos">Photos ({{ photos().length }} sur {{ max }})</span>
      <span class="wl-aide">La première est la photo principale. Glissez une photo sur une autre pour changer l'ordre. JPEG, PNG ou WebP, 5 Mo au plus.</span>
      <ol class="cat-photos" aria-labelledby="lib-photos">
        @for (ph of photos(); track ph.id; let i = $index, premier = $first, dernier = $last) {
          <li class="cat-photo" draggable="true" [class.cat-glisse]="glisse() === i"
              (dragstart)="glisse.set(i)" (dragend)="glisse.set(null)" (dragover)="$event.preventDefault()" (drop)="deposerSur($event, i)">
            @if (ph.apercu) {
              <img [src]="ph.apercu" [alt]="'Photo ' + (i + 1)" (error)="masquer($event)" />
            } @else {
              <span class="cat-indispo">Photo indisponible</span>
            }
            @if (premier) { <span class="cat-principale">Principale</span> }
            <span class="cat-photo-actions">
              <button type="button" [disabled]="premier" [attr.aria-label]="'Avancer la photo ' + (i + 1)" (click)="deplacer(i, i - 1)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              <button type="button" [disabled]="dernier" [attr.aria-label]="'Reculer la photo ' + (i + 1)" (click)="deplacer(i, i + 1)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </button>
              <button type="button" [attr.aria-label]="'Retirer la photo ' + (i + 1)" (click)="retirer(i)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </span>
          </li>
        }
        @if (photos().length < max) {
          <li class="cat-depot-case">
            <label class="cat-depot" [class.cat-survol]="survolDepot()"
                   (dragover)="survoler($event)" (dragleave)="survolDepot.set(false)" (drop)="deposerFichiers($event)">
              <input type="file" class="cat-cache" accept="image/jpeg,image/png,image/webp" multiple (change)="choisir($event)" />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"/><path d="M16 5h6M19 2v6"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
              <span>Glissez vos photos ici <span class="cat-choisir">ou choisissez-les</span></span>
            </label>
          </li>
        }
      </ol>
    </div>
  `,
  styles: `
    .cat-photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: .6rem; margin: .25rem 0 0; padding: 0; list-style: none; }
    .cat-photo { position: relative; aspect-ratio: 1; overflow: hidden; background: var(--wl-fond-2); border-radius: .75rem; cursor: grab; }
    .cat-photo:first-child { grid-column: span 2; grid-row: span 2; }
    .cat-photo img { width: 100%; height: 100%; object-fit: cover; }
    .cat-glisse { opacity: .4; }
    .cat-indispo { display: grid; height: 100%; place-items: center; padding: .5rem; font-size: .75rem; text-align: center; color: var(--wl-discret); }
    .cat-principale { position: absolute; left: .4rem; top: .4rem; padding: .15rem .55rem; font-size: .7rem; font-weight: 700; color: #fff; background: var(--wl-bleu); border-radius: 999px; }
    .cat-photo-actions { position: absolute; right: .3rem; bottom: .3rem; display: flex; gap: .25rem; }
    .cat-photo-actions button { display: grid; place-items: center; width: 1.9rem; height: 1.9rem; padding: 0; color: var(--wl-nuit); background: rgb(255 255 255 / .92); border: 0; border-radius: 999px; cursor: pointer; }
    .cat-photo-actions button:disabled { opacity: .35; cursor: default; }
    .cat-photo-actions button:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .cat-photo-actions svg { width: 1rem; height: 1rem; }
    .cat-depot-case:only-child { grid-column: 1 / -1; }
    .cat-depot { position: relative; display: grid; place-items: center; align-content: center; gap: .35rem; height: 100%; min-height: 7rem; box-sizing: border-box; padding: .75rem; font-size: .75rem; text-align: center; color: var(--wl-texte-doux); border: 2px dashed var(--wl-bordure); border-radius: .75rem; cursor: pointer; transition: color .2s, border-color .2s, background .2s; }
    .cat-depot-case:only-child .cat-depot { min-height: 10rem; font-size: .875rem; }
    .cat-depot:hover, .cat-survol { color: var(--wl-bleu); background: rgb(27 68 188 / .05); border-color: var(--wl-bleu); }
    .cat-depot:focus-within { box-shadow: var(--wl-focus); }
    .cat-depot svg { width: 1.75rem; height: 1.75rem; }
    .cat-choisir { display: block; font-weight: 600; color: var(--wl-bleu); text-decoration: underline; }
    .cat-cache { position: absolute; width: 1px; height: 1px; opacity: 0; }
    @media (prefers-reduced-motion: reduce) { .cat-depot { transition: none; } }
  `,
})
export class EditeurPhotos {
  private readonly toast = inject(MessageService);
  readonly photos = model.required<PhotoPanneau[]>();
  protected readonly max = PHOTOS_MAX;
  protected readonly glisse = signal<number | null>(null);
  protected readonly survolDepot = signal(false);

  /** Photo que le stockage ne rend pas : on la cache plutôt que d'afficher une image cassée. */
  protected masquer(e: Event): void {
    (e.target as HTMLImageElement).hidden = true;
  }

  protected choisir(e: Event): void {
    const champ = e.target as HTMLInputElement;
    this.ajouter(Array.from(champ.files ?? []));
    champ.value = ''; // rechoisir le même fichier redéclenche `change`
  }

  protected survoler(e: DragEvent): void {
    e.preventDefault();
    this.survolDepot.set(true);
  }

  protected deposerFichiers(e: DragEvent): void {
    e.preventDefault();
    this.survolDepot.set(false);
    this.ajouter(Array.from(e.dataTransfer?.files ?? []));
  }

  /** Lâcher sur une photo : des fichiers venus de l'ordinateur s'ajoutent, une photo de la liste change de place. */
  protected deposerSur(e: DragEvent, cible: number): void {
    e.preventDefault();
    const fichiers = Array.from(e.dataTransfer?.files ?? []);
    if (fichiers.length) return this.ajouter(fichiers);
    const source = this.glisse();
    this.glisse.set(null);
    if (source !== null) this.deplacer(source, cible);
  }

  protected deplacer(de: number, vers: number): void {
    const liste = [...this.photos()];
    if (vers < 0 || vers >= liste.length || de === vers) return;
    const [ph] = liste.splice(de, 1);
    liste.splice(vers, 0, ph);
    this.photos.set(liste);
  }

  protected retirer(i: number): void {
    const liste = [...this.photos()];
    libererApercus(liste.splice(i, 1));
    this.photos.set(liste);
  }

  private ajouter(fichiers: File[]): void {
    const liste = [...this.photos()];
    for (const f of fichiers) {
      const refus = refusPhoto(f);
      if (refus) {
        annoncer(this.toast, 'warn', refus);
        continue;
      }
      if (liste.length >= PHOTOS_MAX) {
        annoncer(this.toast, 'warn', `${PHOTOS_MAX} photos au plus par produit : les suivantes ne sont pas ajoutées.`);
        break;
      }
      liste.push(photoNouvelle(f));
    }
    this.photos.set(liste);
  }
}
