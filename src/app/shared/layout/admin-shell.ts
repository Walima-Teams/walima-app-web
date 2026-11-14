import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

type ModeMenu = 'laterale' | 'repliee' | 'horizontale';

const CLE_MODE = 'walima.menu';
const MODES: { valeur: ModeMenu; libelle: string; icone: string }[] = [
  { valeur: 'laterale', libelle: 'Menu à gauche', icone: 'M3 4h18v16H3zM9 4v16' },
  { valeur: 'repliee', libelle: 'Menu à gauche, réduit', icone: 'M3 4h18v16H3zM7 4v16' },
  { valeur: 'horizontale', libelle: 'Menu en haut', icone: 'M3 4h18v16H3zM3 9h18' },
];
const LIENS = [
  { lien: '/admin', libelle: 'Tableau de bord', exact: true, icone: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z' },
  { lien: '/tarifs', libelle: 'Tarifs', exact: false, icone: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01' },
  { lien: '/mesures-succes', libelle: 'Mesures de succès', exact: false, icone: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
];

/** Lit le mode enregistré sur cet appareil ; tout autre contenu retombe sur « laterale ». */
function modeEnregistre(): ModeMenu {
  try {
    const v = localStorage.getItem(CLE_MODE);
    return MODES.some((m) => m.valeur === v) ? (v as ModeMenu) : 'laterale';
  } catch {
    return 'laterale';
  }
}

/**
 * Coquille commune des pages admin. Menu blanc aux liens bleus, au choix de
 * l'utilisateur : à gauche, à gauche réduit (icônes) ou en haut. La barre du
 * haut et le menu sont fixes ; seule la zone de contenu défile.
 */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; height: 100vh; overflow: hidden; }
    .coque { display: grid; grid-template-columns: 16rem minmax(0, 1fr); height: 100%; transition: grid-template-columns 0.2s; }
    .coque.repliee { grid-template-columns: 4.75rem minmax(0, 1fr); }
    .coque.horizontale { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }

    .menu { background: var(--surface); border-right: 1px solid var(--bordure); display: flex; flex-direction: column; padding: 1.25rem 0.9rem; overflow-y: auto; overflow-x: hidden; }
    .logo { display: block; padding: 0.25rem 0.6rem 1.5rem; }
    .logo img { height: 2rem; width: auto; display: block; }
    .rubrique { font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--discret); padding: 0 0.75rem 0.5rem; }
    nav { display: flex; flex-direction: column; gap: 0.2rem; }
    nav a { position: relative; display: flex; align-items: center; gap: 0.7rem; color: var(--bleu); text-decoration: none; padding: 0.65rem 0.75rem; border-radius: 0.55rem; font-size: 0.95rem; font-weight: 500; white-space: nowrap; }
    nav a:hover { background: var(--bleu-clair); }
    nav a.actif { background: var(--bleu); color: #fff; font-weight: 600; box-shadow: 0 4px 10px rgba(27, 68, 188, 0.25); }
    nav svg { width: 1.2rem; height: 1.2rem; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .pied { margin-top: auto; padding: 1rem 0.75rem 0; font-size: 0.75rem; color: var(--discret); white-space: nowrap; }

    /* Réduit : icônes seules */
    .repliee .menu { padding: 1.25rem 0.6rem; align-items: center; }
    .repliee .logo { padding: 0.25rem 0 1.5rem; }
    .repliee .logo img { width: 2.4rem; object-fit: cover; object-position: left center; }
    .repliee .rubrique, .repliee .pied, .repliee .libelle { display: none; }
    .repliee nav a { justify-content: center; padding: 0.7rem; }

    /* En haut : une barre de navigation au-dessus de la barre de titre */
    .horizontale .menu { flex-direction: row; align-items: center; gap: 1.5rem; padding: 0 1.75rem; height: 3.75rem; border-right: 0; border-bottom: 1px solid var(--bordure); overflow: visible; }
    .horizontale .logo { padding: 0; }
    .horizontale .rubrique, .horizontale .pied { display: none; }
    .horizontale nav { flex-direction: row; gap: 0.25rem; }
    .horizontale nav a { padding: 0.5rem 0.9rem; }
    .horizontale .rangee { display: grid; grid-template-rows: auto auto minmax(0, 1fr); min-height: 0; }

    .principal { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .haut { flex: none; display: flex; align-items: center; gap: 1rem; padding: 0 1.75rem; height: 4rem; background: var(--surface); border-bottom: 1px solid var(--bordure); }
    .haut h1 { margin: 0; font-size: 1.25rem; flex: 1; }
    .modes { display: flex; gap: 0.15rem; padding: 0.2rem; background: var(--fond); border: 1px solid var(--bordure); border-radius: 0.6rem; }
    .modes button { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 0; border-radius: 0.45rem; background: transparent; color: var(--discret); }
    .modes button:hover { color: var(--bleu); }
    .modes button[aria-pressed='true'] { background: var(--surface); color: var(--bleu); box-shadow: var(--ombre); }
    .modes svg { width: 1.1rem; height: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .profil { display: flex; align-items: center; gap: 0.65rem; }
    .initiales { width: 2.25rem; height: 2.25rem; border-radius: 50%; background: var(--bleu-clair); color: var(--bleu); display: grid; place-items: center; font-weight: 700; font-size: 0.85rem; }
    .nom { font-size: 0.9rem; font-weight: 600; color: var(--texte); line-height: 1.2; }
    .role { display: block; font-size: 0.75rem; font-weight: 400; color: var(--discret); }
    main { flex: 1; min-height: 0; overflow-y: auto; padding: 1.75rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .contenu { width: 100%; max-width: 80rem; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }

    /* Petit écran : toujours une barre de liens en haut, quel que soit le choix */
    @media (max-width: 48rem) {
      .coque, .coque.repliee, .coque.horizontale { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
      .menu, .repliee .menu, .horizontale .menu { flex-direction: row; align-items: center; height: auto; padding: 0.5rem 0.75rem; gap: 1rem; overflow-x: auto; overflow-y: hidden; border-right: 0; border-bottom: 1px solid var(--bordure); }
      .logo, .repliee .logo { padding: 0; }
      .rubrique, .pied { display: none; }
      nav { flex-direction: row; }
      .repliee .libelle { display: inline; }
      .nom, .role, .modes { display: none; }
      .haut { padding: 0 1rem; }
      main { padding: 1rem; }
    }
  `,
  template: `
    <div class="coque" [class]="mode()">
      <aside class="menu">
        <a class="logo" routerLink="/admin" aria-label="Walima, accueil">
          <img src="walima_logo_horizontal.svg" alt="Walima" />
        </a>
        <div class="rubrique">Pilotage</div>
        <nav aria-label="Menu principal">
          @for (l of liens; track l.lien) {
            <a
              [routerLink]="l.lien"
              routerLinkActive="actif"
              [routerLinkActiveOptions]="{ exact: l.exact }"
              [attr.title]="mode() === 'repliee' ? l.libelle : null"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="l.icone" /></svg>
              <span class="libelle">{{ l.libelle }}</span>
            </a>
          }
        </nav>
        <div class="pied">Administration Walima</div>
      </aside>
      <div class="principal">
        <header class="haut">
          <h1>{{ titre() }}</h1>
          <div class="modes" role="group" aria-label="Disposition du menu">
            @for (m of modes; track m.valeur) {
              <button
                type="button"
                [attr.aria-pressed]="mode() === m.valeur"
                [attr.aria-label]="m.libelle"
                [attr.title]="m.libelle"
                (click)="choisir(m.valeur)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="m.icone" /></svg>
              </button>
            }
          </div>
          <div class="profil">
            <span class="initiales" aria-hidden="true">{{ initiales() }}</span>
            <span class="nom">
              {{ auth.user()?.firstName }} {{ auth.user()?.lastName }}
              <span class="role">Super administrateur</span>
            </span>
          </div>
          <button type="button" class="btn" (click)="quitter()">Se déconnecter</button>
        </header>
        <main>
          <div class="contenu"><ng-content /></div>
        </main>
      </div>
    </div>
  `,
})
export class AdminShell {
  readonly titre = input.required<string>();
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly liens = LIENS;
  protected readonly modes = MODES;
  protected readonly mode = signal<ModeMenu>(modeEnregistre());

  protected readonly initiales = computed(() => {
    const u = this.auth.user();
    return `${u?.firstName?.[0] ?? ''}${u?.lastName?.[0] ?? ''}`.toUpperCase() || 'W';
  });

  protected choisir(m: ModeMenu): void {
    this.mode.set(m);
    try {
      localStorage.setItem(CLE_MODE, m);
    } catch {
      // shortcut: navigation privée sans stockage, le choix ne dure que la page ; à revoir si gênant.
    }
  }

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
