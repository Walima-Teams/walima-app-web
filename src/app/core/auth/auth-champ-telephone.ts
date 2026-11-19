import { Component, computed, input, model } from '@angular/core';
import { chiffresNationaux, estSaisieTelephone, grouperTelephone, INDICATIF } from './telephone';

// Champ de téléphone : +224 affiché d'office (non saisi), chiffres groupés à la frappe (6XX XX XX XX).
// Avec emailAccepte, une lettre ou un « @ » fait passer le champ en e-mail (indicatif masqué).
// Les classes auth-* viennent de AuthCadre (styles globaux).
@Component({
  selector: 'app-auth-champ-telephone',
  template: `
    <label class="auth-champ">
      <span class="auth-label">{{ libelle() }}</span>
      <span class="auth-saisie" [class.auth-avec-indicatif]="modeTelephone()">
        @if (modeTelephone()) { <span class="auth-indicatif">{{ indicatif }}</span> }
        <input
          [type]="emailAccepte() ? 'text' : 'tel'"
          [attr.inputmode]="emailAccepte() ? null : 'tel'"
          [name]="nom()"
          [autocomplete]="emailAccepte() ? 'username' : 'tel-national'"
          [placeholder]="emailAccepte() ? '6XX XX XX XX ou e-mail' : '6XX XX XX XX'"
          [value]="valeur()"
          (input)="saisir($event)"
          required
        />
      </span>
    </label>
  `,
  styles: `
    .auth-indicatif { position: absolute; left: .95rem; top: 50%; transform: translateY(-50%); font-size: .875rem; font-weight: 600; color: var(--nuit); pointer-events: none; }
    .auth-avec-indicatif input { padding-left: 3.4rem; }
  `,
})
export class AuthChampTelephone {
  readonly libelle = input('Téléphone');
  readonly nom = input('tel');
  readonly emailAccepte = input(false);
  readonly valeur = model('');
  protected readonly indicatif = INDICATIF;
  protected readonly modeTelephone = computed(() => !this.emailAccepte() || estSaisieTelephone(this.valeur()));

  protected saisir(e: Event): void {
    const champ = e.target as HTMLInputElement;
    const brut = champ.value;
    if (this.emailAccepte() && !estSaisieTelephone(brut)) {
      // Un e-mail n'a jamais d'espace (ceux du groupement des chiffres déjà tapés partent).
      const email = brut.replace(/\s/g, '');
      this.valeur.set(email);
      if (email !== brut) champ.value = email;
      return;
    }
    // Garder le curseur après le même nombre de chiffres une fois le groupement refait.
    const chiffresAvant = brut.slice(0, champ.selectionStart ?? brut.length).replace(/\D/g, '').length;
    const chiffres = chiffresNationaux(brut);
    const ote = brut.replace(/\D/g, '').length - chiffres.length;
    const affiche = grouperTelephone(chiffres);
    this.valeur.set(affiche);
    champ.value = affiche;
    let n = Math.max(0, chiffresAvant - ote);
    let pos = 0;
    while (n > 0 && pos < affiche.length) if (/\d/.test(affiche[pos++])) n--;
    champ.setSelectionRange(pos, pos);
  }
}
