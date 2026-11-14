import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

// shortcut: page d'accueil vide de l'espace utilisateur, remplie par 28.5 (solde et historique).
@Component({
  selector: 'app-espace-page',
  template: `
    <main class="carte">
      <h1>Bonjour {{ auth.user()?.firstName }}</h1>
      <p>Votre espace Walima.</p>
      <button (click)="quitter()">Se déconnecter</button>
    </main>
  `,
})
export class EspacePage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
