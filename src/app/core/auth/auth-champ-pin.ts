import { Component, input, model, signal } from '@angular/core';

// Champ de code secret à quatre chiffres avec bouton pour afficher ou masquer la saisie.
// Les classes auth-* viennent de AuthCadre (styles globaux).
@Component({
  selector: 'app-auth-champ-pin',
  template: `
    <label class="auth-champ">
      <span class="auth-label">{{ libelle() }}</span>
      <span class="auth-saisie">
        <input
          [type]="visible() ? 'text' : 'password'"
          inputmode="numeric"
          maxlength="4"
          pattern="[0-9]{4}"
          [name]="nom()"
          [autocomplete]="autocompletion()"
          placeholder="••••"
          [value]="valeur()"
          (input)="saisir($any($event.target).value)"
          required
        />
        <button type="button" class="auth-oeil" [attr.aria-label]="visible() ? 'Masquer le code' : 'Afficher le code'" (click)="visible.set(!visible())">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
            @if (visible()) { <path d="M3 3l18 18" /> }
          </svg>
        </button>
      </span>
    </label>
  `,
})
export class AuthChampPin {
  readonly libelle = input('Code secret (4 chiffres)');
  readonly nom = input('pin');
  readonly autocompletion = input('current-password');
  readonly valeur = model('');
  protected readonly visible = signal(false);

  protected saisir(v: string): void {
    this.valeur.set(v.replace(/\D/g, '').slice(0, 4));
  }
}
