import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthCadre } from './auth-cadre';
import { AuthChampPin } from './auth-champ-pin';
import { AuthChampTelephone } from './auth-champ-telephone';
import { AuthService } from './auth.service';
import { ERREUR_TELEPHONE, identifiantNormalise } from './telephone';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, RouterLink, AuthCadre, AuthChampPin, AuthChampTelephone],
  template: `
    <app-auth-cadre>
      @if (etape() === 'identifiants') {
        <h1 class="auth-titre">Bon retour</h1>
        <p class="auth-sous">Connectez-vous pour gérer l'argent de votre communauté.</p>
        <form class="auth-form" (ngSubmit)="valider()">
          <app-auth-champ-telephone libelle="E-mail ou téléphone" nom="id" [emailAccepte]="true" [(valeur)]="identifiant" />
          <app-auth-champ-pin libelle="Code secret (4 chiffres)" nom="pin" autocompletion="current-password" [(valeur)]="pin" />
          <div class="auth-ligne"><a class="auth-lien" routerLink="/mot-de-passe-oublie">Code secret oublié ?</a></div>
          <button class="auth-bouton" [disabled]="occupe()">Se connecter</button>
        </form>
        <p class="auth-pied">Pas encore de compte ? <a class="auth-lien" routerLink="/inscription">Créer un compte</a></p>
      } @else {
        <h1 class="auth-titre">Vérification</h1>
        <p class="auth-sous">Saisissez le code à 6 chiffres que vous venez de recevoir.</p>
        <form class="auth-form" (ngSubmit)="validerCode()">
          <label class="auth-champ">
            <span class="auth-label">Code reçu (6 chiffres)</span>
            <span class="auth-saisie">
              <input name="code" inputmode="numeric" maxlength="6" [(ngModel)]="code" autocomplete="one-time-code" placeholder="000000" required />
            </span>
          </label>
          <button class="auth-bouton" [disabled]="occupe()">Valider</button>
        </form>
      }
      @if (erreur()) { <p class="auth-erreur" role="alert">{{ erreur() }}</p> }
    </app-auth-cadre>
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
    const id = identifiantNormalise(this.identifiant);
    if (!id) {
      this.erreur.set(ERREUR_TELEPHONE);
      return;
    }
    await this.executer(async () => {
      if ((await this.auth.connecter(id, this.pin)) === 'code') {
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