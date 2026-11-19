import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { messageDErreur } from '../../shared/message-erreur';
import { AuthCadre } from './auth-cadre';
import { AuthChampPin } from './auth-champ-pin';
import { AuthChampTelephone } from './auth-champ-telephone';
import { AuthService } from './auth.service';
import { ERREUR_TELEPHONE, normaliserTelephone } from './telephone';

// Inscription en deux temps : les informations, puis le code reçu par SMS quand le serveur l'exige.
@Component({
  selector: 'app-inscription',
  imports: [FormsModule, RouterLink, AuthCadre, AuthChampPin, AuthChampTelephone],
  template: `
    <app-auth-cadre>
      @if (etape() === 'formulaire') {
        <h1 class="auth-titre">Créer un compte</h1>
        <p class="auth-sous">Quelques informations suffisent pour rejoindre Walima.</p>
        <form class="auth-form" (ngSubmit)="valider()">
          <div class="auth-deux">
            <label class="auth-champ">
              <span class="auth-label">Prénom</span>
              <span class="auth-saisie"><input name="prenom" [(ngModel)]="prenom" autocomplete="given-name" minlength="2" maxlength="50" required /></span>
            </label>
            <label class="auth-champ">
              <span class="auth-label">Nom</span>
              <span class="auth-saisie"><input name="nom" [(ngModel)]="nom" autocomplete="family-name" minlength="2" maxlength="50" required /></span>
            </label>
          </div>
          <app-auth-champ-telephone [(valeur)]="telephone" />
          <label class="auth-champ">
            <span class="auth-label">E-mail (facultatif)</span>
            <span class="auth-saisie"><input name="email" type="email" [(ngModel)]="email" autocomplete="email" placeholder="vous@exemple.com" /></span>
          </label>
          <div class="auth-deux">
            <app-auth-champ-pin libelle="Code secret (4 chiffres)" nom="pin" autocompletion="new-password" [(valeur)]="pin" />
            <app-auth-champ-pin libelle="Confirmer le code" nom="pin2" autocompletion="new-password" [(valeur)]="confirmation" />
          </div>
          <button class="auth-bouton" [disabled]="occupe()">Créer mon compte</button>
        </form>
        <p class="auth-pied">Déjà inscrit ? <a class="auth-lien" routerLink="/connexion">Se connecter</a></p>
      } @else {
        <h1 class="auth-titre">Vérifiez votre numéro</h1>
        <p class="auth-sous">Un code à 6 chiffres vient d'être envoyé par SMS au {{ telephoneNormalise() }}.</p>
        <form class="auth-form" (ngSubmit)="validerCode()">
          <label class="auth-champ">
            <span class="auth-label">Code reçu (6 chiffres)</span>
            <span class="auth-saisie"><input name="code" inputmode="numeric" maxlength="6" [(ngModel)]="code" autocomplete="one-time-code" placeholder="000000" required /></span>
          </label>
          <button class="auth-bouton" [disabled]="occupe()">Valider et créer mon compte</button>
        </form>
        <p class="auth-pied"><a class="auth-lien" href="javascript:void(0)" (click)="retour()">Modifier mes informations</a></p>
      }
      @if (erreur()) { <p class="auth-erreur" role="alert">{{ erreur() }}</p> }
    </app-auth-cadre>
  `,
})
export class Inscription {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  prenom = '';
  nom = '';
  telephone = '';
  email = '';
  pin = '';
  confirmation = '';
  code = '';
  readonly etape = signal<'formulaire' | 'code'>('formulaire');
  readonly erreur = signal('');
  readonly occupe = signal(false);

  telephoneNormalise(): string {
    return normaliserTelephone(this.telephone) ?? '';
  }

  async valider(): Promise<void> {
    if (!normaliserTelephone(this.telephone)) {
      this.erreur.set(ERREUR_TELEPHONE);
      return;
    }
    if (this.pin !== this.confirmation) {
      this.erreur.set('Les deux codes secrets ne sont pas identiques.');
      return;
    }
    await this.executer(async () => {
      if (await this.auth.demanderCodeInscription(this.telephoneNormalise())) {
        this.etape.set('code');
      } else {
        await this.creer();
      }
    });
  }

  async validerCode(): Promise<void> {
    await this.executer(() => this.creer(this.code.trim()));
  }

  retour(): void {
    this.erreur.set('');
    this.etape.set('formulaire');
  }

  private async creer(otpCode?: string): Promise<void> {
    const email = this.email.trim();
    await this.auth.inscrire({
      firstName: this.prenom.trim(),
      lastName: this.nom.trim(),
      phoneNumber: this.telephoneNormalise(),
      ...(email ? { email } : {}),
      password: this.pin,
      confirmPassword: this.confirmation,
      ...(otpCode ? { otpCode } : {}),
    });
    await this.router.navigateByUrl('/espace');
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