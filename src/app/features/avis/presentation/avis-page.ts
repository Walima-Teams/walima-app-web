import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { AvisStore } from '../application/avis.store';

/** Avis des clients sur le commerce ; le marchand publie ou corrige sa réponse. */
@Component({
  selector: 'app-avis-page',
  imports: [DatePipe, ButtonModule, MessageModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Avis des clients</h1>
        @if (store.avis(); as a) {
          <p class="wl-page-sous">{{ a.total }} avis@if (a.averageRating) { — note moyenne {{ a.averageRating }} / 5 }.</p>
        }
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }
      @if (store.info(); as i) {
        <p-message severity="success" [text]="i" role="status" />
      }
      @if (store.avis(); as a) {
        @if (a.reviews.length === 0) {
          <p class="wl-vide">Aucun avis pour l'instant.</p>
        }
        @for (v of a.reviews; track v.id) {
          <section class="wl-carte">
            <h2 class="wl-carte-titre" style="margin: 0">
              <span [attr.aria-label]="v.rating + ' sur 5'">{{ '★'.repeat(v.rating) }}{{ '☆'.repeat(5 - v.rating) }}</span>
            </h2>
            <p class="wl-doux">{{ v.createdAt | date: 'dd/MM/yyyy' }}</p>
            @if (v.comment) {
              <p>{{ v.comment }}</p>
            }
            @if (v.reponse) {
              <p class="wl-doux">Ta réponse du {{ v.reponduLe | date: 'dd/MM/yyyy' }} : {{ v.reponse }}</p>
            }
            <form class="wl-formulaire" (submit)="repondre($event, v.id, texte)">
              <label class="wl-champ">
                <span class="wl-label">{{ v.reponse ? 'Corriger ma réponse' : 'Répondre à cet avis' }}</span>
                <textarea #texte rows="2" maxlength="500" required>{{ v.reponse }}</textarea>
              </label>
              <div class="wl-actions">
                <button pButton type="submit" [outlined]="!!v.reponse" [label]="v.reponse ? 'Corriger' : 'Publier ma réponse'" [disabled]="store.occupe()"></button>
              </div>
            </form>
          </section>
        }
      }
    </div>
  `,
})
export class AvisPage implements OnInit {
  protected readonly store = inject(AvisStore);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async repondre(e: Event, id: string, texte: HTMLTextAreaElement): Promise<void> {
    e.preventDefault();
    await this.store.repondre(id, texte.value);
  }
}
