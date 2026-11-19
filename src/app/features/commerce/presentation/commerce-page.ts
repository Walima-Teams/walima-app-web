import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { CommerceStore } from '../application/commerce.store';
import { Etat, annoncer, annoncerEtat, toasterRetours } from '../../../shared/retours';

const ACTIVITES = [
  { code: 'alimentation', nom: 'Alimentation' },
  { code: 'textile', nom: 'Textile' },
  { code: 'electronique', nom: 'Électronique' },
  { code: 'pharmacie', nom: 'Pharmacie' },
  { code: 'transport', nom: 'Transport' },
  { code: 'services', nom: 'Services' },
  { code: 'ecole', nom: 'École' },
  { code: 'autre', nom: 'Autre' },
];

/** Profil du commerce : lecture, modification et envoi de photos (sans GPS : un agent les valide, 30.1b). */
@Component({
  selector: 'app-commerce-page',
  imports: [FormsModule, ButtonModule, InputTextModule, SelectModule, TextareaModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon commerce</h1>
        <p class="wl-page-sous">Les informations que vos clients voient, et les photos de votre commerce.</p>
      </header>
      @if (store.profil(); as p) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Photos du commerce</h2>
          @if (p.photoUrl) {
            <img [src]="p.photoUrl" alt="Photo de mon commerce" style="width: 10rem; border-radius: .75rem; margin-bottom: 1rem" />
          }
          @if (store.photosEnAttente(); as a) {
            <p [class]="a.statut === 'refuse' ? 'wl-erreur' : 'wl-info'" role="status">{{ etatPhotos()?.texte }}</p>
          }
          <p class="wl-doux">Choisis de 2 à 5 photos (la première est la vitrine). Pour une photo prise sur place avec ta position, utilise l'application.</p>
          <div class="wl-actions" style="margin-top: .75rem">
            <input #fichiers type="file" accept="image/*" multiple class="wl-saisie" style="width: auto" />
            <button pButton type="button" label="Envoyer les photos" [disabled]="store.occupe()" (click)="envoyerPhotos(fichiers)"></button>
          </div>
        </section>

        <section class="wl-carte">
          <h2 class="wl-carte-titre">Informations du commerce</h2>
          <form class="wl-formulaire" (submit)="enregistrer($event, p.activityType, nom, marche, commune, quartier, stand, mobile, description, horaires)">
            <div class="wl-deux">
              <label class="wl-champ"><span class="wl-label">Nom du commerce</span><input pInputText #nom [value]="p.businessName" minlength="2" maxlength="255" required /></label>
              <div class="wl-champ">
                <span class="wl-label" id="lib-activite">Activité</span>
                <p-select [options]="activites" optionLabel="nom" optionValue="code" name="activite"
                          [ngModel]="activite() ?? p.activityType" (ngModelChange)="activite.set($event)" ariaLabelledBy="lib-activite" />
              </div>
              <label class="wl-champ"><span class="wl-label">Marché</span><input pInputText #marche [value]="p.marketName ?? ''" maxlength="255" /></label>
              <label class="wl-champ"><span class="wl-label">Commune</span><input pInputText #commune [value]="p.commune ?? ''" maxlength="255" /></label>
              <label class="wl-champ"><span class="wl-label">Quartier</span><input pInputText #quartier [value]="p.quartier ?? ''" maxlength="255" /></label>
              <label class="wl-champ"><span class="wl-label">Numéro de stand</span><input pInputText #stand [value]="p.standNumber ?? ''" maxlength="50" /></label>
              <label class="wl-champ"><span class="wl-label">Numéro mobile money</span><input pInputText #mobile [value]="p.mobileMoneyNumber" maxlength="20" required /></label>
              <label class="wl-champ"><span class="wl-label">Horaires</span><input pInputText #horaires [value]="p.metadata?.horaires ?? ''" maxlength="120" /></label>
            </div>
            <label class="wl-champ">
              <span class="wl-label">Ce que je propose</span>
              <textarea pTextarea #description maxlength="300" rows="3">{{ p.metadata?.description ?? '' }}</textarea>
            </label>
            <div class="wl-actions">
              <button pButton type="submit" label="Enregistrer" [disabled]="store.occupe()"></button>            </div>
          </form>
        </section>
      }
    </div>
  `,
})
export class CommercePage implements OnInit {
  protected readonly store = inject(CommerceStore);
  protected readonly activites = ACTIVITES;
  protected readonly activite = signal<string | null>(null);
  private readonly toast = inject(MessageService);
  /** Photos refusées ou en attente : encart dans la carte et toast à l'arrivée. */
  protected readonly etatPhotos = computed<Etat | null>(() => {
    const a = this.store.photosEnAttente();
    if (!a) return null;
    return a.statut === 'refuse'
      ? { gravite: 'error', texte: `Photos refusées : ${a.motif}. Tes photos actuelles restent affichées ; renvoie-en.` }
      : { gravite: 'info', texte: 'Nouvelles photos en attente de validation par un agent ; tes photos actuelles restent affichées.' };
  });

  constructor() {
    toasterRetours(this.store.erreur);
    annoncerEtat(this.etatPhotos);
  }

  ngOnInit(): void {
    void this.store.charger();
    void this.store.chargerPhotosEnAttente();
  }

  protected async envoyerPhotos(champ: HTMLInputElement): Promise<void> {
    const fichiers = Array.from(champ.files ?? []);
    if (fichiers.length < 2 || fichiers.length > 5) return annoncer(this.toast, 'error', 'Choisis de 2 à 5 photos.');
    if (!(await this.store.envoyerPhotos(fichiers))) return;
    champ.value = '';
    annoncer(this.toast, 'success', 'Envoyées : un agent doit les valider.');
  }

  protected async enregistrer(
    e: Event,
    activiteParDefaut: string,
    nom: HTMLInputElement,
    marche: HTMLInputElement,
    commune: HTMLInputElement,
    quartier: HTMLInputElement,
    stand: HTMLInputElement,
    mobile: HTMLInputElement,
    description: HTMLTextAreaElement,
    horaires: HTMLInputElement,
  ): Promise<void> {
    e.preventDefault();
    const ok = await this.store.enregistrer({
      businessName: nom.value.trim(),
      activityType: this.activite() ?? activiteParDefaut,
      marketName: marche.value.trim(),
      commune: commune.value.trim(),
      quartier: quartier.value.trim(),
      standNumber: stand.value.trim(),
      mobileMoneyNumber: mobile.value.trim(),
      description: description.value,
      horaires: horaires.value,
    });
    if (ok) annoncer(this.toast, 'success', 'Enregistré.');
  }
}