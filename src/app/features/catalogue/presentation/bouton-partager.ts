import { Component, input, signal } from '@angular/core';
import { ContenuPartage, partager } from '../application/partage';

/** 35.3 (US-36) : « Partager » un produit ou une boutique : image (photo, nom, prix) + lien. */
@Component({
  selector: 'app-bouton-partager',
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
    button { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.75rem; padding: .45rem 1rem; font: inherit; font-size: .875rem; font-weight: 600; color: var(--wl-nuit); background: var(--wl-or); border: 0; border-radius: 999px; cursor: pointer; }
    button:disabled { opacity: .6; cursor: progress; }
    button:focus-visible { outline: 0; box-shadow: var(--wl-focus); }
    .etat { font-size: .8125rem; color: var(--wl-texte-doux); }
    :host(.sur-sombre) .etat { color: #fff; }
  `,
  template: `
    <button type="button" (click)="lancer()" [disabled]="occupe()" [attr.aria-label]="libelle()">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
      {{ occupe() ? 'Préparation…' : 'Partager' }}
    </button>
    <span class="etat" role="status">{{ etat() }}</span>
  `,
})
export class BoutonPartager {
  /** Lu au moment du clic : la photo et le prix suivent la couleur et la taille choisies. */
  readonly contenu = input.required<ContenuPartage>();
  readonly libelle = input('Partager : image et lien');
  protected readonly occupe = signal(false);
  protected readonly etat = signal('');

  protected async lancer(): Promise<void> {
    this.occupe.set(true);
    this.etat.set('');
    try {
      const issue = await partager(this.contenu());
      this.etat.set(issue === 'telecharge' ? 'Image téléchargée et lien copié.' : '');
    } catch {
      this.etat.set("Le partage n'a pas pu se faire. Réessayez.");
    } finally {
      this.occupe.set(false);
    }
  }
}
