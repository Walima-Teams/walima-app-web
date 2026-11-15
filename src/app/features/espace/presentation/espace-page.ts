import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { RetraitStore } from '../../retrait/application/retrait.store';

// shortcut: accueil de l'espace = liste de liens, sans résumé du solde ; à enrichir avec 28.7+.
@Component({
  selector: 'app-espace-page',
  imports: [RouterLink],
  template: `
    <main class="carte">
      <h1>Bonjour {{ auth.user()?.firstName }}</h1>
      <p><a routerLink="/espace/solde">Mon solde et mon historique</a></p>
      <p><a routerLink="/espace/tontines">Mes tontines</a></p>
      <p><a routerLink="/espace/epargne">Mon épargne</a></p>
      @if (retrait.possibilites()?.ouvert) {
        <p><a routerLink="/espace/retrait">Retirer vers le mobile money</a></p>
      }
      <p><a routerLink="/espace/catalogue">Mon catalogue (marchand)</a></p>
      <p><a routerLink="/espace/mesures-organisation">Mesures de mon organisation</a></p>
      <button (click)="quitter()">Se déconnecter</button>
    </main>
  `,
})
export class EspacePage implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly retrait = inject(RetraitStore);

  ngOnInit(): void {
    void this.retrait.charger();
  }
  private readonly router = inject(Router);

  quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
