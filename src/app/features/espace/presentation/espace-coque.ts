import { Component, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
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
  exact?: boolean;
}

// Coque du compte utilisateur : menu latéral blanc à liens bleus sur grand écran, barre d'onglets en bas sur mobile,
// barre du haut avec le profil. Modèle de l'administration (docs/CHARTE-GRAPHIQUE.md §9).
@Component({
  selector: 'app-espace-coque',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, DrawerModule, EspIcone],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .esp { display: grid; grid-template-columns: 16.5rem 1fr; min-height: 100vh; font-family: var(--wl-police); color: var(--wl-texte); background: var(--wl-fond); }
    /* Menu blanc, liens bleus ; tient sans barre de défilement à 800 px de haut (16 entrées au plus). */
    .esp-menu { position: sticky; top: 0; display: flex; flex-direction: column; height: 100vh; padding: 1.1rem .85rem .75rem; color: var(--wl-bleu); background: #fff; border-right: 1px solid var(--wl-bordure); overflow-y: auto; scrollbar-width: none; }
    .esp-menu::-webkit-scrollbar { display: none; }
    .esp-logo { display: block; margin: 0 .5rem 1rem; }
    .esp-logo img { display: block; height: 2rem; }
    .esp-nav { display: grid; gap: .1rem; }
    .esp-groupe { margin: .7rem .9rem .25rem; font-size: .6875rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--wl-discret); }
    .esp-nav a { display: flex; align-items: center; gap: .75rem; padding: .45rem .9rem; font-size: .875rem; font-weight: 600; color: var(--wl-bleu); text-decoration: none; border-radius: .65rem; }
    .esp-nav a:hover { color: var(--wl-nuit); background: rgb(27 68 188 / .06); }
    .esp-nav a.actif { color: var(--wl-nuit); background: rgb(27 68 188 / .1); box-shadow: inset 3px 0 0 var(--wl-or); }
    .esp-pied-menu { margin-top: auto; padding-top: .5rem; display: grid; gap: .1rem; border-top: 1px solid var(--wl-bordure); }
    .esp-pied-menu a, .esp-pied-menu button { display: flex; align-items: center; gap: .75rem; width: 100%; padding: .4rem .9rem; font: inherit; font-size: .825rem; font-weight: 600; color: var(--wl-bleu); text-decoration: none; background: none; border: 0; border-radius: .65rem; cursor: pointer; }
    .esp-pied-menu a:hover, .esp-pied-menu button:hover { color: var(--wl-nuit); background: rgb(27 68 188 / .06); }

    .esp-colonne { min-width: 0; display: flex; flex-direction: column; }
    .esp-haut { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .85rem 1.75rem; background: rgb(255 255 255 / .88); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); border-bottom: 1px solid var(--wl-bordure); }
    .esp-salut { font-size: .9375rem; color: var(--wl-texte-doux); }
    .esp-salut b { color: var(--wl-texte); }
    .esp-profil { display: flex; align-items: center; gap: .75rem; }
    .esp-avatar { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; font-size: .8125rem; font-weight: 700; color: #fff; background: var(--wl-degrade-hero); border-radius: 50%; }
    .esp-contenu { flex: 1; padding: 2rem 1.75rem 4rem; }
    .esp-burger { display: none; }

    /* Barre d'onglets du bas (mobile) */
    .esp-bas { display: none; }
    /* Tiroir mobile : deux colonnes pour tout montrer sans défiler */
    nav.esp-tiroir { display: grid; grid-template-columns: 1fr 1fr; gap: .15rem .5rem; }
    nav.esp-tiroir .esp-groupe, nav.esp-tiroir p-button { grid-column: 1 / -1; }
    .esp-tiroir a { display: flex; align-items: center; gap: .6rem; padding: .55rem .5rem; font-size: .875rem; font-weight: 600; color: var(--wl-bleu); text-decoration: none; border-radius: .6rem; }
    .esp-tiroir a.actif { color: var(--wl-nuit); background: rgb(27 68 188 / .08); }
    .esp-tiroir .esp-groupe { margin: .5rem .5rem .1rem; }

    @keyframes esp-entree { from { opacity: 0; transform: translateY(.9rem); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: no-preference) {
      .esp-contenu > * { animation: esp-entree .45s ease backwards; }
      .esp-nav a, .esp-pied-menu a, .esp-pied-menu button { transition: background-color .2s ease, color .2s ease, transform .2s ease; }
      .esp-nav a:hover { transform: translateX(3px); }
    }
    @media (max-width: 62rem) {
      .esp { grid-template-columns: 1fr; }
      .esp-menu { display: none; }
      .esp-haut { padding: .7rem 1rem; }
      .esp-contenu { padding: 1.5rem 1rem 6rem; }
      .esp-bas { position: fixed; inset: auto 0 0 0; z-index: 30; display: flex; background: #fff; border-top: 1px solid var(--wl-bordure); box-shadow: 0 -6px 20px rgb(22 48 107 / .08); }
      .esp-bas a, .esp-bas button { flex: 1; display: grid; justify-items: center; gap: .15rem; padding: .55rem 0; font: inherit; font-size: .6875rem; font-weight: 600; color: var(--wl-texte-doux); text-decoration: none; background: none; border: 0; cursor: pointer; }
      .esp-bas a.actif { color: var(--wl-bleu); }
    }
  `,
  template: `
    <div class="esp wl-espace">
      <aside class="esp-menu" aria-label="Menu du compte">
        <a class="esp-logo" routerLink="/" aria-label="Walima, site public"><img src="walima_logo_horizontal.svg" alt="Walima" /></a>
        <nav class="esp-nav">
          @for (e of principales(); track e.chemin) {
            <a [routerLink]="e.chemin" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: !!e.exact }">
              <app-esp-icone [nom]="e.icone" />{{ e.libelle }}
            </a>
          }
          <p class="esp-groupe">Commerce</p>
          @for (e of commerceEntrees(); track e.chemin) {
            <a [routerLink]="e.chemin" routerLinkActive="actif">
              <app-esp-icone [nom]="e.icone" />{{ e.libelle }}
            </a>
          }
        </nav>
        <div class="esp-pied-menu">
          @if (auth.estAdmin()) {
            <a routerLink="/admin"><app-esp-icone nom="admin" />Administration</a>
          }
          <a routerLink="/"><app-esp-icone nom="site" />Site Walima</a>
          <button type="button" (click)="quitter()"><app-esp-icone nom="sortie" />Se déconnecter</button>
        </div>
      </aside>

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
        <a routerLink="/espace" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }"><app-esp-icone nom="accueil" />Accueil</a>
        <a routerLink="/espace/solde" routerLinkActive="actif"><app-esp-icone nom="solde" />Solde</a>
        <a routerLink="/espace/tontines" routerLinkActive="actif"><app-esp-icone nom="tontines" />Tontines</a>
        <a routerLink="/espace/epargne" routerLinkActive="actif"><app-esp-icone nom="epargne" />Épargne</a>
        <button type="button" (click)="tiroir.set(true)" aria-label="Ouvrir le menu"><app-esp-icone nom="menu" />Menu</button>
      </nav>

      <p-drawer [(visible)]="tiroir" position="bottom" header="Mon compte" styleClass="esp-tiroir" [style]="{ height: 'auto', maxHeight: '85vh' }">
        <nav class="esp-tiroir">
          @for (e of principales(); track e.chemin) {
            <a [routerLink]="e.chemin" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: !!e.exact }">
              <app-esp-icone [nom]="e.icone" />{{ e.libelle }}
            </a>
          }
          <p class="esp-groupe">Commerce</p>
          @for (e of commerceEntrees(); track e.chemin) {
            <a [routerLink]="e.chemin" routerLinkActive="actif"><app-esp-icone [nom]="e.icone" />{{ e.libelle }}</a>
          }
          @if (auth.estAdmin()) {
            <a routerLink="/admin"><app-esp-icone nom="admin" />Administration</a>
          }
          <a routerLink="/" (click)="tiroir.set(false)"><app-esp-icone nom="site" />Site Walima</a>
          <p-button label="Se déconnecter" severity="secondary" [outlined]="true" styleClass="w-full" (onClick)="quitter()" />
        </nav>
      </p-drawer>
    </div>
  `,
})
export class EspaceCoque implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly retrait = inject(RetraitStore);
  private readonly commerce = inject(CommerceStore);
  protected readonly tiroir = signal(false);

  protected readonly initiales = computed(() => {
    const u = this.auth.user();
    return ((u?.firstName?.[0] ?? '') + (u?.lastName?.[0] ?? '')).toUpperCase() || 'W';
  });

  protected readonly principales = computed<Entree[]>(() => [
    { chemin: '/espace', libelle: 'Accueil', icone: 'accueil', exact: true },
    { chemin: '/espace/solde', libelle: 'Mon solde', icone: 'solde' },
    { chemin: '/espace/tontines', libelle: 'Mes tontines', icone: 'tontines' },
    { chemin: '/espace/epargne', libelle: 'Mon épargne', icone: 'epargne' },
    ...(this.retrait.possibilites()?.ouvert
      ? [{ chemin: '/espace/retrait', libelle: 'Retrait', icone: 'retrait' }]
      : []),
    { chemin: '/espace/mesures-organisation', libelle: 'Mon organisation', icone: 'organisation' },
  ]);

  protected readonly commerceEntrees = computed<Entree[]>(() =>
    this.commerce.actif()
      ? [
          { chemin: '/espace/commerce', libelle: 'Mon commerce', icone: 'commerce' },
          { chemin: '/espace/dossier', libelle: 'Mon dossier', icone: 'admin' },
          { chemin: '/espace/catalogue', libelle: 'Mon catalogue', icone: 'catalogue' },
          { chemin: '/espace/commandes', libelle: 'Commandes', icone: 'commandes' },
          { chemin: '/espace/ventes', libelle: 'Mes ventes', icone: 'ventes' },
          { chemin: '/espace/reclamations', libelle: 'Réclamations', icone: 'admin' },
          { chemin: '/espace/avis', libelle: 'Avis', icone: 'fidelite' },
          { chemin: '/espace/fidelite', libelle: 'Fidélité', icone: 'fidelite' },
          { chemin: '/espace/pro', libelle: 'Pro', icone: 'fidelite' },
          { chemin: '/espace/alertes', libelle: 'Alertes', icone: 'admin' },
          { chemin: '/espace/notifications', libelle: 'Notifications', icone: 'cloche' },
        ]
      : this.commerce.profil()
        ? [{ chemin: '/espace/dossier', libelle: 'Mon dossier', icone: 'admin' }]
        : [{ chemin: '/espace/devenir-marchand', libelle: 'Devenir marchand', icone: 'commerce' }],
  );

  constructor() {
    // Le tiroir mobile se ferme dès qu'on change de page.
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.tiroir.set(false));
  }

  ngOnInit(): void {
    void this.retrait.charger();
    void this.commerce.charger();
  }

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
