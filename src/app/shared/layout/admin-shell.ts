import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/**
 * Coquille commune des pages admin. Le menu latéral et la barre du haut sont
 * fixes ; seule la zone de contenu défile.
 */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: grid; grid-template-columns: 16rem minmax(0, 1fr); height: 100vh; overflow: hidden; }
    .menu { background: var(--nuit); color: #e6ebf7; display: flex; flex-direction: column; padding: 1.25rem 0.9rem; overflow-y: auto; }
    .logo { display: block; padding: 0.25rem 0.6rem 1.5rem; }
    .logo img { height: 2rem; width: auto; display: block; }
    .rubrique { font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: #8d9ccb; padding: 0 0.75rem 0.5rem; }
    nav { display: flex; flex-direction: column; gap: 0.2rem; }
    nav a { display: flex; align-items: center; gap: 0.7rem; color: inherit; text-decoration: none; padding: 0.65rem 0.75rem; border-radius: 0.55rem; font-size: 0.95rem; }
    nav a:hover { background: rgba(255, 255, 255, 0.08); }
    nav a.actif { background: var(--bleu); color: #fff; font-weight: 600; }
    nav svg { width: 1.15rem; height: 1.15rem; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .pied { margin-top: auto; padding: 1rem 0.75rem 0; font-size: 0.75rem; color: #8d9ccb; }
    .principal { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .haut { flex: none; display: flex; align-items: center; gap: 1rem; padding: 0 1.75rem; height: 4rem; background: var(--surface); border-bottom: 1px solid var(--bordure); }
    .haut h1 { margin: 0; font-size: 1.25rem; flex: 1; }
    .profil { display: flex; align-items: center; gap: 0.65rem; }
    .initiales { width: 2.25rem; height: 2.25rem; border-radius: 50%; background: var(--bleu-clair); color: var(--bleu); display: grid; place-items: center; font-weight: 700; font-size: 0.85rem; }
    .nom { font-size: 0.9rem; font-weight: 600; color: var(--texte); line-height: 1.2; }
    .role { display: block; font-size: 0.75rem; font-weight: 400; color: var(--discret); }
    main { flex: 1; min-height: 0; overflow-y: auto; padding: 1.75rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .contenu { width: 100%; max-width: 80rem; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }
    @media (max-width: 48rem) {
      :host { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
      .menu { flex-direction: row; align-items: center; padding: 0.5rem 0.75rem; gap: 1rem; overflow-x: auto; overflow-y: hidden; }
      .logo { padding: 0; }
      .rubrique, .pied { display: none; }
      nav { flex-direction: row; }
      .nom, .role { display: none; }
      .haut { padding: 0 1rem; }
      main { padding: 1rem; }
    }
  `,
  template: `
    <aside class="menu">
      <a class="logo" routerLink="/admin" aria-label="Walima, accueil">
        <img src="walima_logo_horizontal_sombre.svg" alt="Walima" />
      </a>
      <div class="rubrique">Pilotage</div>
      <nav aria-label="Menu principal">
        <a routerLink="/admin" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="7" height="9" rx="1.5" />
            <rect x="14" y="3" width="7" height="5" rx="1.5" />
            <rect x="14" y="12" width="7" height="9" rx="1.5" />
            <rect x="3" y="16" width="7" height="5" rx="1.5" />
          </svg>
          Tableau de bord
        </a>
        <a routerLink="/tarifs" routerLinkActive="actif">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
            <circle cx="7.5" cy="7.5" r="1.2" />
          </svg>
          Tarifs
        </a>
        <a routerLink="/mesures-succes" routerLinkActive="actif">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </svg>
          Mesures de succès
        </a>
      </nav>
      <div class="pied">Administration Walima</div>
    </aside>
    <div class="principal">
      <header class="haut">
        <h1>{{ titre() }}</h1>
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
  `,
})
export class AdminShell {
  readonly titre = input.required<string>();
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly initiales = computed(() => {
    const u = this.auth.user();
    return `${u?.firstName?.[0] ?? ''}${u?.lastName?.[0] ?? ''}`.toUpperCase() || 'W';
  });

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
