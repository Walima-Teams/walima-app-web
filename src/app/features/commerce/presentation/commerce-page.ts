import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommerceStore } from '../application/commerce.store';

const ACTIVITES: [string, string][] = [
  ['alimentation', 'Alimentation'],
  ['textile', 'Textile'],
  ['electronique', 'Électronique'],
  ['pharmacie', 'Pharmacie'],
  ['transport', 'Transport'],
  ['services', 'Services'],
  ['ecole', 'École'],
  ['autre', 'Autre'],
];

/** Profil du commerce : lecture et modification. Photos : tâche 30.1b (ici, la photo principale en lecture seule). */
@Component({
  selector: 'app-commerce-page',
  imports: [RouterLink],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Mon commerce</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.profil(); as p) {
        @if (p.photoUrl) {
          <img [src]="p.photoUrl" alt="Photo de mon commerce" width="160" />
        }
        <form (submit)="enregistrer($event, nom, activite, marche, commune, quartier, stand, mobile, description, horaires)">
          <label>Nom du commerce <input #nom [value]="p.businessName" minlength="2" maxlength="255" required /></label>
          <label>
            Activité
            <select #activite>
              @for (a of activites; track a[0]) {
                <option [value]="a[0]" [selected]="a[0] === p.activityType">{{ a[1] }}</option>
              }
            </select>
          </label>
          <label>Marché <input #marche [value]="p.marketName ?? ''" maxlength="255" /></label>
          <label>Commune <input #commune [value]="p.commune ?? ''" maxlength="255" /></label>
          <label>Quartier <input #quartier [value]="p.quartier ?? ''" maxlength="255" /></label>
          <label>Numéro de stand <input #stand [value]="p.standNumber ?? ''" maxlength="50" /></label>
          <label>Numéro mobile money <input #mobile [value]="p.mobileMoneyNumber" maxlength="20" required /></label>
          <label>
            Ce que je propose
            <textarea #description maxlength="300">{{ p.metadata?.description ?? '' }}</textarea>
          </label>
          <label>Horaires <input #horaires [value]="p.metadata?.horaires ?? ''" maxlength="120" /></label>
          <button type="submit" [disabled]="store.occupe()">Enregistrer</button>
          @if (enregistre()) {
            <span role="status"> Enregistré.</span>
          }
        </form>
      }
    </main>
  `,
})
export class CommercePage implements OnInit {
  protected readonly store = inject(CommerceStore);
  protected readonly activites = ACTIVITES;
  protected readonly enregistre = signal(false);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async enregistrer(
    e: Event,
    nom: HTMLInputElement,
    activite: HTMLSelectElement,
    marche: HTMLInputElement,
    commune: HTMLInputElement,
    quartier: HTMLInputElement,
    stand: HTMLInputElement,
    mobile: HTMLInputElement,
    description: HTMLTextAreaElement,
    horaires: HTMLInputElement,
  ): Promise<void> {
    e.preventDefault();
    this.enregistre.set(false);
    const ok = await this.store.enregistrer({
      businessName: nom.value.trim(),
      activityType: activite.value,
      marketName: marche.value.trim(),
      commune: commune.value.trim(),
      quartier: quartier.value.trim(),
      standNumber: stand.value.trim(),
      mobileMoneyNumber: mobile.value.trim(),
      description: description.value,
      horaires: horaires.value,
    });
    this.enregistre.set(ok);
  }
}
