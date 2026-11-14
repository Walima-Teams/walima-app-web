import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth.service';

/** Coquille commune des pages admin : menu latéral, barre du haut, zone de contenu. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: grid; grid-template-columns: 15rem 1fr; min-height: 100vh; }
    .menu { background: #14213d; color: #e5e9f2; padding: 1.25rem 0.75rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .marque { font-weight: 700; font-size: 1.15rem; padding: 0 0.75rem; }
    .marque small { display: block; font-weight: 400; font-size: 0.75rem; opacity: 0.7; }
    nav { display: flex; flex-direction: column; gap: 0.25rem; }
    nav a { color: inherit; text-decoration: none; padding: 0.65rem 0.75rem; border-radius: 0.5rem; }
    nav a:hover { background: rgba(255, 255, 255, 0.08); }
    nav a.actif { background: #fca311; color: #14213d; font-weight: 600; }
    .principal { display: flex; flex-direction: column; min-width: 0; }
    .haut { display: flex; align-items: center; gap: 1rem; padding: 0.9rem 1.5rem; background: #fff; border-bottom: 1px solid #e3e6ec; }
    .haut h1 { margin: 0; font-size: 1.25rem; flex: 1; }
    .moi { color: #4a5368; }
    .haut button { padding: 0.5rem 0.9rem; border: 1px solid #c9ced8; background: #fff; border-radius: 0.5rem; cursor: pointer; }
    .haut button:hover { background: #f1f3f7; }
    main { padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; }
    @media (max-width: 48rem) {
      :host { grid-template-columns: 1fr; }
      .menu { flex-direction: row; align-items: center; padding: 0.5rem; gap: 0.75rem; overflow-x: auto; }
      nav { flex-direction: row; }
    }
  `,
  template: `
    <aside class="menu">
      <div class="marque">Walima<small>Administration</small></div>
      <nav aria-label="Menu principal">
        <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }">
          Tableau de bord
        </a>
        <a routerLink="/tarifs" routerLinkActive="actif">Tarifs</a>
      </nav>
    </aside>
    <div class="principal">
      <header class="haut">
        <h1>{{ titre() }}</h1>
        <span class="moi">{{ auth.user()?.firstName }} {{ auth.user()?.lastName }}</span>
        <button type="button" (click)="quitter()">Se déconnecter</button>
      </header>
      <main><ng-content /></main>
    </div>
  `,
})
export class AdminShell {
  readonly titre = input.required<string>();
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
