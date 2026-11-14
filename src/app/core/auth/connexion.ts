import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule],
  template: `
    <main class="carte">
      <h1>Walima</h1>
      @if (etape() === 'identifiants') {
        <form (ngSubmit)="valider()">
          <label>Email ou téléphone
            <input name="id" [(ngModel)]="identifiant" autocomplete="username" required />
          </label>
          <label>Code secret (4 chiffres)
            <input name="pin" type="password" inputmode="numeric" maxlength="4"
                   [(ngModel)]="pin" autocomplete="current-password" required />
          </label>
          <button [disabled]="occupe()">Se connecter</button>
        </form>
      } @else {
        <form (ngSubmit)="validerCode()">
          <label>Code reçu (6 chiffres)
            <input name="code" inputmode="numeric" maxlength="6" [(ngModel)]="code"
                   autocomplete="one-time-code" required />
          </label>
          <button [disabled]="occupe()">Valider</button>
        </form>
      }
      @if (erreur()) { <p class="erreur" role="alert">{{ erreur() }}</p> }
    </main>
  `,
})
export class Connexion {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  identifiant = '';
  pin = '';
  code = '';
  readonly etape = signal<'identifiants' | 'code'>('identifiants');
  readonly erreur = signal('');
  readonly occupe = signal(false);

  async valider(): Promise<void> {
    await this.executer(async () => {
      if ((await this.auth.connecter(this.identifiant.trim(), this.pin)) === 'code') {
        this.etape.set('code');
      } else {
        await this.arriver();
      }
    });
  }

  async validerCode(): Promise<void> {
    await this.executer(async () => {
      await this.auth.verifierCode(this.code.trim());
      await this.arriver();
    });
  }

  private async arriver(): Promise<void> {
    await this.router.navigateByUrl(this.auth.estAdmin() ? '/admin' : '/espace');
  }

  private async executer(action: () => Promise<void>): Promise<void> {
    this.erreur.set('');
    this.occupe.set(true);
    try {
      await action();
    } catch (e) {
      this.erreur.set(
        e instanceof HttpErrorResponse && e.status === 0
          ? 'Serveur injoignable.'
          : (e as HttpErrorResponse).error?.message?.toString() ?? 'Connexion refusée.',
      );
    } finally {
      this.occupe.set(false);
    }
  }
}
