import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FideliteStore, TAMPONS_MAX, TAMPONS_MIN } from '../application/fidelite.store';

/** Carte de fidélité du marchand : réglage, arrêt, cartes pleines et remise de l'article (comme l'app). */
@Component({
  selector: 'app-fidelite-page',
  imports: [RouterLink, DatePipe],
  template: `
    <main class="carte">
      <p><a routerLink="/espace">← Mon espace</a></p>
      <h1>Carte de fidélité</h1>
      @if (store.erreur(); as e) {
        <p role="alert">{{ e }}</p>
      }
      @if (store.etat(); as s) {
        @if (s.carte; as c) {
          <section>
            <h2>{{ c.active ? 'Ma carte est active' : 'Ma carte est arrêtée' }}</h2>
            <p>{{ c.tampons }} achats = {{ c.cadeau }} offert</p>
            @if (c.minimum > 0) {
              <p>Un tampon par achat d'au moins {{ c.minimum }} GNF.</p>
            }
            <p>{{ s.clients }} client{{ s.clients > 1 ? 's' : '' }} avec des tampons.</p>
            @if (!c.active && c.gardeeJusquAu) {
              <p role="status">Leurs tampons sont gardés jusqu'au {{ c.gardeeJusquAu | date: 'dd/MM/yyyy' }}.</p>
            }
          </section>
        }
        <section>
          <h2>Cartes pleines : article à remettre</h2>
          @if (store.pleines().length === 0) {
            <p>Aucune carte pleine pour le moment.</p>
          }
          @for (p of store.pleines(); track p.clientId) {
            <p>
              {{ p.nom }} @if (p.telephone) {
                ({{ p.telephone }})
              }
              <button type="button" [disabled]="store.occupe()" (click)="remettre(p.clientId, p.nom)">Remis</button>
            </p>
          }
        </section>
        <form (submit)="enregistrer($event, tampons, cadeau, minimum)">
          <h2>{{ s.carte === null ? 'Créer ma carte' : s.carte.active ? 'Modifier ma carte' : 'Relancer ma carte' }}</h2>
          <label>
            Nombre d'achats pour remplir la carte
            <input #tampons type="number" [min]="min" [max]="max" step="1" [value]="s.carte?.tampons ?? 10" required />
          </label>
          <label>
            Article offert
            <input #cadeau maxlength="80" [value]="s.carte?.cadeau ?? ''" placeholder="Ex. : un pain, une coupe" required />
          </label>
          <label>
            Achat minimum pour un tampon, en GNF (facultatif)
            <input #minimum type="number" min="0" max="100000000" step="1" [value]="s.carte?.minimum ?? 0" />
          </label>
          <button type="submit" [disabled]="store.occupe()">
            {{ s.carte === null ? 'Créer la carte' : s.carte.active ? 'Enregistrer' : 'Relancer la carte' }}
          </button>
          @if (enregistre()) {
            <span role="status"> Enregistré.</span>
          }
          @if (s.carte?.active) {
            <button type="button" [disabled]="store.occupe()" (click)="arreter()">Arrêter la carte</button>
          }
        </form>
      }
    </main>
  `,
})
export class FidelitePage implements OnInit {
  protected readonly store = inject(FideliteStore);
  protected readonly min = TAMPONS_MIN;
  protected readonly max = TAMPONS_MAX;
  protected readonly enregistre = signal(false);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async enregistrer(
    e: Event,
    tampons: HTMLInputElement,
    cadeau: HTMLInputElement,
    minimum: HTMLInputElement,
  ): Promise<void> {
    e.preventDefault();
    this.enregistre.set(false);
    const ok = await this.store.enregistrer({
      tampons: Number(tampons.value),
      cadeau: cadeau.value,
      minimum: minimum.value === '' ? 0 : Number(minimum.value),
    });
    this.enregistre.set(ok);
  }

  protected async arreter(): Promise<void> {
    this.enregistre.set(false);
    if (
      confirm(
        'Arrêter la carte ? Tes clients ne gagnent plus de tampons. Ceux déjà gagnés sont gardés 90 jours : tu peux relancer la carte d’ici là.',
      )
    ) {
      await this.store.arreter();
    }
  }

  protected async remettre(clientId: string, nom: string): Promise<void> {
    this.enregistre.set(false);
    if (confirm(`Confirme seulement quand tu as remis l'article à ${nom}. Sa carte repart de zéro.`)) {
      await this.store.remettre(clientId);
    }
  }
}
