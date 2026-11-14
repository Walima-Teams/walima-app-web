import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-accueil',
  template: `
    <header class="barre">
      <strong>Walima — Administration</strong>
      <nav aria-label="Menu principal">
        <a href="/" aria-current="page">Accueil</a>
      </nav>
      <span class="espace"></span>
      <span>{{ auth.user()?.firstName }} {{ auth.user()?.lastName }}</span>
      <button (click)="quitter()">Se déconnecter</button>
    </header>
    <main class="contenu"><h1>Accueil</h1></main>
  `,
})
export class Accueil {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
