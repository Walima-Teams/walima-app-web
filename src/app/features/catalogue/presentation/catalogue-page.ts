import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CatalogueStore } from '../application/catalogue.store';
import { Produit } from '../data-access/catalogue.api';

/** Écran du marchand : ajouter, modifier, retirer un produit et copier le lien à partager. */
@Component({
  selector: 'app-catalogue-page',
  imports: [DecimalPipe, RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mon catalogue</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }

      @if (store.lien(); as lien) {
        <p>
          <button type="button" (click)="copier(lien)">Copier le lien</button>
          @if (copie()) {
            <span role="status"> Lien copié : collez-le dans WhatsApp.</span>
          }
        </p>
      }

      <form (submit)="ajouter($event, nom, prix)">
        <h2>Ajouter un produit</h2>
        <label>Nom <input #nom maxlength="80" minlength="2" required /></label>
        <label>
          Prix (GNF)
          <input #prix type="number" min="1" max="1000000000" step="1" inputmode="numeric" required />
        </label>
        <button type="submit" [disabled]="store.occupe()">Ajouter</button>
      </form>

      <ul>
        @for (p of store.produits(); track p.id) {
          <li>
            <strong>{{ p.nom }}</strong> · {{ p.prix | number: '1.0-0' }} GNF
            <small>({{ lettres(p.prix) }})</small>
            @if (!p.active) {
              <em> · retiré</em>
            }
            <button type="button" [disabled]="store.occupe()" (click)="changerPrix(p)">Changer le prix</button>
            <button type="button" [disabled]="store.occupe()" (click)="basculer(p)">
              {{ p.active ? 'Retirer' : 'Remettre' }}
            </button>
          </li>
        } @empty {
          <li>Aucun produit pour l'instant.</li>
        }
      </ul>
    </main>
  `,
})
export class CataloguePage implements OnInit {
  protected readonly store = inject(CatalogueStore);
  protected readonly copie = signal(false);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }

  protected async ajouter(e: Event, nom: HTMLInputElement, prix: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (await this.store.creer(nom.value, Number(prix.value))) {
      nom.value = '';
      prix.value = '';
    }
  }

  protected changerPrix(p: Produit): void {
    const saisie = prompt(`Nouveau prix de « ${p.nom} » (GNF)`, String(p.prix));
    const prix = Number(saisie);
    if (saisie === null || saisie.trim() === '' || !Number.isInteger(prix)) return;
    void this.store.modifier(p.id, { prix });
  }

  protected basculer(p: Produit): void {
    void this.store.modifier(p.id, { active: !p.active });
  }

  protected async copier(lien: string): Promise<void> {
    await navigator.clipboard.writeText(lien);
    this.copie.set(true);
  }
}
