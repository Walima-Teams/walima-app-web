import { Component, ElementRef, OnInit, ViewEncapsulation, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CommerceStore } from '../../commerce/application/commerce.store';
import { RetraitStore } from '../../retrait/application/retrait.store';
import { EspIcone } from './esp-icone';

interface Entree {
  chemin: string;
  libelle: string;
  icone: string;
  /** Libellé sous l'icône quand le menu est replié en rail. */
  court?: string;
  exact?: boolean;
}

interface Groupe {
  titre: string;
  entrees: Entree[];
}

// Second panneau « Mon commerce » (30.17) : ordre du PRD variantes-marché (35.8) ; Promotions arrive avec 35.13.
export const GROUPES_COMMERCE: Groupe[] = [
  {
    titre: 'Vente',
    entrees: [
      { chemin: '/espace/commerce', libelle: 'Mon commerce', icone: 'commerce' },
      { chemin: '/espace/catalogue', libelle: 'Mon catalogue', icone: 'catalogue' },
      { chemin: '/espace/commandes', libelle: 'Commandes', icone: 'commandes' },
      { chemin: '/espace/ventes', libelle: 'Mes ventes', icone: 'ventes' },
    ],
  },
  {
    titre: 'Clients',
    entrees: [
      { chemin: '/espace/clients', libelle: 'Fichier clients', icone: 'tontines' },
      { chemin: '/espace/avis', libelle: 'Avis', icone: 'fidelite' },
      { chemin: '/espace/reclamations', libelle: 'Réclamations', icone: 'admin' },
      { chemin: '/espace/fidelite', libelle: 'Fidélité', icone: 'fidelite' },
    ],
  },
  {
    titre: 'Compte',
    entrees: [
      { chemin: '/espace/dossier', libelle: 'Mon dossier', icone: 'admin' },
      { chemin: '/espace/pro', libelle: 'Pro', icone: 'fidelite' },
      { chemin: '/espace/alertes', libelle: 'Alertes', icone: 'cloche' },
    ],
  },
];

const sansAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Vrai si l'adresse (sans requête ni ancre) est une page du commerce. */
export function estPageCommerce(url: string): boolean {
  const chemin = url.split(/[?#]/)[0];
  return GROUPES_COMMERCE.some((g) => g.entrees.some((e) => chemin === e.chemin || chemin.startsWith(e.chemin + '/')));
}

/** Groupes dont un libellé contient la recherche (casse et accents ignorés) ; groupes vides retirés. */
export function filtrerGroupes(recherche: string): Groupe[] {
  const q = sansAccents(recherche.trim());
  return GROUPES_COMMERCE.map((g) => ({ ...g, entrees: g.entrees.filter((e) => sansAccents(e.libelle).includes(q)) })).filter(
    (g) => g.entrees.length > 0,
  );
}

// Coque du compte utilisateur : menu latéral blanc à liens bleus sur grand écran, barre d'onglets en bas sur mobile,
// barre du haut avec le profil. Modèle de l'administration (docs/CHARTE-GRAPHIQUE.md §9).
// « Mon commerce » ouvre un second panneau ; le menu se replie alors en rail d'icônes (30.17).
@Component({
  selector: 'app-espace-coque',
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, DrawerModule, EspIcone],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .esp { display: grid; grid-template-columns: 16.5rem 1fr; min-height: 100vh; font-family: var(--wl-police); color: var(--wl-texte); background: var(--wl-fond); }
    .esp.replie { grid-template-columns: 5.5rem 17rem 1fr; }
    /* Menu blanc, liens bleus ; tient sans barre de défilement à 800 px de haut (16 entrées au plus). */
    .esp-menu, .esp-panneau { position: sticky; top: 0; display: flex; flex-direction: column; height: 100vh; padding: 1.1rem .85rem .75rem; color: var(--wl-bleu); background: #fff; border-right: 1px solid var(--wl-bordure); overflow-y: auto; scrollbar-width: none; }
    .esp-menu::-webkit-scrollbar { display: none; }
    .esp-logo { display: block; margin: 0 .5rem 1rem; }
    .esp-logo img { display: block; height: 2rem; }
    .esp-nav { display: grid; gap: .1rem; }
    .esp-nav a, .esp-ouvre { display: flex; align-items: center; gap: .75rem; width: 100%; padding: .45rem .9rem; font: inherit; font-size: .875rem; font-weight: 600; color: var(--wl-bleu); text-align: left; text-decoration: none; background: none; border: 0; border-radius: .65rem; cursor: pointer; }
    .esp-chevron { margin-left: auto; }
    .esp-nav a:hover, .esp-ouvre:hover { color: var(--wl-nuit); background: rgb(27 68 188 / .06); }
    .esp-nav a.actif, .esp-ouvre.actif { color: var(--wl-nuit); background: rgb(27 68 188 / .1); box-shadow: inset 3px 0 0 var(--wl-or); }
    .esp-pied-menu { margin-top: auto; padding-top: .5rem; display: grid; gap: .1rem; border-top: 1px solid var(--wl-bordure); }
    .esp-pied-menu a, .esp-pied-menu button { display: flex; align-items: center; gap: .75rem; width: 100%; padding: .4rem .9rem; font: inherit; font-size: .825rem; font-weight: 600; color: var(--wl-bleu); text-decoration: none; background: none; border: 0; border-radius: .65rem; cursor: pointer; }
    .esp-pied-menu a:hover, .esp-pied-menu button:hover { color: var(--wl-nuit); background: rgb(27 68 188 / .06); }

    /* Rail : icône encadrée, libellé court dessous (modèle docs/captures/30.17-modele-menu-commerce.png). */
    .replie .esp-menu { padding: 1.1rem .35rem .75rem; }
    .replie .esp-logo { display: none; }
    .replie .esp-menu .esp-nav a, .replie .esp-menu .esp-ouvre, .replie .esp-pied-menu a, .replie .esp-pied-menu button { flex-direction: column; gap: .25rem; padding: .4rem .15rem; font-size: .6875rem; text-align: center; color: var(--wl-texte-doux); background: none; box-shadow: none; transform: none; }
    .replie .esp-menu app-esp-icone { padding: .45rem; color: var(--wl-bleu); border-radius: .7rem; }
    .replie .esp-menu :is(a, button):hover app-esp-icone { background: rgb(27 68 188 / .06); }
    .replie .esp-menu .esp-nav .actif { color: var(--wl-bleu); }
    .replie .esp-menu .actif app-esp-icone { color: var(--wl-nuit); background: rgb(27 68 188 / .1); }

    /* Second panneau */
    .esp-panneau-haut { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin: 0 0 .9rem .9rem; }
    .esp-panneau-haut h2 { margin: 0; font-size: 1.0625rem; font-weight: 700; color: var(--wl-nuit); }
    .esp-fermer { display: grid; place-items: center; flex: none; width: 2rem; height: 2rem; padding: 0; color: var(--wl-texte-doux); background: #fff; border: 1px solid var(--wl-bordure); border-radius: 50%; cursor: pointer; }
    .esp-fermer:hover { color: var(--wl-nuit); background: var(--wl-fond); }
    .esp-recherche { display: flex; align-items: center; gap: .5rem; margin-bottom: .6rem; padding: .5rem .8rem; color: var(--wl-discret); background: var(--wl-fond); border: 1px solid transparent; border-radius: .65rem; }
    .esp-recherche:focus-within { border-color: var(--wl-bleu); }
    .esp-recherche input { flex: 1; min-width: 0; font: inherit; height: auto; padding: 0; font-size: .875rem; color: var(--wl-texte); background: none; border: 0; border-radius: 0; box-shadow: none; outline: none; }
    .esp-filet { margin: 0 -.85rem .2rem; border: 0; border-top: 1px solid var(--wl-bordure); }
    .esp-panneau-groupe { margin: .75rem .9rem .25rem; font-size: .8125rem; font-weight: 600; color: var(--wl-texte-doux); }
    .esp-panneau .esp-nav a.actif, .esp-tiroir-panneau .esp-nav a.actif { box-shadow: none; }
    .esp-vide { margin: .75rem .9rem; font-size: .875rem; color: var(--wl-discret); }

    .esp-colonne { min-width: 0; display: flex; flex-direction: column; }
    .esp-haut { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .85rem 1.75rem; background: rgb(255 255 255 / .88); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); border-bottom: 1px solid var(--wl-bordure); }
    .esp-salut { font-size: .9375rem; color: var(--wl-texte-doux); }
    .esp-salut b { color: var(--wl-texte); }
    .esp-profil { display: flex; align-items: center; gap: .75rem; }
    .esp-avatar { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; font-size: .8125rem; font-weight: 700; color: #fff; background: var(--wl-degrade-hero); border-radius: 50%; }
    .esp-contenu { flex: 1; padding: 2rem 1.75rem 4rem; }

    /* Barre d'onglets du bas (mobile) */
    .esp-bas { display: none; }
    /* Tiroir mobile : deux colonnes pour tout montrer sans défiler */
    nav.esp-tiroir { display: grid; grid-template-columns: 1fr 1fr; gap: .15rem .5rem; }
    nav.esp-tiroir p-button { grid-column: 1 / -1; }
    .esp-tiroir a, .esp-tiroir .esp-ouvre { display: flex; align-items: center; gap: .6rem; padding: .55rem .5rem; font: inherit; font-size: .875rem; font-weight: 600; color: var(--wl-bleu); text-align: left; text-decoration: none; background: none; border: 0; border-radius: .6rem; cursor: pointer; }
    .esp-tiroir a.actif, .esp-tiroir .esp-ouvre.actif { color: var(--wl-nuit); background: rgb(27 68 188 / .08); box-shadow: none; }
    .esp-tiroir-panneau .esp-panneau-haut { justify-content: flex-start; margin-left: 0; }

    @keyframes esp-entree { from { opacity: 0; transform: translateY(.9rem); } to { opacity: 1; transform: none; } }
    @keyframes esp-glisse { from { opacity: 0; transform: translateX(-.75rem); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: no-preference) {
      .esp-contenu > * { animation: esp-entree .45s ease backwards; }
      .esp-panneau, .esp-tiroir-panneau { animation: esp-glisse .25s ease backwards; }
      .esp-nav a, .esp-ouvre, .esp-pied-menu a, .esp-pied-menu button, .esp-menu app-esp-icone { transition: background-color .2s ease, color .2s ease, transform .2s ease; }
      .esp:not(.replie) .esp-nav a:hover, .esp:not(.replie) .esp-ouvre:hover { transform: translateX(3px); }
    }
    @media (max-width: 62rem) {
      .esp, .esp.replie { grid-template-columns: 1fr; }
      .esp-menu, .esp-panneau { display: none; }
      .esp-haut { padding: .7rem 1rem; }
      .esp-contenu { padding: 1.5rem 1rem 6rem; }
      .esp-bas { position: fixed; inset: auto 0 0 0; z-index: 30; display: flex; background: #fff; border-top: 1px solid var(--wl-bordure); box-shadow: 0 -6px 20px rgb(22 48 107 / .08); }
      .esp-bas a, .esp-bas button { flex: 1; display: grid; justify-items: center; gap: .15rem; padding: .55rem 0; font: inherit; font-size: .6875rem; font-weight: 600; color: var(--wl-texte-doux); text-decoration: none; background: none; border: 0; cursor: pointer; }
      .esp-bas a.actif { color: var(--wl-bleu); }
    }
  `,
  template: `
    <div class="esp wl-espace" [class.replie]="panneauVisible()">
      <aside class="esp-menu" aria-label="Menu du compte" (keydown.escape)="fermerCommerce()">
        <a class="esp-logo" routerLink="/" aria-label="Walima, site public"><img src="walima_logo_horizontal.svg" alt="Walima" /></a>
        <nav class="esp-nav">
          @for (e of principales(); track e.chemin) {
            <a [routerLink]="e.chemin" routerLinkActive="actif" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: !!e.exact }">
              <app-esp-icone [nom]="e.icone" />{{ panneauVisible() ? e.court : e.libelle }}
            </a>
          }
          @if (commerce.actif()) {
            <button #btnCommerce type="button" class="esp-ouvre" [class.actif]="surPageCommerce()" [attr.aria-expanded]="panneauVisible()" [attr.aria-controls]="panneauVisible() ? 'esp-panneau' : null" (click)="basculerCommerce()">
              <app-esp-icone nom="commerce" />{{ panneauVisible() ? 'Commerce' : 'Mon commerce' }}
              @if (!panneauVisible()) { <app-esp-icone class="esp-chevron" nom="chevron" [taille]="16" /> }
            </button>
          } @else {
            <a [routerLink]="lienCommerce().chemin" routerLinkActive="actif" ariaCurrentWhenActive="page">
              <app-esp-icone [nom]="lienCommerce().icone" />{{ lienCommerce().libelle }}
            </a>
          }
        </nav>
        <div class="esp-pied-menu">
          @if (auth.estAgent()) {
            <a [routerLink]="auth.estAdmin() ? '/admin' : '/associations'"><app-esp-icone nom="admin" />{{ panneauVisible() ? 'Admin' : 'Administration' }}</a>
          }
          <a routerLink="/"><app-esp-icone nom="site" />{{ panneauVisible() ? 'Site' : 'Site Walima' }}</a>
          <button type="button" (click)="quitter()"><app-esp-icone nom="sortie" />{{ panneauVisible() ? 'Sortir' : 'Se déconnecter' }}</button>
        </div>
      </aside>

      @if (panneauVisible()) {
        <section #panneau id="esp-panneau" class="esp-panneau" aria-labelledby="esp-panneau-titre" (keydown.escape)="fermerCommerce()">
          <div class="esp-panneau-haut">
            <h2 id="esp-panneau-titre">Mon commerce</h2>
            <button type="button" class="esp-fermer" aria-label="Fermer le menu du commerce" (click)="fermerCommerce()"><app-esp-icone nom="fermer" [taille]="16" /></button>
          </div>
          <ng-container *ngTemplateOutlet="contenuPanneau" />
        </section>
      }

      <div class="esp-colonne">
        <header class="esp-haut">
          <p class="esp-salut">Bonjour <b>{{ auth.user()?.firstName }}</b></p>
          <div class="esp-profil">
            <span class="esp-avatar" aria-hidden="true">{{ initiales() }}</span>
            <p-button label="Se déconnecter" severity="secondary" [outlined]="true" size="small" (onClick)="quitter()" />
          </div>
        </header>
        <main class="esp-contenu"><router-outlet /></main>
      </div>

      <nav class="esp-bas" aria-label="Navigation du bas">
        <a routerLink="/espace" routerLinkActive="actif" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }"><app-esp-icone nom="accueil" />Accueil</a>
        <a routerLink="/espace/solde" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-esp-icone nom="solde" />Solde</a>
        <a routerLink="/espace/tontines" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-esp-icone nom="tontines" />Tontines</a>
        <a routerLink="/espace/epargne" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-esp-icone nom="epargne" />Épargne</a>
        <button type="button" (click)="ouvrirTiroir()" aria-label="Ouvrir le menu"><app-esp-icone nom="menu" />Menu</button>
      </nav>

      <p-drawer [(visible)]="tiroir" position="bottom" header="Mon compte" styleClass="esp-tiroir" [style]="{ height: 'auto', maxHeight: '85vh' }">
        @if (tiroirCommerce()) {
          <div class="esp-tiroir-panneau" role="group" aria-labelledby="esp-tiroir-titre">
            <div class="esp-panneau-haut">
              <button type="button" class="esp-fermer" aria-label="Retour au menu du compte" (click)="retourTiroir()"><app-esp-icone nom="retour" [taille]="16" /></button>
              <h2 id="esp-tiroir-titre">Mon commerce</h2>
            </div>
            <ng-container *ngTemplateOutlet="contenuPanneau" />
          </div>
        } @else {
          <nav class="esp-tiroir">
            @for (e of principales(); track e.chemin) {
              <a [routerLink]="e.chemin" routerLinkActive="actif" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: !!e.exact }">
                <app-esp-icone [nom]="e.icone" />{{ e.libelle }}
              </a>
            }
            @if (commerce.actif()) {
              <button type="button" class="esp-ouvre esp-tiroir-commerce" [class.actif]="surPageCommerce()" (click)="ouvrirTiroirCommerce()">
                <app-esp-icone nom="commerce" />Mon commerce<app-esp-icone class="esp-chevron" nom="chevron" [taille]="16" />
              </button>
            } @else {
              <a [routerLink]="lienCommerce().chemin" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-esp-icone [nom]="lienCommerce().icone" />{{ lienCommerce().libelle }}</a>
            }
            @if (auth.estAgent()) {
              <a [routerLink]="auth.estAdmin() ? '/admin' : '/associations'"><app-esp-icone nom="admin" />Administration</a>
            }
            <a routerLink="/" (click)="tiroir.set(false)"><app-esp-icone nom="site" />Site Walima</a>
            <p-button label="Se déconnecter" severity="secondary" [outlined]="true" styleClass="w-full" (onClick)="quitter()" />
          </nav>
        }
      </p-drawer>

      <ng-template #contenuPanneau>
        <label class="esp-recherche">
          <app-esp-icone nom="recherche" [taille]="16" />
          <input type="search" class="esp-recherche-champ" placeholder="Rechercher…" aria-label="Rechercher dans le menu du commerce" [value]="recherche()" (input)="recherche.set($any($event.target).value)" />
        </label>
        <hr class="esp-filet" />
        <nav class="esp-nav" aria-label="Menu du commerce">
          @for (g of groupesFiltres(); track g.titre) {
            <p class="esp-panneau-groupe">{{ g.titre }}</p>
            @for (e of g.entrees; track e.chemin) {
              <a [routerLink]="e.chemin" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-esp-icone [nom]="e.icone" />{{ e.libelle }}</a>
            }
          } @empty {
            <p class="esp-vide" role="status">Aucune entrée ne correspond.</p>
          }
        </nav>
      </ng-template>
    </div>
  `,
})
export class EspaceCoque implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly retrait = inject(RetraitStore);
  protected readonly commerce = inject(CommerceStore);
  protected readonly tiroir = signal(false);
  /** Le tiroir mobile montre le second niveau « Mon commerce ». */
  protected readonly tiroirCommerce = signal(false);
  protected readonly recherche = signal('');
  private readonly url = signal(this.router.url);
  /** Panneau demandé ouvert : suit la page (ouvert sur une page du commerce), ✕ ou Échap le ferment. */
  private readonly commerceOuvert = signal(estPageCommerce(this.router.url));
  private readonly btnCommerce = viewChild<ElementRef<HTMLButtonElement>>('btnCommerce');
  private readonly panneau = viewChild<ElementRef<HTMLElement>>('panneau');

  protected readonly surPageCommerce = computed(() => estPageCommerce(this.url()));
  protected readonly panneauVisible = computed(() => this.commerce.actif() && this.commerceOuvert());
  protected readonly groupesFiltres = computed(() => filtrerGroupes(this.recherche()));

  protected readonly initiales = computed(() => {
    const u = this.auth.user();
    return ((u?.firstName?.[0] ?? '') + (u?.lastName?.[0] ?? '')).toUpperCase() || 'W';
  });

  protected readonly principales = computed<Entree[]>(() => [
    { chemin: '/espace', libelle: 'Accueil', court: 'Accueil', icone: 'accueil', exact: true },
    { chemin: '/espace/solde', libelle: 'Mon solde', court: 'Solde', icone: 'solde' },
    { chemin: '/espace/tontines', libelle: 'Mes tontines', court: 'Tontines', icone: 'tontines' },
    { chemin: '/espace/epargne', libelle: 'Mon épargne', court: 'Épargne', icone: 'epargne' },
    ...(this.retrait.possibilites()?.ouvert
      ? [{ chemin: '/espace/retrait', libelle: 'Retrait', court: 'Retrait', icone: 'retrait' }]
      : []),
    { chemin: '/espace/mesures-organisation', libelle: 'Mon organisation', court: 'Organisation', icone: 'organisation' },
  ]);

  /** Lien unique quand le commerce n'est pas actif (pas de second panneau). */
  protected readonly lienCommerce = computed<Entree>(() =>
    this.commerce.profil()
      ? { chemin: '/espace/dossier', libelle: 'Mon dossier', icone: 'admin' }
      : { chemin: '/espace/devenir-marchand', libelle: 'Devenir marchand', icone: 'commerce' },
  );

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      // Le tiroir mobile se ferme dès qu'on change de page ; le panneau suit la page.
      this.tiroir.set(false);
      this.url.set(e.urlAfterRedirects);
      this.commerceOuvert.set(estPageCommerce(e.urlAfterRedirects));
      if (!this.commerceOuvert()) this.recherche.set('');
    });
  }

  ngOnInit(): void {
    void this.retrait.charger();
    void this.commerce.charger();
  }

  protected basculerCommerce(): void {
    if (this.panneauVisible()) {
      this.fermerCommerce();
      return;
    }
    this.commerceOuvert.set(true);
    // Ouvert au clic : le focus va au champ de recherche, première étape du panneau.
    setTimeout(() => this.panneau()?.nativeElement.querySelector<HTMLInputElement>('.esp-recherche-champ')?.focus());
  }

  protected fermerCommerce(): void {
    if (!this.panneauVisible()) return;
    this.commerceOuvert.set(false);
    this.recherche.set('');
    setTimeout(() => this.btnCommerce()?.nativeElement.focus());
  }

  protected ouvrirTiroir(): void {
    this.tiroirCommerce.set(this.commerce.actif() && this.surPageCommerce());
    this.tiroir.set(true);
  }

  protected ouvrirTiroirCommerce(): void {
    this.tiroirCommerce.set(true);
  }

  protected retourTiroir(): void {
    this.tiroirCommerce.set(false);
    this.recherche.set('');
    setTimeout(() => document.querySelector<HTMLButtonElement>('.esp-tiroir-commerce')?.focus());
  }

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
