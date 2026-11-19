import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { messageDErreur } from '../../shared/message-erreur';
import { AuthCadre } from './auth-cadre';
import { AuthChampPin } from './auth-champ-pin';
import { AuthChampTelephone } from './auth-champ-telephone';
import { AuthService } from './auth.service';
import { ERREUR_TELEPHONE, identifiantNormalise } from './telephone';

// Code secret oublié : on demande un code (SMS ou e-mail), puis on en choisit un nouveau.
@Component({
  selector: 'app-mot-de-passe-oublie',
  imports: [FormsModule, RouterLink, AuthCadre, AuthChampPin, AuthChampTelephone],
  template: `
    <app-auth-cadre>
      @if (etape() === 'demande') {
        <h1 class="auth-titre">Code secret oublié</h1>
        <p class="auth-sous">Indiquez votre e-mail ou votre téléphone : nous vous envoyons un code pour en choisir un nouveau.</p>
        <form class="auth-form" (ngSubmit)="demander()">
          <app-auth-champ-telephone libelle="E-mail ou téléphone" nom="id" [emailAccepte]="true" [(valeur)]="identifiant" />
          <button class="auth-bouton" [disabled]="occupe()">Recevoir un code</button>
        </form>
      } @else if (etape() === 'reinitialisation') {
        <h1 class="auth-titre">Nouveau code secret</h1>
        <p class="auth-sous">Saisissez le code reçu {{ moyen() === 'sms' ? 'par SMS' : 'par e-mail' }}, puis choisissez votre nouveau code secret.</p>
        <form class="auth-form" (ngSubmit)="reinitialiser()">
          <label class="auth-champ">
            <span class="auth-label">Code reçu (6 chiffres)</span>
            <span class="auth-saisie"><input name="code" inputmode="numeric" maxlength="6" [(ngModel)]="code" autocomplete="one-time-code" placeholder="000000" required /></span>
          </label>
          <div class="auth-deux">
            <app-auth-champ-pin libelle="Nouveau code (4 chiffres)" nom="pin" autocompletion="new-password" [(valeur)]="pin" />
            <app-auth-champ-pin libelle="Confirmer le code" nom="pin2" autocompletion="new-password" [(valeur)]="confirmation" />
          </div>
          <button class="auth-bouton" [disabled]="occupe()">Changer mon code secret</button>
        </form>
      } @else {
        <h1 class="auth-titre">C'est fait</h1>
        <p class="auth-info" role="status">Votre code secret a été changé. Vous pouvez vous connecter.</p>
        <button class="auth-bouton" type="button" (click)="allerConnexion()">Se connecter</button>
      }
      @if (erreur()) { <p class="auth-erreur" role="alert">{{ erreur() }}</p> }
      @if (etape() !== 'fait') {
        <p class="auth-pied"><a class="auth-lien" routerLink="/connexion">Retour à la connexion</a></p>
      }
    </app-auth-cadre>
  `,
})
export class MotDePasseOublie {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  identifiant = '';
  code = '';
  pin = '';
  confirmation = '';
  private jeton = '';
  readonly etape = signal<'demande' | 'reinitialisation' | 'fait'>('demande');
  readonly moyen = signal<'sms' | 'email'>('sms');
  readonly erreur = signal('');
  readonly occupe = signal(false);

  async demander(): Promise<void> {
    const id = identifiantNormalise(this.identifiant);
    if (!id) {
      this.erreur.set(ERREUR_TELEPHONE);
      return;
    }
    await this.executer(async () => {
      const r = await this.auth.demanderReinitialisation(id);
      this.jeton = r.resetToken;
      this.moyen.set(r.deliveryMethod);
      this.etape.set('reinitialisation');
    });
  }

  async reinitialiser(): Promise<void> {
    if (this.pin !== this.confirmation) {
      this.erreur.set('Les deux codes secrets ne sont pas identiques.');
      return;
    }
    await this.executer(async () => {
      await this.auth.reinitialiser(this.jeton, this.code.trim(), this.pin);
      this.etape.set('fait');
    });
  }

  allerConnexion(): void {
    void this.router.navigateByUrl('/connexion');
  }

  private async executer(action: () => Promise<void>): Promise<void> {
    this.erreur.set('');
    this.occupe.set(true);
    try {
      await action();
    } catch (e) {
      this.erreur.set(messageDErreur(e));
    } finally {
      this.occupe.set(false);
    }
  }
}