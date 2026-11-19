import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { CatalogueStore } from '../application/catalogue.store';
import { Produit } from '../data-access/catalogue.api';
import { annoncer, toasterRetours } from '../../../shared/retours';

/** Écran du marchand : ajouter, modifier, retirer un produit et copier le lien à partager. */
@Component({
  selector: 'app-catalogue-page',
  imports: [DecimalPipe, ButtonModule, InputTextModule, TagModule],
  template: `
    <div class="wl-page">
      <header class="wl-ligne">
        <div>
          <h1 class="wl-page-titre">Mon catalogue</h1>
          <p class="wl-page-sous">Les produits que vos clients voient sur votre lien à partager.</p>
        </div>
        @if (store.lien(); as lien) {
          <div class="wl-actions">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Copier le lien" (click)="copier(lien)"></button>
          </div>
        }
      </header>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Ajouter un produit</h2>
        <form class="wl-formulaire" (submit)="ajouter($event, nom, prix)">
          <div class="wl-deux">
            <label class="wl-champ"><span class="wl-label">Nom</span><input pInputText #nom maxlength="80" minlength="2" required /></label>
            <label class="wl-champ"><span class="wl-label">Prix (GNF)</span><input pInputText #prix type="number" min="1" max="1000000000" step="1" inputmode="numeric" required /></label>
          </div>
          <div class="wl-actions"><button pButton type="submit" label="Ajouter" [disabled]="store.occupe()"></button></div>
        </form>
      </section>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Mes produits</h2>
        <ul class="wl-liste">
          @for (p of store.produits(); track p.id) {
            <li>
              <span>
                <strong>{{ p.nom }}</strong> · {{ p.prix | number: '1.0-0' }} GNF
                <span class="wl-doux">({{ lettres(p.prix) }})</span>
                @if (!p.active) { <p-tag value="Retiré" severity="secondary" /> }
              </span>
              <span class="wl-actions">
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Changer le prix" [disabled]="store.occupe()" (click)="changerPrix(p)"></button>
                <button pButton type="button" size="small" [severity]="p.active ? 'danger' : 'secondary'" [outlined]="true" [label]="p.active ? 'Retirer' : 'Remettre'" [disabled]="store.occupe()" (click)="basculer(p)"></button>
              </span>
            </li>
          } @empty {
            <li><span class="wl-doux">Aucun produit pour l'instant.</span></li>
          }
        </ul>
      </section>
    </div>
  `,
})export class CataloguePage implements OnInit {
  protected readonly store = inject(CatalogueStore);
  private readonly toast = inject(MessageService);

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }

  protected async ajouter(e: Event, nom: HTMLInputElement, prix: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (await this.store.creer(nom.value, Number(prix.value))) {
      annoncer(this.toast, 'success', `« ${nom.value.trim()} » ajouté au catalogue.`);
      nom.value = '';
      prix.value = '';
    }
  }

  protected async changerPrix(p: Produit): Promise<void> {
    const saisie = prompt(`Nouveau prix de « ${p.nom} » (GNF)`, String(p.prix));
    if (saisie === null) return;
    const prix = Number(saisie);
    if (saisie.trim() === '' || !Number.isInteger(prix)) return annoncer(this.toast, 'error', 'Le prix est un nombre entier de GNF.');
    if (await this.store.modifier(p.id, { prix })) annoncer(this.toast, 'success', `Prix de « ${p.nom} » changé.`);
  }

  protected async basculer(p: Produit): Promise<void> {
    if (await this.store.modifier(p.id, { active: !p.active })) {
      annoncer(this.toast, 'success', p.active ? `« ${p.nom} » retiré du catalogue.` : `« ${p.nom} » remis au catalogue.`);
    }
  }

  protected async copier(lien: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(lien);
      annoncer(this.toast, 'success', 'Lien copié : collez-le dans WhatsApp.');
    } catch {
      annoncer(this.toast, 'error', `Copie impossible : sélectionnez le lien à la main (${lien}).`);
    }
  }
}
