import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { DrawerModule } from 'primeng/drawer';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { annoncer, toasterRetours } from '../../../shared/retours';
import { CatalogueStore, champsVariantes, refusPhoto } from '../application/catalogue.store';
import { Categorie, Produit } from '../data-access/catalogue.api';
import { EditeurPhotos, PhotoPanneau, libererApercus, photosAEditer, photosAEnregistrer } from './editeur-photos';
import { EditeurVariantes, empreinteVariantes, libererVariantes, variantesAEditer, variantesAEnregistrer } from './editeur-variantes';

/** Filtre de la grille : tout, sans catégorie, ou l'id d'une catégorie. */
type Filtre = 'tout' | 'sans' | string;

/** Écran du marchand : catalogue en grille de cartes, création et modification dans un panneau latéral (28.21b). */
@Component({
  selector: 'app-catalogue-page',
  imports: [DecimalPipe, FormsModule, RouterLink, EditeurPhotos, EditeurVariantes, ButtonModule, ConfirmDialogModule, DialogModule, DrawerModule, InputTextModule, SelectModule, TextareaModule],
  providers: [ConfirmationService],
  template: `
    <div class="wl-page">
      <header class="wl-ligne">
        <div>
          <h1 class="wl-page-titre">Mon catalogue</h1>
          <p class="wl-page-sous">Les produits que vos clients voient sur votre lien à partager.</p>
        </div>
        @if (store.lien(); as lien) {
          <div class="wl-actions">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Copier le lien" (click)="copier(lien)"></button>
          </div>
        }
      </header>

      <section class="cat-couverture" aria-labelledby="titre-couverture">
        <div class="cat-couverture-apercu">
          @if (store.couverture().url; as url) {
            <img [src]="url" alt="Couverture actuelle de la boutique" />
          } @else {
            <span>Sans couverture : vos clients voient un fond bleu Walima.</span>
          }
        </div>
        <div class="cat-couverture-texte">
          <h2 id="titre-couverture">Couverture de la boutique</h2>
          <p>La grande image en haut de votre lien à partager. JPEG, PNG ou WebP, 5 Mo au plus ; publiée tout de suite.</p>
          <div class="wl-actions">
            <label class="cat-couverture-choix" [class.cat-occupe]="store.occupe()">
              <input type="file" accept="image/jpeg,image/png,image/webp" [disabled]="store.occupe()" (change)="choisirCouverture($event)" />
              {{ store.couverture().cle ? 'Changer la couverture' : 'Choisir une couverture' }}
            </label>
            @if (store.couverture().cle) {
              <button pButton type="button" severity="danger" [outlined]="true" label="Retirer" [disabled]="store.occupe()" (click)="retirerCouverture()"></button>
            }
          </div>
        </div>
      </section>

      @if (store.produits().length) {
        <section class="cat-barre" aria-label="Catégories">
          <div class="cat-filtres" role="group" aria-label="Filtrer par catégorie">
            <button type="button" class="cat-filtre" [attr.aria-pressed]="filtre() === 'tout'" (click)="filtre.set('tout')">
              Tous<span>{{ store.produits().length }}</span>
            </button>
            @for (c of store.categories(); track c.id) {
              <button type="button" class="cat-filtre" [attr.aria-pressed]="filtre() === c.id" (click)="filtre.set(c.id)">
                {{ c.nom }}<span>{{ compte().get(c.id) ?? 0 }}</span>
              </button>
            }
            @if (store.categories().length && compte().get(null)) {
              <button type="button" class="cat-filtre" [attr.aria-pressed]="filtre() === 'sans'" (click)="filtre.set('sans')">
                Sans catégorie<span>{{ compte().get(null) }}</span>
              </button>
            }
          </div>
          <div class="wl-actions">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Gérer les catégories" (click)="categoriesOuvertes.set(true)"></button>
            <button pButton type="button" label="Ajouter un produit" (click)="ouvrir(null)"></button>
          </div>
        </section>

        <ul class="cat-grille">
          @for (p of visibles(); track p.id) {
            <li class="cat-produit" [class.cat-retire]="!p.active">
              <a class="cat-vignette" [routerLink]="p.id" [attr.aria-label]="'Fiche de ' + p.nom + ' : ventes et détails'">
                @if (p.photos[0]?.url; as url) {
                  <img [src]="url" alt="" loading="lazy" (error)="masquer($event)" />
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                }
                @if (p.photos.length > 1) { <span class="cat-nb">{{ p.photos.length }} photos</span> }
                @if (!p.active) { <span class="cat-etat">Retiré</span> }
              </a>
              <div class="cat-corps">
                @if (nomCategorie(p.categorieId); as cat) { <p class="wl-etiquette">{{ cat }}</p> }
                <h2 class="cat-nom">{{ p.nom }}</h2>
                <p class="cat-prix">{{ p.prix | number: '1.0-0' }} GNF</p>
                <p class="cat-lettres">{{ lettres(p.prix) }}</p>
              </div>
              <div class="cat-pied">
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Modifier" (click)="ouvrir(p)"></button>
                <button pButton type="button" size="small" [severity]="p.active ? 'danger' : 'secondary'" [outlined]="true" [label]="p.active ? 'Retirer' : 'Remettre'" [disabled]="store.occupe()" (click)="basculer(p)"></button>
              </div>
            </li>
          }
        </ul>
        @if (!visibles().length) { <p class="wl-vide">Aucun produit dans cette catégorie.</p> }
      } @else if (!store.occupe()) {
        <section class="wl-carte cat-vide">
          <h2 class="wl-carte-titre">Votre catalogue est vide</h2>
          <p class="wl-doux">Ajoutez vos produits avec leurs photos et leur prix : vos clients pourront commander depuis votre lien.</p>
          <button pButton type="button" label="Ajouter mon premier produit" (click)="ouvrir(null)"></button>
        </section>
      }
    </div>

    <p-drawer [visible]="!!panneau()" position="right" [showCloseIcon]="false" [dismissible]="false" [closeOnEscape]="false"
              [blockScroll]="true" [style]="{ width: 'min(100vw, 32rem)' }">
      <ng-template #header>
        <div class="cat-entete">
          <h2 class="cat-titre">{{ panneau()?.id ? 'Modifier le produit' : 'Nouveau produit' }}</h2>
          <button type="button" class="cat-fermer" aria-label="Fermer le panneau" (click)="demanderFermeture()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </ng-template>
      <form id="cat-produit" class="wl-formulaire" (submit)="enregistrer($event)" (keydown.escape)="demanderFermeture()">
        <app-editeur-photos [(photos)]="photos" />

        <label class="wl-champ">
          <span class="wl-label">Nom du produit</span>
          <input pInputText name="nom" maxlength="80" autocomplete="off" [ngModel]="nom()" (ngModelChange)="nom.set($event)" />
        </label>

        <label class="wl-champ">
          <span class="wl-label">Prix (GNF)</span>
          <input pInputText name="prix" type="number" min="1" max="1000000000" step="1" inputmode="numeric" [ngModel]="prix()" (ngModelChange)="prix.set($event)" />
          @if (prixValide(); as n) { <span class="wl-aide">{{ n | number: '1.0-0' }} GNF : {{ lettres(n) }}</span> }
        </label>

        <div class="wl-champ">
          <span class="wl-label" id="lib-categorie">Catégorie</span>
          <p-select [options]="store.categories()" optionLabel="nom" optionValue="id" name="categorie" placeholder="Sans catégorie" [showClear]="true"
                    ariaLabelledBy="lib-categorie" appendTo="body" [ngModel]="categorieId()" (ngModelChange)="categorieId.set($event ?? null)" />
          <button type="button" class="cat-lien" (click)="categoriesOuvertes.set(true)">Gérer les catégories</button>
        </div>

        <label class="wl-champ">
          <span class="wl-label">Description (facultative)</span>
          <textarea pTextarea name="description" rows="4" maxlength="500" [ngModel]="description()" (ngModelChange)="description.set($event)"></textarea>
          <span class="wl-aide cat-compteur">{{ description().length }} / 500</span>
        </label>

        <app-editeur-variantes [(saisie)]="variantes" [prixProduit]="prixValide()" />
      </form>
      <ng-template #footer>
        <div class="cat-panneau-pied">
          <button pButton type="button" severity="secondary" [outlined]="true" label="Annuler" (click)="demanderFermeture()"></button>
          <button pButton type="submit" form="cat-produit" [label]="panneau()?.id ? 'Enregistrer' : 'Ajouter au catalogue'" [loading]="store.occupe()" [disabled]="store.occupe()"></button>
        </div>
      </ng-template>
    </p-drawer>

    <p-dialog header="Mes catégories" [visible]="categoriesOuvertes()" (visibleChange)="categoriesOuvertes.set($event)" [modal]="true"
              [draggable]="false" [style]="{ width: 'min(100vw - 2rem, 30rem)' }">
      <form class="cat-ajout" (submit)="ajouterCategorie($event, nouvelle)">
        <label class="wl-champ">
          <span class="wl-label">Nouvelle catégorie</span>
          <input pInputText #nouvelle maxlength="40" placeholder="Ex. Boissons" />
        </label>
        <button pButton type="submit" label="Ajouter" [disabled]="store.occupe()"></button>
      </form>
      <ul class="wl-liste">
        @for (c of store.categories(); track c.id) {
          <li>
            <input pInputText #champ class="cat-renom" maxlength="40" [value]="c.nom" [attr.aria-label]="'Nom de la catégorie ' + c.nom" />
            <span class="wl-actions">
              <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Renommer" [disabled]="store.occupe()" (click)="renommer(c, champ.value)"></button>
              <button pButton type="button" size="small" severity="danger" [outlined]="true" label="Supprimer" [disabled]="store.occupe()" (click)="supprimer(c)"></button>
            </span>
          </li>
        } @empty {
          <li><span class="wl-doux">Aucune catégorie. Exemples : Boissons, Tissus, Épicerie.</span></li>
        }
      </ul>
    </p-dialog>

    <p-confirmdialog />
  `,
  styles: `
    .cat-couverture { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 1.25rem; align-items: center; margin-bottom: 1.25rem; padding: 1rem; background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: .75rem; }
    .cat-couverture-apercu { display: grid; place-items: center; aspect-ratio: 3 / 1; overflow: hidden; padding: .75rem; box-sizing: border-box; font-size: .8125rem; text-align: center; color: #fff; background: var(--wl-nuit); border-radius: .5rem; }
    .cat-couverture-apercu:has(img) { padding: 0; }
    .cat-couverture-apercu img { width: 100%; height: 100%; object-fit: cover; }
    .cat-couverture h2 { margin: 0 0 .3rem; font-size: 1rem; color: var(--wl-nuit); }
    .cat-couverture p { margin: 0 0 .75rem; font-size: .8125rem; color: var(--wl-texte-doux); }
    .cat-couverture-choix { position: relative; display: inline-flex; align-items: center; padding: .6rem 1rem; font-size: .875rem; font-weight: 600; color: #fff; background: var(--wl-degrade-hero); border-radius: .5rem; cursor: pointer; }
    .cat-couverture-choix input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .cat-couverture-choix:focus-within { box-shadow: var(--wl-focus); }
    .cat-couverture-choix.cat-occupe { opacity: .6; cursor: progress; }
    @media (max-width: 40rem) { .cat-couverture { grid-template-columns: minmax(0, 1fr); } }
    .cat-barre { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
    .cat-filtres { display: flex; flex-wrap: wrap; gap: .5rem; }
    .cat-filtre { padding: .45rem .9rem; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-texte-doux); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: 999px; cursor: pointer; transition: color .2s, background .2s, border-color .2s; }
    .cat-filtre span { margin-left: .4rem; font-weight: 500; opacity: .75; }
    .cat-filtre:hover { color: var(--wl-bleu); border-color: var(--wl-bleu-vif); }
    .cat-filtre[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); border-color: var(--wl-bleu); }
    .cat-filtre:focus-visible, .cat-vignette:focus-visible, .cat-fermer:focus-visible, .cat-lien:focus-visible { outline: 0; box-shadow: var(--wl-focus); }

    .cat-grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: 1.25rem; margin: 0; padding: 0; list-style: none; }
    .cat-produit { display: flex; flex-direction: column; overflow: hidden; background: var(--wl-surface); border-radius: 1.25rem; box-shadow: var(--wl-ombre-carte); transition: transform .3s ease, box-shadow .3s ease; }
    .cat-produit:hover { transform: translateY(-8px); box-shadow: 0 18px 36px rgb(22 48 107 / .18); }
    .cat-vignette { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 4 / 3; padding: 0; overflow: hidden; color: var(--wl-discret); background: var(--wl-fond-2); border: 0; cursor: pointer; }
    .cat-vignette img { width: 100%; height: 100%; object-fit: cover; transition: transform .3s ease; }
    .cat-produit:hover .cat-vignette img { transform: scale(1.04); }
    .cat-vignette svg { width: 2.5rem; height: 2.5rem; }
    .cat-nb, .cat-etat { position: absolute; padding: .2rem .6rem; font-size: .7rem; font-weight: 700; border-radius: 999px; }
    .cat-nb { right: .6rem; bottom: .6rem; color: #fff; background: rgb(22 48 107 / .78); }
    .cat-etat { left: .6rem; top: .6rem; color: var(--wl-attention); background: var(--wl-attention-fond); }
    .cat-retire .cat-vignette img { opacity: .55; filter: grayscale(1); }
    .cat-corps { display: grid; flex: 1; align-content: start; gap: .15rem; padding: 1rem 1.1rem .5rem; }
    .cat-nom { margin: 0; font-size: 1.0625rem; font-weight: 700; line-height: 1.25; color: var(--wl-texte); overflow-wrap: anywhere; }
    .cat-prix { margin: .25rem 0 0; font-size: 1.125rem; font-weight: 700; color: var(--wl-bleu); }
    .cat-lettres { margin: 0; font-size: .75rem; line-height: 1.4; color: var(--wl-discret); }
    .cat-pied { display: flex; flex-wrap: wrap; gap: .5rem; padding: .5rem 1.1rem 1.1rem; }
    .cat-vide { display: grid; justify-items: start; gap: .75rem; }

    .cat-entete { display: flex; flex: 1; align-items: center; justify-content: space-between; gap: 1rem; }
    .cat-titre { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--wl-texte); }
    .cat-fermer { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; color: var(--wl-texte-doux); background: transparent; border: 0; border-radius: 999px; cursor: pointer; }
    .cat-fermer:hover { color: var(--wl-bleu); background: var(--wl-fond); }
    .cat-fermer svg { width: 1.25rem; height: 1.25rem; }

    .cat-lien { justify-self: start; padding: 0; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-bleu); background: none; border: 0; border-radius: .25rem; cursor: pointer; }
    .cat-lien:hover { text-decoration: underline; }
    .cat-compteur { justify-self: end; }
    .cat-panneau-pied { display: flex; flex: 1; flex-wrap: wrap; justify-content: flex-end; gap: .75rem; padding-top: .9rem; border-top: 1px solid var(--wl-bordure); }

    .cat-ajout { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: .75rem; margin-bottom: 1rem; }
    .cat-renom { flex: 1; min-width: 9rem; }

    @media (prefers-reduced-motion: reduce) {
      .cat-produit, .cat-vignette img, .cat-filtre { transition: none; }
      .cat-produit:hover { transform: none; }
      .cat-produit:hover .cat-vignette img { transform: none; }
    }
  `,
})
export class CataloguePage implements OnInit, OnDestroy {
  protected readonly store = inject(CatalogueStore);
  private readonly toast = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly filtre = signal<Filtre>('tout');
  protected readonly categoriesOuvertes = signal(false);
  /** Panneau ouvert : `id` nul pour un nouveau produit. */
  protected readonly panneau = signal<{ id: string | null } | null>(null);
  protected readonly nom = signal('');
  protected readonly prix = signal<string | number>('');
  protected readonly description = signal('');
  protected readonly categorieId = signal<string | null>(null);
  protected readonly photos = signal<PhotoPanneau[]>([]);
  protected readonly variantes = signal(variantesAEditer(null));
  private etatInitial = '';
  private variantesInitiales = '';

  /** Nombre de produits par catégorie (`null` = sans catégorie). */
  protected readonly compte = computed(() => {
    const m = new Map<string | null, number>();
    for (const p of this.store.produits()) m.set(p.categorieId, (m.get(p.categorieId) ?? 0) + 1);
    return m;
  });

  protected readonly visibles = computed(() => {
    const f = this.filtre();
    const liste = this.store.produits();
    if (f === 'tout') return liste;
    return liste.filter((p) => (f === 'sans' ? p.categorieId === null : p.categorieId === f));
  });

  private readonly nomsCategories = computed(() => new Map(this.store.categories().map((c) => [c.id, c.nom])));

  /** Le prix saisi s'il est un entier de 1 à 1 milliard, sinon `null`. */
  protected readonly prixValide = computed(() => {
    const n = Number(this.prix());
    return String(this.prix()).trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 1_000_000_000 ? n : null;
  });

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  ngOnDestroy(): void {
    libererApercus(this.photos());
    libererVariantes(this.variantes());
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }

  /** Photo que le stockage ne rend pas : on la cache plutôt que d'afficher une image cassée. */
  protected masquer(e: Event): void {
    (e.target as HTMLImageElement).hidden = true;
  }

  protected nomCategorie(id: string | null): string | null {
    return id ? (this.nomsCategories().get(id) ?? null) : null;
  }

  protected ouvrir(p: Produit | null): void {
    libererApercus(this.photos());
    this.nom.set(p?.nom ?? '');
    this.prix.set(p ? p.prix : '');
    this.description.set(p?.description ?? '');
    this.categorieId.set(p?.categorieId ?? null);
    this.photos.set(photosAEditer(p?.photos ?? []));
    libererVariantes(this.variantes());
    this.variantes.set(variantesAEditer(p));
    this.variantesInitiales = empreinteVariantes(this.variantes());
    this.etatInitial = this.etat();
    this.panneau.set({ id: p?.id ?? null });
  }

  protected demanderFermeture(): void {
    if (this.store.occupe()) return;
    if (this.etat() === this.etatInitial) return this.fermer();
    this.confirmation.confirm({
      header: 'Abandonner les modifications ?',
      message: 'Ce que vous avez saisi pour ce produit sera perdu.',
      acceptLabel: 'Abandonner',
      rejectLabel: 'Continuer',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.fermer(),
    });
  }

  protected async enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const ouvert = this.panneau();
    if (!ouvert || this.store.occupe()) return;
    const nom = this.nom().trim();
    const prix = this.prixValide();
    if (nom.length < 2) return annoncer(this.toast, 'error', 'Le nom du produit fait au moins 2 caractères.');
    if (prix === null) return annoncer(this.toast, 'error', 'Le prix est un nombre entier de GNF, de 1 à 1 milliard.');
    const description = this.description().trim();
    const champs = ouvert.id
      ? { nom, prix, description, categorieId: this.categorieId() }
      : { nom, prix, ...(description ? { description } : {}), ...(this.categorieId() ? { categorieId: this.categorieId() } : {}) };
    // Variantes envoyées seulement si elles ont changé.
    const variantes = empreinteVariantes(this.variantes()) === this.variantesInitiales ? undefined : champsVariantes(variantesAEnregistrer(this.variantes()));
    if (typeof variantes === 'string') return annoncer(this.toast, 'error', variantes);
    if (await this.store.enregistrer(ouvert.id, champs, photosAEnregistrer(this.photos()), variantes)) {
      annoncer(this.toast, 'success', ouvert.id ? `« ${nom} » est enregistré.` : `« ${nom} » est ajouté au catalogue.`);
      this.fermer();
    }
  }

  protected async basculer(p: Produit): Promise<void> {
    if (await this.store.modifier(p.id, { active: !p.active })) {
      annoncer(this.toast, 'success', p.active ? `« ${p.nom} » retiré du catalogue.` : `« ${p.nom} » remis au catalogue.`);
    }
  }

  protected async ajouterCategorie(e: Event, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    const nom = champ.value.trim();
    if (!nom) return annoncer(this.toast, 'error', 'Donnez un nom à la catégorie.');
    if (await this.store.creerCategorie(nom)) {
      annoncer(this.toast, 'success', `Catégorie « ${nom} » ajoutée.`);
      champ.value = '';
    }
  }

  protected async renommer(c: Categorie, saisie: string): Promise<void> {
    const nom = saisie.trim();
    if (!nom) return annoncer(this.toast, 'error', 'Le nom de la catégorie ne peut pas être vide.');
    if (nom === c.nom) return;
    if (await this.store.renommerCategorie(c.id, nom)) annoncer(this.toast, 'success', `Catégorie renommée en « ${nom} ».`);
  }

  protected supprimer(c: Categorie): void {
    const n = this.compte().get(c.id) ?? 0;
    this.confirmation.confirm({
      header: `Supprimer « ${c.nom} » ?`,
      message: n ? `Ses ${n} produit(s) restent au catalogue, sans catégorie.` : 'Aucun produit n’est dans cette catégorie.',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Garder',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: async () => {
        if (await this.store.supprimerCategorie(c.id)) {
          if (this.filtre() === c.id) this.filtre.set('tout');
          if (this.categorieId() === c.id) this.categorieId.set(null);
          annoncer(this.toast, 'success', `Catégorie « ${c.nom} » supprimée.`);
        }
      },
    });
  }

  protected async choisirCouverture(e: Event): Promise<void> {
    const champ = e.target as HTMLInputElement;
    const f = champ.files?.[0];
    champ.value = '';
    if (!f) return;
    const refus = refusPhoto(f);
    if (refus) return annoncer(this.toast, 'warn', refus);
    if (await this.store.changerCouverture(f)) annoncer(this.toast, 'success', 'Couverture publiée sur votre lien.');
  }

  protected retirerCouverture(): void {
    this.confirmation.confirm({
      header: 'Retirer la couverture ?',
      message: 'Vos clients verront le fond bleu Walima à la place.',
      acceptLabel: 'Retirer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: async () => {
        if (await this.store.changerCouverture(null)) annoncer(this.toast, 'success', 'Couverture retirée.');
      },
    });
  }

  protected async copier(lien: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(lien);
      annoncer(this.toast, 'success', 'Lien copié : collez-le dans WhatsApp.');
    } catch {
      annoncer(this.toast, 'error', `Copie impossible : sélectionnez le lien à la main (${lien}).`);
    }
  }

  private fermer(): void {
    libererApercus(this.photos());
    this.photos.set([]);
    libererVariantes(this.variantes());
    this.variantes.set(variantesAEditer(null));
    this.panneau.set(null);
  }

  /** Empreinte de la saisie, pour ne demander confirmation que s'il y a quelque chose à perdre. */
  private etat(): string {
    return JSON.stringify([
      this.nom(), String(this.prix()), this.description(), this.categorieId(), this.photos().map((p) => p.id), empreinteVariantes(this.variantes()),
    ]);
  }
}
