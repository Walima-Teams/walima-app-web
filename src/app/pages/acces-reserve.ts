import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-acces-reserve',
  template: `
    <main class="carte">
      <h1>Accès réservé</h1>
      <p>Cette administration est réservée aux administrateurs de Walima.</p>
      <button (click)="quitter()">Changer de compte</button>
    </main>
  `,
})
export class AccesReserve {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
