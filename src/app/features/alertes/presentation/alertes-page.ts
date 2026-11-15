import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { AlertesStore, SEUIL_MAX, SEUIL_MIN } from '../application/alertes.store';
import { TypeAlerte } from '../data-access/alertes.api';

const LIBELLES: Record<TypeAlerte, string> = {
  reclamation: 'Réclamation',
  piece: 'Pièce du dossier',
  pro: 'Pro',
  plafond: 'Plafond',
};

/** Alertes du marchand : historique (lues ou non) et seuils d'alerte du plafond mensuel. */
@Component({
  selector: 'app-alertes-page',
  imports: [DatePipe, ButtonModule, InputTextModule, MessageModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Alertes</h1>
        <p class="wl-page-sous">Ce qui demande votre attention, et les seuils d'alerte de votre plafond mensuel.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }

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
    </div>
  `,
})
export class AlertesPage implements OnInit {
  protected readonly store = inject(AlertesStore);
  protected readonly min = SEUIL_MIN;
  protected readonly max = SEUIL_MAX;

  ngOnInit(): void {
    void this.store.charger();
  }

  protected libelle(type: TypeAlerte): string {
    return LIBELLES[type] ?? type;
  }

  protected lire(id: string): void {
    void this.store.marquerLue(id);
  }

  protected toutLire(): void {
    void this.store.toutLire();
  }

  protected async ajouter(e: Event, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (await this.store.ajouterSeuil(Number(champ.value))) champ.value = '';
  }

  protected modifier(ancien: number, texte: string): void {
    void this.store.modifierSeuil(ancien, Number(texte));
  }

  protected supprimer(seuil: number): void {
    void this.store.supprimerSeuil(seuil);
  }
}
