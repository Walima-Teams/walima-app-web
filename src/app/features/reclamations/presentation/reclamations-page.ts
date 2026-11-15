import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { ReclamationsStore } from '../application/reclamations.store';

/** Réclamations reçues sur les ventes du marchand ; il peut répondre une fois tant que l'agent n'a pas tranché. */
@Component({
  selector: 'app-reclamations-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, MessageModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Réclamations</h1>
        <p class="wl-page-sous">Les clients qui contestent un paiement reçu chez vous.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }
      @if (store.info(); as i) {
        <p-message severity="success" [text]="i" role="status" />
      }
      @if (store.liste(); as liste) {
        @if (liste.length === 0) {
          <p class="wl-vide">Aucune réclamation reçue.</p>
        }
        @for (r of liste; track r.id) {
          <section class="wl-carte">
            <div class="wl-ligne">
              <h2 class="wl-carte-titre" style="margin: 0">{{ r.motif }} — {{ +r.montant | number: '1.0-0' }} GNF</h2>
              <p-tag [value]="r.status === 'ouverte' ? 'Ouverte' : 'Tranchée'" [severity]="r.status === 'ouverte' ? 'warn' : 'secondary'" />
            </div>
            <p class="wl-doux">Paiement {{ r.transactionCode }}, réclamé le {{ r.createdAt | date: 'dd/MM/yyyy' }}.</p>
            <p>{{ r.explication }}</p>
            @if (r.reponseMarchand) {
              <p class="wl-doux">Ta réponse du {{ r.reponduLe | date: 'dd/MM/yyyy' }} : {{ r.reponseMarchand }}</p>
            } @else if (r.status === 'ouverte') {
              <form class="wl-formulaire" (submit)="repondre($event, r.id, texte)">
                <label class="wl-champ">
                  <span class="wl-label">Ta réponse (une seule fois)</span>
                  <textarea #texte rows="3" maxlength="2000" required></textarea>
                </label>
                <div class="wl-actions">
                  <button pButton type="submit" label="Envoyer ma réponse" [disabled]="store.occupe()"></button>
                </div>
              </form>
            }
            @if (r.decision) {
              <p class="wl-doux">Décision : {{ r.decision }}</p>
            }
          </section>
        }
      }
    </div>
  `,
})
export class ReclamationsPage implements OnInit {
  protected readonly store = inject(ReclamationsStore);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async repondre(e: Event, id: string, texte: HTMLTextAreaElement): Promise<void> {
    e.preventDefault();
    if (!confirm('Envoyer cette réponse ? Tu ne pourras pas la modifier.')) return;
    await this.store.repondre(id, texte.value);
  }
}
