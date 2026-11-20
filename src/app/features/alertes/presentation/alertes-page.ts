import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { AlertesStore, SEUIL_MAX, SEUIL_MIN } from '../application/alertes.store';
import { TypeAlerte } from '../data-access/alertes.api';
import { annoncer, toasterRetours } from '../../../shared/retours';
import { CanauxAlertes } from '../../notifications/presentation/canaux-alertes';

const LIBELLES: Record<TypeAlerte, string> = {
  reclamation: 'Réclamation',
  piece: 'Pièce du dossier',
  pro: 'Pro',
  plafond: 'Plafond',
};

/** Alertes du marchand : seuils du plafond mensuel, historique (lues ou non) et canaux e-mail/SMS (fusion 35.8). */
@Component({
  selector: 'app-alertes-page',
  imports: [DatePipe, ButtonModule, InputTextModule, TagModule, CanauxAlertes],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Alertes</h1>
        <p class="wl-page-sous">Les seuils de votre plafond mensuel, ce qui demande votre attention, et où recevoir vos alertes.</p>
      </header>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Seuils d'alerte du plafond mensuel</h2>
        @if (store.seuils(); as s) {
          <p class="wl-doux">
            Vous êtes alerté quand vos encaissements du mois atteignent ces parts du plafond. Le {{ s.toujours }} % est
            toujours alerté et ne se supprime pas ({{ s.seuils.length }} seuil{{ s.seuils.length > 1 ? 's' : '' }} sur
            {{ s.max }}).
          </p>
          <ul class="wl-liste">
            @for (seuil of s.seuils; track seuil) {
              <li>
                <label class="wl-champ">
                  <span class="wl-label">Seuil de {{ seuil }} %</span>
                  <input
                    pInputText
                    #champ
                    type="number"
                    [min]="min"
                    [max]="max"
                    step="1"
                    [value]="seuil"
                    (keydown.enter)="modifier(seuil, champ.value)"
                  />
                </label>
                <span class="wl-actions">
                  <button pButton type="button" size="small" label="Modifier" [disabled]="store.occupe()" (click)="modifier(seuil, champ.value)"></button>
                  <button pButton type="button" size="small" severity="danger" [outlined]="true" label="Supprimer" [disabled]="store.occupe()" (click)="supprimer(seuil)"></button>
                </span>
              </li>
            }
            <li>
              <span><strong>{{ s.toujours }} %</strong> <span class="wl-doux">(toujours alerté)</span></span>
            </li>
          </ul>
          @if (s.seuils.length < s.max) {
            <form class="wl-formulaire" (submit)="ajouter($event, nouveau)">
              <label class="wl-champ">
                <span class="wl-label">Nouveau seuil (en %)</span>
                <input pInputText #nouveau type="number" [min]="min" [max]="max" step="1" placeholder="Ex. : 80" required />
              </label>
              <div class="wl-actions">
                <button pButton type="submit" label="Ajouter" [disabled]="store.occupe()"></button>
              </div>
            </form>
          }
        }
      </section>

      <section class="wl-carte">
        <div class="wl-ligne">
          <h2 class="wl-carte-titre">
            Historique @if (store.historique().nonLues > 0) {
              <p-tag [value]="store.historique().nonLues + ' non lue(s)'" severity="warn" />
            }
          </h2>
          @if (store.historique().nonLues > 0) {
            <button pButton type="button" size="small" [outlined]="true" label="Tout marquer comme lu" [disabled]="store.occupe()" (click)="toutLire()"></button>
          }
        </div>
        @if (store.historique().alertes.length === 0) {
          <p class="wl-vide">Aucune alerte pour le moment.</p>
        } @else {
          <ul class="wl-liste">
            @for (a of store.historique().alertes; track a.id) {
              <li>
                <span>
                  <p-tag [value]="libelle(a.type)" severity="secondary" />
                  <strong> {{ a.titre }}</strong>
                  @if (!a.luLe) { <p-tag value="Non lue" severity="warn" /> }
                  <br />
                  <span class="wl-doux">{{ a.message }}</span><br />
                  <span class="wl-doux">{{ a.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
                </span>
                @if (!a.luLe) {
                  <button pButton type="button" size="small" label="Marquer lue" [disabled]="store.occupe()" (click)="lire(a.id)"></button>
                }
              </li>
            }
          </ul>
        }
      </section>

      <app-canaux-alertes />
    </div>
  `,
})
export class AlertesPage implements OnInit {
  protected readonly store = inject(AlertesStore);
  protected readonly min = SEUIL_MIN;
  protected readonly max = SEUIL_MAX;

  private readonly toast = inject(MessageService);

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected libelle(type: TypeAlerte): string {
    return LIBELLES[type] ?? type;
  }

  protected async lire(id: string): Promise<void> {
    if (await this.store.marquerLue(id)) annoncer(this.toast, 'success', 'Alerte marquée comme lue.');
  }

  protected async toutLire(): Promise<void> {
    if (await this.store.toutLire()) annoncer(this.toast, 'success', 'Toutes les alertes sont lues.');
  }

  protected async ajouter(e: Event, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    const valeur = Number(champ.value);
    if (!(await this.store.ajouterSeuil(valeur))) return;
    champ.value = '';
    annoncer(this.toast, 'success', `Seuil de ${valeur} % ajouté.`);
  }

  protected async modifier(ancien: number, texte: string): Promise<void> {
    if (await this.store.modifierSeuil(ancien, Number(texte))) annoncer(this.toast, 'success', `Seuil changé : ${Number(texte)} %.`);
  }

  protected async supprimer(seuil: number): Promise<void> {
    if (await this.store.supprimerSeuil(seuil)) annoncer(this.toast, 'success', `Seuil de ${seuil} % supprimé.`);
  }
}
